import { Router } from 'express';
import { body } from 'express-validator';
import { validationResult } from 'express-validator';
import { authGuard, requireRoles } from '../auth/auth.middleware';
import { AppError } from '@shared/utils/app-error';
import { normalizeGymId } from '@shared/utils/gym';
import * as S from './routines.service';

const router = Router();
function validate(req:any,_res:any,next:any){const e=validationResult(req);if(!e.isEmpty())return next(new AppError(e.array().map((x:any)=>x.msg).join(', '),400));next();}
router.post('/routines', authGuard, requireRoles(1,2), [body('gym_id').isString().notEmpty(), body('name').isString().notEmpty()], validate, async (req:any,res:any,next:any)=>{try{res.status(201).json({status:'success',routine:await S.createRoutine({...req.body,gym_id:normalizeGymId(req.body.gym_id)})});}catch(e){next(e);}});
router.get('/routines', authGuard, async (req:any,res:any,next:any)=>{try{res.json({status:'success',routines:await S.listRoutines(normalizeGymId(req.query.gym_id||req.user?.gym_id))});}catch(e){next(e);}});
router.patch('/routines/:id', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{const patch = {...(req.body||{})}; if (patch.gym_id !== undefined) patch.gym_id = normalizeGymId(patch.gym_id); res.json({status:'success',routine:await S.updateRoutine(req.params.id, patch)});}catch(e){next(e);}});
router.delete('/routines/:id', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{res.json({status:'success',result:await S.deleteRoutine(req.params.id)});}catch(e){next(e);}});
router.post('/routines/:id/assign', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{const uid=req.body.user_id;if(!uid)throw new AppError('user_id requerido',400); await S.assignRoutine(uid,req.params.id); res.json({status:'success',assigned:true});}catch(e){next(e);}});
router.get('/routines/my', authGuard, async (req:any,res:any,next:any)=>{try{const uid=req.query.user_id||req.user?.sub; const routines = await S.getAssignedRoutines(uid); res.json({status:'success',routine_ids:routines.map((r:any)=>r.id), routines});}catch(e){next(e);}});
router.post('/logs', authGuard, [body('user_id').isString().notEmpty(), body('exercise').isString().notEmpty()], validate, async (req:any,res:any,next:any)=>{try{res.status(201).json({status:'success',log:await S.addLog(req.body)});}catch(e){next(e);}});
router.get('/logs/my', authGuard, async (req:any,res:any,next:any)=>{try{const uid=req.query.user_id||req.user?.sub; res.json({status:'success',logs:await S.listMyLogs(uid, Number(req.query.limit||30))});}catch(e){next(e);}});
router.get('/suggestions', authGuard, async (req:any,res:any,next:any)=>{try{const uid=req.query.user_id||req.user?.sub; res.json({status:'success',suggestion:S.suggest(uid)});}catch(e){next(e);}});
export {router as routinesRouter};
export default router;
