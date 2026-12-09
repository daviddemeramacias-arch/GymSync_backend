import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '@config/swagger.config';
import { logger } from '@shared/utils/logger';
import { AppError } from '@shared/utils/app-error';

// ── Rutas de módulos ──────────────────────────────────────────────
import { healthRouter } from '@modules/health/health.router';
import { authRouter } from '@modules/auth/auth.router';
import { membersRouter } from '@modules/members/member.router';
import { financeRouter } from '@modules/finance/finance.router';
import { marketplaceRouter } from '@modules/marketplace/marketplace.router';
import { accessRouter } from '@modules/access/access.router';
import { routinesRouter } from '@modules/routines/routines.router';
import { notificationsRouter } from '@modules/notifications/notifications.router';
import { agentsRouter } from '@modules/agents/agents.router';
import { metricsRouter } from '@modules/metrics/metrics.router';
// import { accessRouter }   from '@modules/access/access.router';
// import { financeRouter }  from '@modules/finance/finance.router';

export class AppFactory {
  static create(): Application {
    const app = express();

    AppFactory.applySecurityMiddlewares(app);
    AppFactory.applyCommonMiddlewares(app);
    AppFactory.applyRateLimiting(app);
    AppFactory.applyRoutes(app);
    AppFactory.applyErrorHandler(app);

    return app;
  }

  // ── Seguridad ────────────────────────────────────────────────────
  private static applySecurityMiddlewares(app: Application): void {
    app.use(helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
        },
      },
    }));

    // Se acepta tanto localhost como 127.0.0.1 (y ::1) para cada app, porque el
    // navegador manda el Origin tal cual se abrió la página. Sin esto, abrir el
    // panel en 127.0.0.1:4200 hace que el backend rechace el CORS y el front
    // solo muestre "Failed to fetch".
    const configuredOrigins = [
      process.env.ADMIN_WEB_URL || 'http://localhost:4200',
      process.env.PWA_URL || 'http://localhost:4201',
    ];
    const allowedOrigins = Array.from(
      new Set(
        configuredOrigins
          .flatMap((url) => url.split(','))
          .map((url) => url.trim().replace(/\/$/, ''))
          .filter(Boolean)
          .flatMap((url) => [url, url.replace('://localhost', '://127.0.0.1')])
      )
    );

    // En desarrollo también se acepta cualquier equipo de la red local
    // (celular/tablet abriendo la PWA por la IP de esta PC). En producción
    // solo se permiten los orígenes configurados.
    const isLocalNetworkOrigin = (origin: string): boolean =>
      /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(:\d+)?$/.test(
        origin
      );
    // Túneles https temporales para pruebas en celular (solo dev).
    const isDevTunnelOrigin = (origin: string): boolean =>
      /^https:\/\/[a-z0-9-]+\.(loca\.lt|trycloudflare\.com|ngrok-free\.app|ngrok\.io)$/i.test(origin);
    const allowLanOrigins = process.env.NODE_ENV !== 'production';

    app.use(cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          (allowLanOrigins && (isLocalNetworkOrigin(origin) || isDevTunnelOrigin(origin)))
        ) {
          callback(null, true);
        } else {
          callback(new Error(`CORS: Origen no permitido — ${origin}`));
        }
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Gym-ID'],
      credentials: true,
    }));
  }

  // ── Middlewares comunes ──────────────────────────────────────────
  private static applyCommonMiddlewares(app: Application): void {
    app.use(compression());
    app.use(express.json({ limit: '15mb' }));
    app.use(express.urlencoded({ extended: true, limit: '15mb' }));

    // Logger de peticiones HTTP
    app.use(morgan('combined', {
      stream: { write: (msg) => logger.http(msg.trim()) },
    }));

    // Parsear X-Forwarded-For de proxies
    app.set('trust proxy', 1);
  }

  // ── Rate Limiting (desactivado por defecto) ──────────────────────
  private static applyRateLimiting(app: Application): void {
    // Sin restricción por defecto: el 429 cortaba la práctica y parecía un
    // servidor caído. Solo se activa si RATE_LIMIT_ENABLED=true.
    if (process.env.RATE_LIMIT_ENABLED !== 'true') {
      logger.info('Rate limiting desactivado (RATE_LIMIT_ENABLED != true)');
      return;
    }

    const globalMax = Number(process.env.RATE_LIMIT_GLOBAL_MAX ?? 1000);
    const authMax = Number(process.env.RATE_LIMIT_AUTH_MAX ?? 100);

    // Global
    app.use('/api', rateLimit({
      windowMs: 15 * 60 * 1000,
      max: globalMax,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Demasiadas peticiones. Intenta en 15 minutos.' },
    }));

    // Auth (protección fuerza bruta)
    app.use('/api/auth', rateLimit({
      windowMs: 15 * 60 * 1000,
      max: authMax,
      message: { error: 'Demasiados intentos de autenticación. Intenta más tarde.' },
    }));
  }

  // ── Rutas ────────────────────────────────────────────────────────
  private static applyRoutes(app: Application): void {
    const API_PREFIX = '/api/v1';

    // Swagger UI
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { background-color: #4C5E51; }',
      customSiteTitle: 'GymSync API Docs',
      swaggerOptions: { persistAuthorization: true },
    }));

    // Swagger JSON spec
    app.get('/api/docs.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(swaggerSpec);
    });

    // Health check
    app.use(`${API_PREFIX}/health`, healthRouter);

    // Auth (Módulo 1)
    app.use(`${API_PREFIX}/auth`, authRouter);
    app.use(`${API_PREFIX}/members`, membersRouter);
    app.use(`${API_PREFIX}/finance`, financeRouter);
    app.use(`${API_PREFIX}/marketplace`, marketplaceRouter);
    app.use(`${API_PREFIX}/access`, accessRouter);
    app.use(`${API_PREFIX}/routines`, routinesRouter);
    app.use(`${API_PREFIX}/notifications`, notificationsRouter);
    app.use(`${API_PREFIX}/agents`, agentsRouter);
    app.use(`${API_PREFIX}/metrics`, metricsRouter);
    app.use(`${API_PREFIX}/metrics`, metricsRouter);

    // ── Módulos (se activan por fase) ──
    // app.use(`${API_PREFIX}/auth`,      authRouter);
    // app.use(`${API_PREFIX}/members`,   membersRouter);
    // app.use(`${API_PREFIX}/access`,    accessRouter);
    // app.use(`${API_PREFIX}/finance`,   financeRouter);
    // app.use(`${API_PREFIX}/marketplace`, marketplaceRouter);
    // app.use(`${API_PREFIX}/routines`,  routinesRouter);
    // app.use(`${API_PREFIX}/notifications`, notificationsRouter);

    // 404
    app.use((req: Request, res: Response) => {
      res.status(404).json({
        status: 'error',
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
      });
    });
  }

  // ── Error Handler Global ─────────────────────────────────────────
  private static applyErrorHandler(app: Application): void {
    app.use((err: Error | AppError, req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof AppError) {
        return res.status(err.statusCode).json({
          status: 'error',
          message: err.message,
          ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
        });
      }

      logger.error('Error no controlado:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
      });

      return res.status(500).json({
        status: 'error',
        message: 'Error interno del servidor',
      });
    });
  }
}
