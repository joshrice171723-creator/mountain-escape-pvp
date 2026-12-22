param([switch]$ServerOnly)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$dir=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$url='http://127.0.0.1:48763'
function Test-MountainEscapeDashboard {
  try {
    $state=Invoke-RestMethod -UseBasicParsing -Uri "$url/state" -TimeoutSec 3 -MaximumRedirection 0
    # A running desk pins its source. Only refresh a stale idle viewer on manual reopen.
    if($state.deskVersion -eq 'v92.5' -and $state.paused -and !$state.active -and
       $state.blocked -like 'The private copy changed.*' -and $state.source -match '^[0-9a-f]{40}$' -and
       (git -C $dir rev-parse HEAD) -ne $state.source -and !(git -C $dir status --porcelain)){
      $listener=Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 48763 -State Listen
      $viewer=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
      if($viewer.Name -eq 'node.exe' -and $viewer.CommandLine -match 'node.exe"? server\.mjs$' -and
         !(Test-Path -LiteralPath (Join-Path $dir 'local/session.json')) -and
         !(Test-Path -LiteralPath (Join-Path $dir 'session.lock'))){
        Stop-Process -Id $viewer.ProcessId -ErrorAction Stop
        return $false
      }
    }
    return ($state.deskVersion -eq 'v92.5' -and $null -ne $state.paused -and $null -ne $state.party -and $null -ne $state.charges -and $state.commit -match '^[0-9a-f]+$')
  }catch{return $false}
}
try {
  $chrome=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe") | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1
  if(-not $chrome){throw 'Google Chrome is missing. Install Chrome to open the QA desk.'}
  if(-not (Test-MountainEscapeDashboard)){
    if(-not (Test-Path -LiteralPath (Join-Path $dir 'server.mjs'))){throw 'The dashboard folder has moved.'}
    $env:Path="$env:ProgramFiles\nodejs;$env:ProgramFiles\Git\cmd;$env:ProgramFiles\GitHub CLI;"+$env:Path
    if(-not (Get-Command pwsh.exe -ErrorAction SilentlyContinue)){
      $runtime=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1
      if($runtime){$env:Path=$runtime.InstallLocation+'\dependencies\native\powershell;'+$env:Path}
    }
    if(-not (Get-Command codex.exe -ErrorAction SilentlyContinue)){
      $app=Get-AppxPackage -Name 'OpenAI.Codex' | Select-Object -First 1
      if($app){$env:Path=$app.InstallLocation+'\app\resources;'+$env:Path}
    }
    $node=(Get-Command node.exe).Source
    $env:MEP_KEY_PRESENT=if([Environment]::GetEnvironmentVariable('OPENAI_API_KEY','User') -match '^sk-\S+$'){'yes'}else{'no'}
    Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
    Start-Process -FilePath $node -WorkingDirectory $dir -ArgumentList 'server.mjs' -WindowStyle Hidden
    for($i=0;$i -lt 24;$i++){
      Start-Sleep -Milliseconds 350
      if(Test-MountainEscapeDashboard){break}
    }
    if($i -eq 24){throw 'The QA desk did not respond. Check that port 48763 is available.'}
  }
  if(!$ServerOnly){Start-Process -FilePath $chrome -ArgumentList '--new-window',"$url/"}
}catch{
  Add-Type -AssemblyName System.Windows.Forms
  [void][System.Windows.Forms.MessageBox]::Show($_.Exception.Message,'Mountain Escape PvP - QA Desk')
}
