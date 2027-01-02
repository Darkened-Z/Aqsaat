@echo off
setlocal enabledelayedexpansion
title Warraich Corporation - Lock a Phone
color 0A
cd /d "%~dp0"
echo "%~dp0" | find /I "%TEMP%" >nul && ( echo  Please EXTRACT the ZIP first ^(right-click ^> Extract All^), then run LockPhone.bat from that folder. & pause & exit /b )

set ADB=%~dp0platform-tools\adb.exe
REM Same build as the setup QR (newest), not device-lock.apk which feeds self-updates.
set APK=%~dp0device-lock.apk
set PKG=com.warraich.devicelock/.AdminReceiver
REM Urdu pop-up for each step; the console text below stays in English.
set MSG=powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0msg.ps1"

echo(
echo  ============================================================
echo    WARRAICH CORPORATION  -  PHONE LOCK TOOL
echo  ============================================================
echo(

REM ---- First-run setup: fetch adb tools if missing ----
if not exist "%ADB%" (
  echo  First time setup. Downloading tools, please wait...
  powershell -NoProfile -Command "try{Invoke-WebRequest 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile 'pt.zip'}catch{exit 1}"
  if errorlevel 1 ( echo  COULD NOT DOWNLOAD TOOLS - check internet. & %MSG% notools & exit /b )
  powershell -NoProfile -Command "Expand-Archive -Force 'pt.zip' '.'"
  del pt.zip >nul 2>&1
)

REM ---- Refresh the lock app; keep the bundled copy if offline ----
echo  Getting the latest lock app...
powershell -NoProfile -Command "try{Invoke-WebRequest 'https://aqsaat.vercel.app/device-lock-setup.apk' -OutFile 'device-lock.new'}catch{exit 1}"
if not errorlevel 1 ( move /y "device-lock.new" "%APK%" >nul ) else ( del "device-lock.new" >nul 2>&1 & echo  No internet - using the lock app included in this folder. )
if not exist "%APK%" ( echo  COULD NOT DOWNLOAD LOCK APP - connect to internet and try again. & %MSG% noapk & exit /b )

echo(
echo  BEFORE YOU START, THE PHONE MUST BE:
echo    1^) Factory reset  (NO Google account added)
echo    2^) USB debugging turned ON
echo    3^) Connected with the USB cable
echo    4^) Tap ALLOW on the phone when it asks about this computer
echo(
echo  Press OK on the Urdu message when the phone is connected...
%MSG% start

echo(
echo  Looking for the phone...
"%ADB%" start-server >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0findphone.ps1" "%ADB%"
if not !errorlevel!==0 ( echo  Could not look for the phone. Extract the whole ZIP again and retry. & pause & exit /b )
echo  Phone found. Checking for accounts...
REM An account on the phone makes Android refuse the lock step, so stop before installing anything.
"%ADB%" shell dumpsys account > "%~dp0accounts.txt" 2>&1
findstr /C:"Account {name=" "%~dp0accounts.txt" > "%~dp0found.txt"
if !errorlevel!==0 (
  color 0C
  echo(
  echo  ============================================================
  echo    STOP - THIS PHONE HAS AN ACCOUNT ON IT.
  echo  ============================================================
  type "%~dp0found.txt"
  echo(
  echo  Nothing was installed. Factory reset the phone, skip every
  echo  account screen ^(Google, Tecno, Xiaomi, Vivo...^), then retry.
  del "%~dp0accounts.txt" "%~dp0found.txt" >nul 2>&1
  %MSG% stop
  exit /b
)
del "%~dp0accounts.txt" "%~dp0found.txt" >nul 2>&1
echo  No accounts. Installing the lock app...
"%ADB%" install -r "%APK%"

echo  Applying the lock...
"%ADB%" shell dpm set-device-owner %PKG% > "%~dp0result.txt" 2>&1
type "%~dp0result.txt"
echo(

set OK=0
findstr /C:"Success" "%~dp0result.txt" >nul && set OK=1
REM Run again on a phone that is already locked-ready: the app is already its owner.
if !OK!==0 (
  "%ADB%" shell dpm list-owners > "%~dp0owners.txt" 2>&1
  findstr /C:"com.warraich.devicelock" "%~dp0owners.txt" >nul && set OK=1
  del "%~dp0owners.txt" >nul 2>&1
)
if !OK!==1 (
  color 0A
  echo  ============================================================
  echo    DONE^^!  THIS PHONE IS NOW LOCKED-READY.
  echo  ============================================================
  echo  Next: open the "Device Lock" app on the phone and type the
  echo  7-letter enrollment code from the Devices page.
  "%ADB%" shell monkey -p com.warraich.devicelock 1 >nul 2>&1
  %MSG% done
) else (
  color 0C
  echo  ============================================================
  echo    IT DID NOT WORK.
  echo  ============================================================
  REM A lock app that is not the phone's owner can't lock anything, so take it off
  REM rather than let the phone be enrolled half set up.
  "%ADB%" uninstall com.warraich.devicelock >nul 2>&1
  echo  The lock app has been REMOVED from the phone. Do NOT create
  echo  or type an enrollment code for this phone yet.
  echo(
  echo  Most common reason: a Google account is still on the phone.
  echo  Factory reset again, DO NOT add any account, then retry.
  echo  If it still fails, send this screen to the owner.
  %MSG% fail
)
del "%~dp0result.txt" >nul 2>&1
echo(
pause
