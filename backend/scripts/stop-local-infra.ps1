[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
$containers = @(
    "dongzhiyun-es01",
    "dongzhiyun-mysql",
    "dongzhiyun-minio",
    "dongzhiyun-redis"
)

foreach ($name in $containers) {
    docker container inspect $name *> $null
    if ($LASTEXITCODE -eq 0) {
        docker rm --force $name | Out-Null
        Write-Host "Removed container $name"
    }
}

Write-Host "Named volumes were preserved."
