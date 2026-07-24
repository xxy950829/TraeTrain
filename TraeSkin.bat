@echo off
setlocal
rem ============================================
rem Trae Skin launcher (pure ASCII, no console for non-debug runs)
rem ============================================
cd /d "%~dp0"

rem Clear ELECTRON_RUN_AS_NODE so Trae Work doesn't degrade into Node mode.
set "ELECTRON_RUN_AS_NODE="
set "NODE_OPTIONS="

rem Launch via bundled node runtime.
"%~dp0bin\node.exe" "%~dp0dist\launcher.js" > "%~dp0trae-skin.log" 2>&1

rem If launcher exited non-zero, show the log via notepad for quick diagnosis.
if errorlevel 1 (
  echo.
  echo Trae Skin exited with error. Opening trae-skin.log ...
  start "" notepad "%~dp0trae-skin.log"
)