$ErrorActionPreference = 'Stop'
$composeFile = Join-Path $PSScriptRoot '..\docker\test\docker-compose.yml'
$composeFile = [System.IO.Path]::GetFullPath($composeFile)
$serverStdout = Join-Path $env:TEMP ('textprojector-api-test-' + [guid]::NewGuid().ToString('N') + '.out.log')
$serverStderr = Join-Path $env:TEMP ('textprojector-api-test-' + [guid]::NewGuid().ToString('N') + '.err.log')
$server = $null
$testExitCode = 1

Push-Location (Join-Path $PSScriptRoot '..')
try {
    docker compose -f $composeFile up --detach --wait
    if ($LASTEXITCODE -ne 0) {
        throw 'Unable to start the regression-test databases.'
    }

    $env:NODE_ENV = 'test'
    $env:API_ROOT_PATH = '/api/v1'
    $env:API_BASE_URL = 'http://127.0.0.1:3101/api/v1'
    $env:PORT = '3101'
    $env:DB_TYPE = 'mysql'
    $env:DB_HOST = '127.0.0.1'
    $env:DB_PORT = '3307'
    $env:DB_USERNAME = 'root'
    $env:DB_PASSWORD = 'TestOnlyMysqlPassword'
    $env:DB_NAME = 'otp_database_test'
    $env:DB_SYNCHRONIZE = 'false'
    $env:DB_LOGGING = 'false'
    $env:MONGO_HOST = '127.0.0.1'
    $env:MONGO_PORT = '27019'
    $env:MONGO_USERNAME = 'root'
    $env:MONGO_PASSWORD = 'TestOnlyMongoPassword'
    $env:MONGO_DB_NAME = 'otpcontenttest'
    $env:JWT_SECRET = 'local-regression-test-secret-only'
    $env:JWT_ACCESS_EXPIRES_IN = '3600'
    $env:JWT_REFRESH_EXPIRES_IN = '604800'

    $node = Get-Command node.exe
    $server = Start-Process `
        -FilePath $node.Source `
        -ArgumentList @('-r', 'ts-node/register', 'src/main.ts') `
        -WorkingDirectory (Get-Location).Path `
        -RedirectStandardOutput $serverStdout `
        -RedirectStandardError $serverStderr `
        -PassThru

    $serverReady = $false
    $lastStartupError = $null
    for ($attempt = 0; $attempt -lt 60; $attempt += 1) {
        if ($server.HasExited) {
            throw "The API process exited during startup. $([System.IO.File]::ReadAllText($serverStderr))"
        }
        try {
            $null = Invoke-WebRequest `
                -Uri "$($env:API_BASE_URL)/songs/search?search=NonRegression" `
                -TimeoutSec 3 `
                -UseBasicParsing
            $serverReady = $true
            break
        }
        catch {
            $lastStartupError = $_.Exception.Message
            Start-Sleep -Seconds 1
        }
    }
    if (-not $serverReady) {
        throw "The API did not become ready within 60 seconds. Last request error: $lastStartupError`n$([System.IO.File]::ReadAllText($serverStderr))"
    }

    npm run test:e2e -- --runInBand
    $testExitCode = $LASTEXITCODE
}
catch {
    Write-Error $_
}
finally {
    if ($server -and -not $server.HasExited) {
        Stop-Process -Id $server.Id -Force
    }
    docker compose -f $composeFile down --volumes --remove-orphans
    if ($LASTEXITCODE -ne 0) {
        Write-Warning 'Docker cleanup reported an error.'
    }
    Remove-Item -LiteralPath $serverStdout, $serverStderr -Force -ErrorAction SilentlyContinue
    Pop-Location
}

exit $testExitCode
