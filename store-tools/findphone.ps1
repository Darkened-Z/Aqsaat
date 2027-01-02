# Waits until exactly one phone is ready for adb. Until then it says what is wrong,
# in the black window and as an Urdu pop-up that closes by itself once that is fixed.
param([string]$Adb)
$text = @{
  allow    = 'PHONE FOUND, BUT NOT ALLOWED YET.', 'Unlock the phone and tap ALLOW on its screen.', 'No message there? Unplug the cable and plug it in again.'
  debugoff = 'THE CABLE WORKS, BUT USB DEBUGGING IS OFF.', 'On the phone: Settings > About phone > tap Build number 7 times,', 'then Developer options > turn ON USB debugging.'
  nousb    = 'THE COMPUTER CANNOT SEE THE PHONE.', 'Try another cable (many only charge), then another USB port.', 'Check USB debugging is ON, and choose File transfer on the phone.'
  replug   = 'THE PHONE IS NOT ANSWERING.', 'Unplug the cable, unlock the phone, and plug it in again.'
  many     = 'MORE THAN ONE PHONE IS CONNECTED.', 'Leave only the phone you want to lock.'
}

function Get-Problem {
  $phones = @(& $Adb devices 2>$null | Where-Object { $_ -match '^\S+\t\S' } | ForEach-Object { ($_ -split '\t')[1].Trim() })
  if ($phones.Count -gt 1) { return 'many' }
  if ($phones.Count -eq 1) {
    if ($phones[0] -eq 'device') { return '' }
    if ($phones[0] -match '^(unauthorized|authorizing)') { return 'allow' }
    return 'replug'
  }
  # Windows lists a phone in File transfer mode as a portable device; USB sticks show up there too, but not under USB\.
  if (Get-PnpDevice -PresentOnly -Class WPD -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -like 'USB\*' }) { return 'debugoff' }
  return 'nousb'
}

$shown = ''; $last = ''; $popup = $null
while ($true) {
  $now = Get-Problem
  if ($now -ne $shown -and $popup) { if (-not $popup.HasExited) { $popup.Kill() }; $popup = $null }
  if (-not $now) { exit 0 }
  # Seen twice in a row before it is shown: a phone passes through other states while it connects.
  if ($now -eq $last -and $now -ne $shown) {
    Write-Host ''
    $text[$now] | ForEach-Object { Write-Host "  $_" -ForegroundColor Yellow }
    Write-Host '  Still looking. It goes on by itself once the phone is ready...'
    $popup = Start-Process powershell -NoNewWindow -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSScriptRoot\msg.ps1`" $now"
    $shown = $now
  }
  $last = $now
  Start-Sleep -Seconds 3
}
