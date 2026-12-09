# start-all.ps1 - Levanta GymSync completo (MySQL + backend + panel + PWA)
# Ejecutar desde la raiz del proyecto: .\start-all.ps1

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

# 1. MySQL
try {
  $svc = Get-Service -Name MySQL -ErrorAction Stop
  if ($svc.Status -ne 'Running') {
    Start-Service -Name MySQL
    Start-Sleep -Seconds 3
  }
  Write-Host "MySQL: Running"
} catch {
  Write-Host "MySQL: no se pudo iniciar automaticamente. Inicia el servicio 'MySQL' manualmente (elevado)."
}

# 2. Backend (puerto 3000)
$backendDir = Join-Path $root 'backend'
Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','set PORT=3000&& set NODE_OPTIONS=&& npx ts-node -r tsconfig-paths/register src/main.ts > backend-stdout.log 2>&1' -WorkingDirectory $backendDir -WindowStyle Hidden
Write-Host "Backend iniciando en http://127.0.0.1:3000 (espera ~45s)"

# 3. Panel admin (puerto 4200)
$adminDir = Join-Path $root 'admin-web'
Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npx ng serve --host 0.0.0.0 --port 4200 > ng-serve.log 2>&1' -WorkingDirectory $adminDir -WindowStyle Hidden
Write-Host "Panel iniciando en http://localhost:4200"

# 4. PWA (puerto 4201)
$pwaDir = Join-Path $root 'pwa-socio'
Start-Process -FilePath 'python.exe' -ArgumentList '-m','http.server','4201','--bind','0.0.0.0' -WorkingDirectory $pwaDir -WindowStyle Hidden
Write-Host "PWA iniciando en http://127.0.0.1:4201"

Write-Host ""
Write-Host "URLs:"
Write-Host "  API:    http://127.0.0.1:3000/api/v1/health"
Write-Host "  Panel:  http://localhost:4200"
Write-Host "  PWA:    http://127.0.0.1:4201"
Write-Host ""
Write-Host "Credenciales:"
Write-Host "  Owner: 0999000001 / 1234"
Write-Host "  Socio: 0959746630 / 1234"
