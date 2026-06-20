$ErrorActionPreference = "Stop"

$crmRoot = Split-Path -Parent $PSScriptRoot
$crmEnvPath = Join-Path $crmRoot ".env"
$crmLocalEnvPath = Join-Path $crmRoot ".env.local"
$evolutionDir = "C:\Users\Mateus\Documents\evolution-api"
$instanceName = "arenitos-moller"
$docker = "C:\Program Files\Docker\Docker\resources\bin\docker.exe"

if (-not (Test-Path $docker)) {
  throw "Docker CLI nao encontrado. Abra/instale o Docker Desktop primeiro."
}

if (-not (Test-Path $evolutionDir)) {
  throw "Pasta da Evolution API nao encontrada em $evolutionDir."
}

if (-not (Test-Path $crmEnvPath)) {
  throw "Arquivo .env do CRM nao encontrado em $crmEnvPath."
}

function Read-EnvValue($path, $name) {
  $line = Get-Content -LiteralPath $path | Where-Object { $_ -match "^$name=" } | Select-Object -First 1
  if (-not $line) { return $null }
  return ($line -replace "^$name=", "").Trim('"')
}

$apiUrl = Read-EnvValue $crmLocalEnvPath "EVOLUTION_API_URL"
$apiKey = Read-EnvValue $crmLocalEnvPath "EVOLUTION_API_KEY"

if (-not $apiUrl) {
  $apiUrl = Read-EnvValue $crmEnvPath "EVOLUTION_API_URL"
}

if (-not $apiKey) {
  $apiKey = Read-EnvValue $crmEnvPath "EVOLUTION_API_KEY"
}

if (-not $apiUrl -or -not $apiKey) {
  throw "EVOLUTION_API_URL ou EVOLUTION_API_KEY nao encontrados no .env do CRM."
}

Write-Host "Verificando Docker..."
try {
  & $docker info *> $null
} catch {
  $dockerService = Get-Service com.docker.service -ErrorAction SilentlyContinue
  if (-not $dockerService) {
    throw "Servico do Docker Desktop nao encontrado. Instale/abra o Docker Desktop antes de executar este script."
  }

  if ($dockerService.Status -ne "Running") {
    throw "O Docker Desktop ainda nao esta respondendo. Abra o Docker Desktop como administrador, aceite as permissoes solicitadas e aguarde o status 'Engine running'. Depois rode este script novamente."
  }

  throw "O Docker Desktop esta instalado, mas o engine Linux nao esta respondendo. Abra o Docker Desktop, conclua a configuracao de WSL 2/reinicio se solicitado e tente novamente."
}

if ($LASTEXITCODE -ne 0) {
  throw "O Docker Desktop esta instalado, mas o engine Linux nao esta respondendo. Abra o Docker Desktop, conclua a configuracao de WSL 2/reinicio se solicitado e tente novamente."
}

Write-Host "Garantindo rede externa exigida pelo docker-compose..."
$previousErrorActionPreference = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $docker network inspect dokploy-network 1>$null 2>$null
$ErrorActionPreference = $previousErrorActionPreference
if ($LASTEXITCODE -ne 0) {
  & $docker network create dokploy-network | Out-Null
}

Write-Host "Subindo Evolution API..."
Push-Location $evolutionDir
try {
  & $docker compose up -d
} finally {
  Pop-Location
}

Write-Host "Aguardando API responder..."
$healthOk = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    Invoke-RestMethod -Uri $apiUrl -Method Get -TimeoutSec 3 | Out-Null
    $healthOk = $true
    break
  } catch {
    Start-Sleep -Seconds 2
  }
}

if (-not $healthOk) {
  Write-Warning "A API ainda nao respondeu em $apiUrl. Veja logs com: docker compose logs -f api"
}

Write-Host "Criando/validando instancia WhatsApp..."
$headers = @{
  "apikey" = $apiKey
  "Content-Type" = "application/json"
}
$body = @{
  instanceName = $instanceName
  integration = "WHATSAPP-BAILEYS"
  qrcode = $true
} | ConvertTo-Json

try {
  Invoke-RestMethod -Uri "$apiUrl/instance/create" -Method Post -Headers $headers -Body $body | Out-Null
  Write-Host "Instancia criada: $instanceName"
} catch {
  Write-Host "A instancia pode ja existir ou a API ainda esta inicializando. Detalhe: $($_.Exception.Message)"
}

Write-Host "Pronto. Abra o CRM em http://127.0.0.1:5173/chat e gere o QR Code."
