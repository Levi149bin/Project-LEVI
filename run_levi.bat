@echo off
title Levi Launcher

cd /d "%~dp0"

echo [1/4] Checking folder...
if not exist "brain.py" (
  echo ERROR: brain.py not found in %cd%
  pause & exit /b
)

echo [2/4] Checking venv python...
if not exist ".venv\Scripts\pythonw.exe" (
  echo ERROR: .venv pythonw.exe missing! Run: python -m venv .venv
  pause & exit /b
)

echo [3/4] Starting brain.py (logging to levi_log.txt)...
start "" /wait ".venv\Scripts\python.exe" brain.py > levi_log.txt 2>&1