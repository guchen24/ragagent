[CmdletBinding()]
param(
    [string]$Image = "ghcr.io/guchen24/dongzhiyun-frontend:1.0.0",
    [string]$ContainerName = "dongzhiyun-frontend",
    [string]$NetworkName = "dongzhiyun-net",
    [string]$BackendHost = "backend",
    [string]$BindAddress = "0.0.0.0",
    [int]$Port = 80
)

$ErrorActionPreference = "Stop"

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

$portMapping = [string]::Format("{0}:{1}:80", $BindAddress, $Port)
$apiUrl = [string]::Format("BACKEND_API_URL=http://{0}:9380", $BackendHost)
$adminUrl = [string]::Format("BACKEND_ADMIN_URL=http://{0}:9381", $BackendHost)
$arguments = @(
    "run", "--detach",
    "--name", $ContainerName,
    "--network", $NetworkName,
    "--restart", "unless-stopped",
    "--publish", $portMapping,
    "--env", $apiUrl,
    "--env", $adminUrl,
    $Image
)

$containerId = docker @arguments
if ($LASTEXITCODE -ne 0) {
    throw "Failed to start frontend container."
}

Write-Host "Frontend container started: $containerId"
Write-Host "Open http://localhost:$Port/"
