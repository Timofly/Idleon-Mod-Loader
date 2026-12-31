@echo off
cd /d "%~dp0"
python launcher.py --classic
if errorlevel 1 pause
