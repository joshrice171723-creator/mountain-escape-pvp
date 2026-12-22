$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$file=if(Test-Path -LiteralPath 'local/settings.json'){'local/settings.json'}else{'settings.json'}
if((Get-Content -Raw -LiteralPath $file|ConvertFrom-Json).paused -ne $false){Write-Host 'QA is paused.';return}
$oldKey=$env:OPENAI_API_KEY
try {
 $env:OPENAI_API_KEY=[Environment]::GetEnvironmentVariable('OPENAI_API_KEY','User')
 $env:MEP_QA_SESSION='owner-started'
 node agent.mjs run
 if($LASTEXITCODE -ne 0){throw 'Run stopped. Inspect the dashboard.'}
}finally{
 $env:OPENAI_API_KEY=$oldKey
 Remove-Item Env:MEP_QA_SESSION -ErrorAction SilentlyContinue
}
