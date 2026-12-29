@echo off
title Aqsaat WhatsApp Setup
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference = 'Stop'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; $f = Join-Path $env:TEMP 'aqsaat-bot-install.ps1'; Invoke-WebRequest -UseBasicParsing https://aqsaat.vercel.app/bot/install.ps1 -OutFile $f; & $f"
echo.
pause
