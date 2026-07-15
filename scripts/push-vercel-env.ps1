param(
  [string]$EnvFile = ".env",
  [string[]]$Targets = @("production", "preview", "development"),
  [switch]$ReplaceExisting
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $EnvFile)) {
  throw "Arquivo de ambiente nao encontrado: $EnvFile"
}

$vercel = Get-Command vercel -ErrorAction SilentlyContinue
$vercelExecutable = if ($vercel) { "vercel" } else { "npx" }
$vercelBaseArgs = if ($vercel) { @() } else { @("-y", "vercel@latest") }

function Invoke-Vercel {
  param(
    [string[]]$Arguments
  )

  & $vercelExecutable @vercelBaseArgs @Arguments
}

$requiredNames = @(
  "SUPABASE_PROJECT_ID",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "VITE_SUPABASE_PROJECT_ID",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_URL",
  "EVOLUTION_API_URL",
  "EVOLUTION_API_KEY",
  "EVOLUTION_INSTANCE",
  "WHATSAPP_WEBHOOK_SECRET",
  "BAILEYS_API_URL",
  "BAILEYS_API_KEY",
  "BAILEYS_INSTANCE"
)

$values = @{}
Get-Content -LiteralPath $EnvFile | ForEach-Object {
  $line = $_.Trim()
  if (-not $line -or $line.StartsWith("#") -or -not $line.Contains("=")) {
    return
  }

  $name, $rawValue = $line.Split("=", 2)
  $name = $name.Trim().TrimStart([char]0xFEFF)
  $value = $rawValue.Trim()
  if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
    $value = $value.Substring(1, $value.Length - 2)
  }

  $values[$name] = $value
}

$missing = $requiredNames | Where-Object { -not $values.ContainsKey($_) -or [string]::IsNullOrWhiteSpace($values[$_]) }
if ($missing.Count -gt 0) {
  Write-Host "Aviso: variaveis ausentes ou vazias em ${EnvFile}:"
  $missing | ForEach-Object { Write-Host "- $_" }
}

$namesToSend = $requiredNames | Where-Object { $values.ContainsKey($_) -and -not [string]::IsNullOrWhiteSpace($values[$_]) }

Write-Host "Validando login/projeto Vercel..."
Invoke-Vercel -Arguments @("whoami") | Out-Host

foreach ($name in $namesToSend) {
  foreach ($target in $Targets) {
    if ($ReplaceExisting) {
      Write-Host "Removendo $name de $target caso exista..."
      $removeArgs = @("env", "rm", $name, $target, "--yes")
      Invoke-Vercel -Arguments $removeArgs | Out-Host
    }

    Write-Host "Enviando $name para $target..."
    $addArgs = @("env", "add", $name, $target, "--force", "--yes", "--value", $values[$name])
    Invoke-Vercel -Arguments $addArgs | Out-Host
  }
}

Write-Host "Variaveis enviadas. Faca um novo deploy na Vercel para aplicar as alteracoes."
