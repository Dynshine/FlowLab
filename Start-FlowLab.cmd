@echo off
setlocal
chcp 65001 >nul
title FlowLab
cd /d "%~dp0"
set PYTHONUTF8=1
set PYTHONNOUSERSITE=1
set PIP_DISABLE_PIP_VERSION_CHECK=1
if not exist "server\launcher.py" goto missingfiles
if not exist "dist\index.html" goto missingfiles
echo [1/3] 正在检查运行环境。首次启动可能需要一分钟，请勿关闭窗口。
if exist ".venv\Scripts\python.exe" goto ready
where python.exe >nul 2>&1
if errorlevel 1 goto usepy
python.exe -c "import sys;sys.exit(0 if (3,11)<=sys.version_info[:2]<=(3,14) else 1)" >nul 2>&1
if errorlevel 1 goto usepy
python.exe -m venv .venv
if errorlevel 1 goto problem
goto ready
:usepy
where py.exe >nul 2>&1
if errorlevel 1 goto missing
py.exe -3 -m venv .venv
if errorlevel 1 goto problem
:ready
echo [2/3] 正在检查课堂服务依赖。
".venv\Scripts\python.exe" -c "import sqlite3,ssl,fastapi,uvicorn,httpx,pydantic_core" >nul 2>&1
if not errorlevel 1 goto launch
echo 正在补全依赖。请等待出现“已就绪”。
".venv\Scripts\python.exe" -m pip --version >nul 2>&1
if not errorlevel 1 goto install
".venv\Scripts\python.exe" -m ensurepip --upgrade
if errorlevel 1 goto problem
:install
if exist "wheels\fastapi-*.whl" goto offline
echo GitHub 源码首次启动需要联网下载依赖。
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check --only-binary=:all: -r requirements.txt
if errorlevel 1 goto problem
goto launch
:offline
".venv\Scripts\python.exe" -m pip install --no-index --find-links=wheels --disable-pip-version-check --no-compile -r requirements.txt
if errorlevel 1 goto problem
:launch
".venv\Scripts\python.exe" -u server\launcher.py
if "%ERRORLEVEL%"=="1" goto problem
exit /b 0
:missingfiles
echo 找不到完整课堂文件。请先解压整个压缩包，再运行本文件。
pause
exit /b 1
:missing
echo 需要 64 位 Python 3.11 至 3.14。请查看 README.md。
pause
exit /b 1
:problem
echo 课堂未能正常运行。请保留本窗口中的具体错误信息。
pause
exit /b 1

