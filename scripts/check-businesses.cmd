@echo off
rem Run by the Windows scheduled task "Ownit business check" (08:00, 14:00, 20:00).
rem Output of the last run goes to %LOCALAPPDATA%\Temp\ownit-health-check.log
cd /d "%~dp0.."
"%ProgramFiles%\nodejs\node.exe" node_modules\tsx\dist\cli.mjs scripts\check-businesses.ts > "%LOCALAPPDATA%\Temp\ownit-health-check.log" 2>&1
