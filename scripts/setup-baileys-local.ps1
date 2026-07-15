$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$gatewayDir = Join-Path $root "services\baileys-gateway"
$envExample = Join-Path $gatewayDir ".env.example"
$envFile = Join-Path $gatewayDir ".env"

if (-not (Test-Path -LiteralPath $gatewayDir)) {
  throw "Gateway Baileys nao encontrado em $gatewayDir."
}

if (-not (Test-Path -LiteralPath $envFile)) {
  Copy-Item -LiteralPath $envExample -Destination $envFile
  Write-Host "Arquivo .env criado em $envFile. Ajuste BAILEYS_API_KEY e WHATSAPP_WEBHOOK_SECRET antes de usar em producao."
}

Write-Host "Subindo Baileys Gateway..."
Push-Location $gatewayDir
try {
  docker compose up -d --build
} finally {
  Pop-Location
}

Write-Host "Baileys Gateway iniciado em http://localhost:8082"
Write-Host "Configure o CRM com:"
Write-Host "BAILEYS_API_URL=http://localhost:8082"
Write-Host "BAILEYS_API_KEY=<valor de services\baileys-gateway\.env>"
Write-Host "BAILEYS_INSTANCE=arenitos-moller"
