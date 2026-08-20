[CmdletBinding()]
param(
    [string]$NetworkName = "dongzhiyun-net",
    [string]$EnvFile = (Join-Path $PSScriptRoot "..\deploy\.env"),
    [string]$ElasticsearchImage = "elasticsearch:8.11.3",
    [string]$MySqlImage = "mysql:8.0.40",
    [string]$MinioImage = "pgsty/minio:RELEASE.2026-03-25T00-00-00Z",
    [string]$RedisImage = "valkey/valkey:8",
    [string]$EsMemory = "4g",
    [switch]$PublishPorts
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $EnvFile -PathType Leaf)) {
    throw "Environment file not found: $EnvFile"
}
$resolvedEnv = (Resolve-Path -LiteralPath $EnvFile).Path

function Get-EnvValue {
    param([string]$Name)
    $line = Get-Content -LiteralPath $resolvedEnv |
        Where-Object { $_ -match ("^\s*" + [regex]::Escape($Name) + "=") } |
        Select-Object -First 1
    if ($null -eq $line) {
        return ""
    }
    return ($line -split "=", 2)[1].Trim().Trim("'").Trim('"')
}

function Assert-Secret {
    param([string]$Name)
    $value = Get-EnvValue $Name
    if ([string]::IsNullOrWhiteSpace($value) -or $value -in @("change-me", "replace-me", "changeme")) {
        throw "$Name is missing or still uses a placeholder in $resolvedEnv"
    }
}

foreach ($name in @("ELASTIC_PASSWORD", "MYSQL_PASSWORD", "MYSQL_ROOT_PASSWORD", "MINIO_PASSWORD", "MINIO_ROOT_PASSWORD", "REDIS_PASSWORD")) {
    Assert-Secret $name
}
if ((Get-EnvValue "MYSQL_PASSWORD") -ne (Get-EnvValue "MYSQL_ROOT_PASSWORD")) {
    throw "MYSQL_PASSWORD and MYSQL_ROOT_PASSWORD must match for the optional local infrastructure."
}
if ((Get-EnvValue "MINIO_USER") -ne (Get-EnvValue "MINIO_ROOT_USER") -or
    (Get-EnvValue "MINIO_PASSWORD") -ne (Get-EnvValue "MINIO_ROOT_PASSWORD")) {
    throw "MINIO_USER/MINIO_PASSWORD must match MINIO_ROOT_USER/MINIO_ROOT_PASSWORD."
}

docker info *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Docker Engine is unavailable. Start Docker Desktop first."
}
docker network inspect $NetworkName *> $null
if ($LASTEXITCODE -ne 0) {
    docker network create $NetworkName | Out-Null
}

function Start-InfraContainer {
    param(
        [string]$Name,
        [string[]]$Arguments
    )
    docker container inspect $Name *> $null
    if ($LASTEXITCODE -eq 0) {
        docker rm --force $Name | Out-Null
    }
    $containerId = docker @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to start $Name"
    }
    Write-Host "Started $Name ($containerId)"
}

$esArgs = @(
    "run", "--detach", "--name", "dongzhiyun-es01",
    "--network", $NetworkName, "--network-alias", "es01",
    "--restart", "unless-stopped", "--env-file", $resolvedEnv,
    "--env", "node.name=es01",
    "--env", "discovery.type=single-node",
    "--env", "xpack.security.enabled=true",
    "--env", "xpack.security.http.ssl.enabled=false",
    "--env", "xpack.security.transport.ssl.enabled=false",
    "--memory", $EsMemory,
    "--volume", "dongzhiyun_esdata01:/usr/share/elasticsearch/data"
)
if ($PublishPorts) { $esArgs += @("--publish", "127.0.0.1:1200:9200") }
$esArgs += $ElasticsearchImage
Start-InfraContainer "dongzhiyun-es01" $esArgs

$mysqlArgs = @(
    "run", "--detach", "--name", "dongzhiyun-mysql",
    "--network", $NetworkName, "--network-alias", "mysql",
    "--restart", "unless-stopped", "--env-file", $resolvedEnv,
    "--volume", "dongzhiyun_mysql_data:/var/lib/mysql"
)
if ($PublishPorts) { $mysqlArgs += @("--publish", "127.0.0.1:3306:3306") }
$mysqlArgs += @(
    $MySqlImage,
    "--max_connections=1000",
    "--character-set-server=utf8mb4",
    "--collation-server=utf8mb4_unicode_ci",
    "--default-authentication-plugin=mysql_native_password"
)
Start-InfraContainer "dongzhiyun-mysql" $mysqlArgs

$minioArgs = @(
    "run", "--detach", "--name", "dongzhiyun-minio",
    "--network", $NetworkName, "--network-alias", "minio",
    "--restart", "unless-stopped", "--env-file", $resolvedEnv,
    "--volume", "dongzhiyun_minio_data:/data"
)
if ($PublishPorts) {
    $minioArgs += @("--publish", "127.0.0.1:9000:9000", "--publish", "127.0.0.1:9001:9001")
}
$minioArgs += @($MinioImage, "server", "--console-address", ":9001", "/data")
Start-InfraContainer "dongzhiyun-minio" $minioArgs

$redisArgs = @(
    "run", "--detach", "--name", "dongzhiyun-redis",
    "--network", $NetworkName, "--network-alias", "redis",
    "--restart", "unless-stopped", "--env-file", $resolvedEnv,
    "--volume", "dongzhiyun_redis_data:/data"
)
if ($PublishPorts) { $redisArgs += @("--publish", "127.0.0.1:6379:6379") }
$redisArgs += @(
    $RedisImage, "sh", "-c",
    'exec redis-server --requirepass "$REDIS_PASSWORD" --maxmemory 128mb --maxmemory-policy allkeys-lru'
)
Start-InfraContainer "dongzhiyun-redis" $redisArgs

Write-Host "Local infrastructure started on Docker network $NetworkName."
Write-Host "Named volumes were created or reused; no application data was deleted."
