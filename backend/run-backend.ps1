param(
    [string]$Profile = "mysql"
)

# Automatically locate JDK 17+ if default JAVA_HOME is Java 8
$jdkCandidates = @(
    "C:\Program Files\Java\jdk-17",
    "$env:USERPROFILE\.jdks\ms-17.0.16",
    "C:\Program Files\Java\jdk-21",
    "C:\Program Files\Java\jdk-24"
)
foreach ($jdk in $jdkCandidates) {
    if (Test-Path "$jdk\bin\java.exe") {
        $env:JAVA_HOME = $jdk
        $env:PATH = "$jdk\bin;$env:PATH"
        break
    }
}

Write-Host "Using JAVA_HOME = $env:JAVA_HOME" -ForegroundColor Cyan
Set-Location $PSScriptRoot

if ($Profile -eq "dev") {
    Write-Host "Starting PrepPulse Backend with H2 MySQL-mode dev profile..." -ForegroundColor Green
    mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
} else {
    Write-Host "Starting PrepPulse Backend with default MySQL 8 profile..." -ForegroundColor Green
    mvn spring-boot:run
}
