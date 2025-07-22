@echo off
title LAD TRANSPORTE - Sistema Desktop
color 0F
echo.
echo  ====================================
echo    LAD TRANSPORTE - SISTEMA DESKTOP
echo  ====================================
echo.
echo  🚀 Iniciando aplicacao...
echo  💾 Carregando banco de dados...
echo  🖥️  Preparando interface...
echo.

REM Verificar se Node.js está disponível
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo  ❌ Node.js nao encontrado!
    echo.
    echo  📥 Para funcionar, instale Node.js:
    echo     https://nodejs.org/
    echo.
    pause
    exit
)

REM Definir variável de ambiente para desktop
set ELECTRON=1
set NODE_ENV=production

REM Iniciar servidor em segundo plano
echo  🌐 Iniciando servidor local...
start /B node index.js

REM Aguardar servidor iniciar
timeout /t 3 /nobreak >nul

REM Verificar se Electron está disponível
where electron >nul 2>nul
if %errorlevel% neq 0 (
    echo  ⚠️  Electron nao encontrado, usando navegador...
    echo  🌐 Abrindo no navegador padrao...
    start http://localhost:5000
) else (
    echo  🖥️  Abrindo aplicacao desktop...
    electron main.js
)

echo.
echo  ✅ LAD TRANSPORTE iniciado com sucesso!
echo  📊 Acesse: http://localhost:5000
echo.
pause