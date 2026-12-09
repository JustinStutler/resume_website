# Serve the portfolio chat from this PC.
#
# Starts Ollama (model kept loaded, localhost only), the Flask chat backend
# under Waitress on 127.0.0.1:5001, and a Tailscale Funnel that publishes only
# that backend. Safe to run again: the backend and Funnel are restarted, and
# Ollama is left alone if this script already started it.
#
#   powershell -ExecutionPolicy Bypass -File local_llm\start.ps1

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = Split-Path $here
$envFile = Join-Path $here '.env'
$defaultBaseModel = 'qwen2.5:14b'
$servedModel = 'portfolio-chat'   # base model + fixed 8k context
$contextLength = 8192
$backendPort = 5001

# --- 1. settings, kept in local_llm/.env (gitignored) ------------------------
if (-not (Test-Path $envFile)) {
    [IO.File]::WriteAllLines($envFile, @("LOCAL_LLM_BASE_MODEL=$defaultBaseModel"), (New-Object Text.UTF8Encoding $false))
    Write-Host "Created $envFile."
}
$settings = @{}
Get-Content $envFile | Where-Object { $_ -match '^\s*([^#=]+)=(.*)$' } |
    ForEach-Object { $settings[$Matches[1].Trim()] = $Matches[2].Trim() }

function Assert-Ok($what) {
    if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)." }
}

function Stop-PythonOnPort($port) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
        $owner = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
        if ($owner.ProcessName -notmatch '^python') { throw "Port $port is used by $($owner.ProcessName), not this project." }
        Stop-Process -Id $_.OwningProcess -Force -Confirm:$false
    }
}

# --- 2. Ollama ---------------------------------------------------------------
function Test-Url($url) {
    try { Invoke-RestMethod $url -TimeoutSec 3 | Out-Null; return $true } catch { return $false }
}
# The Ollama tray app starts its own server with 4 parallel slots, which
# reserves 4x the context memory and pushes the model off the 12 GB GPU.
# Replace it with a server started here with one slot.
$markerFile = Join-Path $here '.ollama-pid'
$ours = $false
if (Test-Path $markerFile) {
    $known = Get-Process -Id (Get-Content $markerFile) -ErrorAction SilentlyContinue
    $ours = $known -and $known.ProcessName -eq 'ollama'   # PIDs get reused
}
if (-not $ours) {
    Get-Process 'ollama app', 'ollama' -ErrorAction SilentlyContinue | Stop-Process -Force -Confirm:$false
    Start-Sleep 2
    $env:OLLAMA_NUM_PARALLEL = '1'
    $env:OLLAMA_KEEP_ALIVE = '-1'          # keep the model in VRAM
    $env:OLLAMA_HOST = '127.0.0.1:11434'   # never listen beyond this PC
    $proc = Start-Process ollama -ArgumentList 'serve' -WindowStyle Hidden -PassThru
    Set-Content $markerFile $proc.Id -Encoding ascii
    Write-Host 'Started Ollama.'
    for ($i = 0; $i -lt 20 -and -not (Test-Url 'http://127.0.0.1:11434/api/tags'); $i++) { Start-Sleep 1 }
}
# Ollama otherwise picks a huge context window that pushes the model off the
# GPU; build a copy of the base model with a fixed one
$baseModel = if ($settings.LOCAL_LLM_BASE_MODEL) { $settings.LOCAL_LLM_BASE_MODEL } else { $defaultBaseModel }
$modelfile = Join-Path $env:TEMP 'portfolio-chat.Modelfile'
[IO.File]::WriteAllLines($modelfile, @("FROM $baseModel", "PARAMETER num_ctx $contextLength"), (New-Object Text.UTF8Encoding $false))
ollama create $servedModel -f $modelfile | Out-Null
Assert-Ok "ollama create $servedModel from $baseModel"
# load it now so the first visitor does not wait for it
$warm = @{ model = $servedModel; prompt = ''; keep_alive = -1 } | ConvertTo-Json
Invoke-RestMethod 'http://127.0.0.1:11434/api/generate' -Method Post -Body $warm -TimeoutSec 600 | Out-Null
Write-Host "Model $servedModel ($baseModel, $contextLength context) loaded."

# --- 3. chat backend -----------------------------------------------------------
# restart every time so it always runs the current code
Stop-PythonOnPort $backendPort
Start-Sleep 1
$python = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) { $python = 'python' }
$log = Join-Path $here 'backend.log'
$env:LLM_MODEL = $servedModel
$env:CHAT_BACKEND_PORT = "$backendPort"
# cmd does the log redirection: Start-Process -RedirectStandard* would let the
# backend inherit this script's own output handles, so anything capturing this
# script's output (a pipe, a scheduled task's log) would wait on it forever
$command = "`"$python`" serve.py > `"$(Join-Path $here 'backend.out.log')`" 2> `"$log`""
Start-Process cmd -ArgumentList '/d', '/c', "`"$command`"" -WorkingDirectory (Join-Path $repo 'server') -WindowStyle Hidden
for ($i = 0; $i -lt 20 -and -not (Get-NetTCPConnection -LocalPort $backendPort -State Listen -ErrorAction SilentlyContinue); $i++) { Start-Sleep 1 }
if (-not (Get-NetTCPConnection -LocalPort $backendPort -State Listen -ErrorAction SilentlyContinue)) {
    throw "The chat backend did not start; see $log."
}
Write-Host "Started the chat backend on 127.0.0.1:$backendPort (log: $log)."

# --- 4. Tailscale Funnel -----------------------------------------------------
# first run: tailscale may print a link to enable Funnel for this tailnet.
# Publishing at / replaces the old token-proxy mapping.
tailscale funnel --bg "http://127.0.0.1:$backendPort"
Assert-Ok 'tailscale funnel'
$dns = ((tailscale status --json | ConvertFrom-Json).Self.DNSName).TrimEnd('.')
$url = "https://$dns/ask"

$configJs = Join-Path $repo 'client\js\config.js'
Write-Host ''
if ((Get-Content $configJs -Raw).Contains("'$url'")) {
    Write-Host "The chat is live at $url"
} else {
    Write-Host "Set BACKEND_URL in client\js\config.js to '$url' and redeploy the site."
}
