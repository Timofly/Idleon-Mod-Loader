@echo off
cd /d "%~dp0"
python -m pip install pywebview pyinstaller || goto fail
python -m PyInstaller --noconfirm --clean --onefile --windowed --name IdleOnModLoader --collect-all webview --distpath . app.py || goto fail
echo.
echo Done. Start IdleOnModLoader.exe in this folder.
pause
exit /b
:fail
echo.
echo Build failed, see the messages above.
pause
