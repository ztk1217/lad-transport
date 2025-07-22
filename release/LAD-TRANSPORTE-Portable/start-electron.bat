@echo off
title LAD TRANSPORTE - Desktop Nativo
color 0F
cls
echo.
echo  ====================================
echo    LAD TRANSPORTE - PROGRAMA DESKTOP
echo  ====================================
echo.
echo  Verificando sistema...
echo.

REM Verificar Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo  ❌ ERRO: Node.js nao instalado
    echo.
    echo  📥 Instale Node.js primeiro:
    echo     https://nodejs.org/
    echo     Versao recomendada: LTS
    echo.
    pause
    exit /b 1
)

REM Verificar se tem todas as dependências
if not exist "node_modules\" (
    echo  📦 Instalando dependencias necessarias...
    echo  ⏳ Isso pode demorar alguns minutos na primeira vez...
    npm install
    if errorlevel 1 (
        echo  ❌ Erro ao instalar dependencias
        echo  💡 Tente executar como administrador
        pause
        exit /b 1
    )
)

REM Definir variáveis de ambiente
set ELECTRON=1
set NODE_ENV=production

echo  🚀 Iniciando LAD TRANSPORTE Desktop...
echo  💾 Carregando banco SQLite local...
echo  🖥️  Abrindo programa nativo...
echo.

REM Iniciar aplicação Electron
electron main.js

if errorlevel 1 (
    echo.
    echo  ⚠️  Problema com Electron, tentando instalar...
    npm install electron --save-dev
    if not errorlevel 1 (
        echo  ✅ Electron instalado, reiniciando...
        electron main.js
    ) else (
        echo  ❌ Nao foi possivel instalar Electron
        echo  🌐 Abrindo no navegador como alternativa...
        start http://localhost:5000
        node index.js
    )
)

echo.
echo  ✅ Programa encerrado normalmente
pause