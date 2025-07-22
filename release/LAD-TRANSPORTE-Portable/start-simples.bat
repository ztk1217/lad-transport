@echo off
title LAD TRANSPORTE - Sistema Desktop
echo.
echo  ====================================
echo    LAD TRANSPORTE - SISTEMA DESKTOP
echo  ====================================
echo.
echo  Iniciando aplicacao...
echo.

REM Definir variável de ambiente
set NODE_ENV=production
set ELECTRON=1

REM Iniciar diretamente no navegador (mais compatível)
echo  Abrindo no navegador...
node index.js
if errorlevel 1 (
    echo.
    echo  Erro ao iniciar servidor. Tentando navegador diretamente...
    start http://localhost:5000
    timeout /t 2 /nobreak >nul
    node index.js
)

pause