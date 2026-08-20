[CmdletBinding()]
param(
    [string]$Image = "ghcr.io/guchen24/dongzhiyun-backend:1.0.0",
    [string]$ContainerName = "dongzhiyun-backend",
    [string]$NetworkName = "dongzhiyun-net",
    [string]$EnvFile = (Join-Path $PSScriptRoot "..\deploy\.env"),
    [switch]$PublishPorts
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $EnvFile -PathType Leaf)) {
    throw "Environment file not found: $EnvFile. Copy deploy/.env.example to deploy/.env and replace all placeholders."
}
$resolvedEnv = (Resolve-Path -LiteralPath $EnvFile).Path

docker info *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Docker Engine is unavailable. Start Docker Desktop first."
}

docker network inspect $NetworkName *> $null
if ($LASTEXITCODE -ne 0) {
    docker network create $NetworkName | Out-Null
}

docker container inspect $ContainerName *> $null
if ($LASTEXITCODE -eq 0) {
    docker rm --force $ContainerName | Out-Null
}

$arguments = @(
    "run", "--detach",
    "--name", $ContainerName,
    "--network", $NetworkName,
    "--network-alias", "backend",
    "--restart", "unless-stopped",
    "--env-file", $resolvedEnv,
    "--add-host", "host.docker.internal:host-gateway",
    "--volume", "dongzhiyun-backend-logs:/ragflow/logs"
)

if ($PublishPorts) {
    $arguments += @(
        "--publish", "127.0.0.1:9380:9380",
        "--publish", "127.0.0.1:9381:9381",
        "--publish", "127.0.0.1:9382:9382"
    )
}

$arguments += $Image
$containerId = docker @arguments
if ($LASTEXITCODE -ne 0) {
    throw "Failed to start backend container."
}

Write-Host "Backend container started: $containerId"
Write-Host "Docker network alias: backend"
if ($PublishPorts) {
    Write-Host "Local API: http://127.0.0.1:9380/api/v1/system/ping"
}
