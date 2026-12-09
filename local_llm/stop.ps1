# Stop serving the portfolio chat from this PC: turns off the Tailscale Funnel,
# then stops the chat backend and the Ollama server that start.ps1 ran.
# The site's chat shows "temporarily unavailable" until start.ps1 runs again.
#
#   powershell -ExecutionPolicy Bypass -File local_llm\stop.ps1

$here = $PSScriptRoot

tailscale funnel --https=443 off | Out-Null

# the chat backend
Get-NetTCPConnection -LocalPort 5001 -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
    $owner = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
    if ($owner.ProcessName -match '^python') { Stop-Process -Id $_.OwningProcess -Force -Confirm:$false }
}

# the Ollama server start.ps1 started, if it is still that process: after a
# reboot the recorded PID can belong to something else entirely
$markerFile = Join-Path $here '.ollama-pid'
if (Test-Path $markerFile) {
    $known = Get-Process -Id (Get-Content $markerFile) -ErrorAction SilentlyContinue
    if ($known -and $known.ProcessName -eq 'ollama') {
        Stop-Process -Id $known.Id -Force -Confirm:$false
    }
    Remove-Item $markerFile
}
Write-Host 'Stopped the funnel, chat backend and Ollama.'
