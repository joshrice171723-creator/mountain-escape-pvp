param([Parameter(Mandatory=$true)][ValidatePattern('^qa-\d{13}$')][string]$Ticket)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
# Manual Start creates an exclusive session ticket. No unattended kickoff.
$session = Get-Content -Raw -LiteralPath 'local/session.json' | ConvertFrom-Json
if ($Ticket -cne $session.id) { throw 'This run is not active.' }
try {
  $env:OPENAI_API_KEY = [Environment]::GetEnvironmentVariable('OPENAI_API_KEY','User')
  $env:MEP_QA_SESSION = 'owner-started'
  & node.exe agent.mjs run $Ticket
  if ($LASTEXITCODE -ne 0) { throw 'Run stopped. Inspect the dashboard.' }
} finally {
  Remove-Item Env:OPENAI_API_KEY,Env:MEP_QA_SESSION -ErrorAction SilentlyContinue
}
