param(
    [ValidateSet("dev", "mysql")]
    [string]$BackendProfile = "dev"
)

Write-Host "=== PrepPulse (CS385FZ Group 19) Dev Launcher ===" -ForegroundColor Cyan
Write-Host "1) Starting Spring Boot 3 Backend (profile: $BackendProfile) in a new window..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-File", "`"$PSScriptRoot\backend\run-backend.ps1`"",
    "-Profile", $BackendProfile
)

Write-Host "2) Starting React Native (Expo) Frontend in current terminal..." -ForegroundColor Green
Set-Location "$PSScriptRoot\frontend"
npx expo start
