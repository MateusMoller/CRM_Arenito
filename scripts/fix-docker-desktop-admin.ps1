$ErrorActionPreference = "Stop"

function Test-IsAdministrator {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = [Security.Principal.WindowsPrincipal]::new($identity)
  return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-IsAdministrator)) {
  throw "Execute este script em um PowerShell aberto como Administrador."
}

Write-Host "Garantindo C:\Windows\System32 no PATH do sistema..."
$machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
if (($machinePath -split ";") -notcontains "C:\Windows\System32") {
  [Environment]::SetEnvironmentVariable("Path", "C:\Windows\System32;$machinePath", "Machine")
}

Write-Host "Habilitando recursos do Windows usados pelo Docker Desktop..."
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -All -NoRestart | Out-Null
Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -All -NoRestart | Out-Null

Write-Host "Atualizando/restaurando kernel do WSL..."
& "$env:WINDIR\System32\wsl.exe" --update
& "$env:WINDIR\System32\wsl.exe" --set-default-version 2

Write-Host "Iniciando servico do Docker Desktop..."
Set-Service com.docker.service -StartupType Manual
Start-Service com.docker.service

Write-Host "Fechando processos antigos do Docker Desktop..."
Get-Process "Docker Desktop", "com.docker.backend" -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "Abrindo Docker Desktop..."
Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"

Write-Host ""
Write-Host "Concluido. Se o Windows pedir reinicio, reinicie antes de tentar a Evolution API."
Write-Host "Depois que o Docker Desktop mostrar Engine running, rode:"
Write-Host "  cd C:\Users\Mateus\Documents\CRM_Arenito"
Write-Host "  powershell -ExecutionPolicy Bypass -File .\scripts\setup-evolution-local.ps1"
