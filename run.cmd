@echo off
setlocal
cd /d "%~dp0" || exit /b 1

rem Prefer the portable Node distribution when available, then try the system PATH.
for /d %%D in (".tools\node-v24.*-win-x64") do (
    if exist "%%~fD\node.exe" set "PATH=%%~fD;%PATH%"
)
where.exe node.exe >nul 2>&1
if errorlevel 1 (
    echo Node.js is missing. Install Node.js 24.15+ with npm and reopen PowerShell.
    exit /b 1
)
node.exe run.mjs %*
exit /b %errorlevel%
