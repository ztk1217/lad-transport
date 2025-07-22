@echo off
title LAD TRANSPORTE - Desktop SQLite
color 0B
cls
echo.
echo  ====================================
echo    LAD TRANSPORTE - DESKTOP SQLITE
echo  ====================================
echo.

REM Definir modo desktop
set ELECTRON=1
set NODE_ENV=production
set DESKTOP=true

echo  🖥️  Modo Desktop ativado
echo  💾 Usando banco SQLite local
echo  📁 Dados salvos em: %USERPROFILE%\LAD-TRANSPORTE\
echo.
echo  🚀 Iniciando programa...

REM Executar servidor desktop
node server-desktop.js

if errorlevel 1 (
    echo.
    echo  ❌ Erro ao iniciar. Instalando dependências...
    npm install
    if not errorlevel 1 (
        echo  ✅ Dependências instaladas
        node server-desktop.js
    )
)

pause