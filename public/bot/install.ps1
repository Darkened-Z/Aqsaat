# Puts the Aqsaat WhatsApp bot on this PC and starts it with Windows. The bot updates
# itself after that. Run it again only to change the setup code; the link is kept.
param(
  [string]$Site = 'https://aqsaat.vercel.app',
  [string]$Dir = (Join-Path $env:USERPROFILE 'AqsaatWhatsApp'),
  [string]$Code = '',
  [switch]$NoStart
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$nodeVersion = 'v24.24.0'
$nodeSha = '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'

function Stop-Bot {
  $pidFile = Join-Path $Dir 'bot.pid'
  Set-Content (Join-Path $Dir 'stop') '1'
  if (Test-Path $pidFile) {
    $p = Get-Process -Id ([int](Get-Content $pidFile)) -ErrorAction SilentlyContinue
    if ($p -and $p.Path -and $p.Path.StartsWith($Dir)) { & "$env:SystemRoot\System32\taskkill.exe" /PID $p.Id /T /F | Out-Null; Start-Sleep 2 }
    Remove-Item $pidFile -Force
  }
}

try {
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'This PC has 32-bit Windows. The bot needs 64-bit Windows.' }
  Write-Host ''
  Write-Host ' Aqsaat WhatsApp setup' -ForegroundColor Green
  Write-Host ''
  New-Item -ItemType Directory -Force $Dir | Out-Null

  $cfgFile = Join-Path $Dir 'config.json'
  if (-not $Code) {
    $hint = ''
    if (Test-Path $cfgFile) { $hint = ' (or press Enter to keep the old one)' }
    $Code = (Read-Host " Paste the setup code from the WA Automation page$hint").Trim()
  }
  if ($Code -or -not (Test-Path $cfgFile)) {
    if ($Code -notmatch '^[0-9a-f]{48}$') { throw 'That is not a setup code. Copy it again from the WA Automation page.' }
    @{ site = $Site; token = $Code } | ConvertTo-Json | Set-Content $cfgFile -Encoding UTF8
  }

  Stop-Bot

  $node = Join-Path $Dir "node-$nodeVersion-win-x64"
  if (-not (Test-Path (Join-Path $node 'node.exe'))) {
    Write-Host ' 1 of 3  Downloading Node.js...'
    $zip = Join-Path $Dir 'node.zip'
    Invoke-WebRequest -UseBasicParsing "https://nodejs.org/dist/$nodeVersion/node-$nodeVersion-win-x64.zip" -OutFile $zip
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $nodeSha) { Remove-Item $zip -Force; throw 'The Node.js download was damaged. Run the setup again.' }
    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
    if (Test-Path $tar) { & $tar -xf $zip -C $Dir; if ($LASTEXITCODE -ne 0) { throw 'Could not unpack Node.js.' } }
    else { Expand-Archive $zip $Dir -Force }
    Remove-Item $zip -Force
  }

  Write-Host ' 2 of 3  Downloading the bot...'
  Invoke-WebRequest -UseBasicParsing "$Site/bot/launcher.js" -OutFile (Join-Path $Dir 'launcher.js')
  # Left by the first setup, before the bot had its own version folders.
  foreach ($f in 'bot.js', 'package.json', 'package-lock.json', 'node_modules') { $old = Join-Path $Dir $f; if (Test-Path $old) { Remove-Item $old -Recurse -Force } }
  $ErrorActionPreference = 'Continue'
  & (Join-Path $node 'node.exe') (Join-Path $Dir 'launcher.js') --install
  $ok = $LASTEXITCODE -eq 0
  $ErrorActionPreference = 'Stop'
  if (-not $ok) { throw 'The bot files did not download fully. Check the internet and run the setup again.' }

  Write-Host ' 3 of 3  Turning on start with Windows...'
  # Starts the bot again whenever it stops, until the setup asks it to stop.
  $run = "@echo off`r`ncd /d `"%~dp0`"`r`n:again`r`nif exist stop exit /b`r`n`"%~dp0node-$nodeVersion-win-x64\node.exe`" launcher.js`r`nif %errorlevel%==3 exit /b`r`nping -n 16 127.0.0.1 >nul`r`ngoto again`r`n"
  [IO.File]::WriteAllText((Join-Path $Dir 'run.cmd'), $run, [Text.Encoding]::ASCII)
  $vbs = "Set fso = CreateObject(`"Scripting.FileSystemObject`")`r`nCreateObject(`"WScript.Shell`").Run `"`"`"`" & fso.GetParentFolderName(WScript.ScriptFullName) & `"\run.cmd`"`"`", 0`r`n"
  $vbsFile = Join-Path $Dir 'start.vbs'
  [IO.File]::WriteAllText($vbsFile, $vbs, [Text.Encoding]::ASCII)
  Remove-Item (Join-Path $Dir 'stop') -Force

  if (-not $NoStart) {
    $lnk = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'Aqsaat WhatsApp.lnk'))
    $lnk.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
    $lnk.Arguments = "`"$vbsFile`""
    $lnk.WorkingDirectory = $Dir
    $lnk.Save()
    Start-Process $lnk.TargetPath $lnk.Arguments
    Start-Process "$Site/?r=automation"
  }
  Write-Host ''
  Write-Host ' Done. The bot is running and will start with Windows.' -ForegroundColor Green
  Write-Host ' Next: open WA Automation on the site and scan the QR code. It shows in about a minute.'
} catch {
  Write-Host ''
  Write-Host " Setup stopped: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
