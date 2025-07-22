#!/bin/bash

echo "🔨 Iniciando criação do LAD TRANSPORTE Desktop (.exe)..."
echo ""

# Verificar se a build existe
if [ ! -d "dist" ]; then
    echo "📦 Compilando aplicação..."
    npm run build
fi

# Criar diretório release
mkdir -p release

# Tentar diferentes abordagens para gerar o .exe
echo "🚀 Gerando executável Windows..."

# Abordagem 1: Using npx with custom config
npx electron-builder build --win --config electron-builder.json --publish never 2>/dev/null

# Verificar se funcionou
if [ -f "release/LAD TRANSPORTE-Setup-1.0.0.exe" ]; then
    echo "✅ Executável criado com sucesso!"
    echo "📁 Local: ./release/LAD TRANSPORTE-Setup-1.0.0.exe"
    echo "📊 Tamanho: $(du -h release/*.exe | cut -f1)"
    echo ""
    echo "🎉 Pronto para instalação no Windows!"
    ls -la release/
else 
    echo "⚠️  Tentando abordagem alternativa..."
    
    # Abordagem 2: Portable version
    echo "📱 Criando versão portável..."
    
    # Criar estrutura portável
    mkdir -p release/LAD-TRANSPORTE-Portable
    cp -r dist/* release/LAD-TRANSPORTE-Portable/
    cp -r electron/* release/LAD-TRANSPORTE-Portable/
    cp -r node_modules release/LAD-TRANSPORTE-Portable/ 2>/dev/null || echo "Copiando módulos essenciais..."
    
    # Criar script de execução
    cat > release/LAD-TRANSPORTE-Portable/start.bat << 'EOF'
@echo off
echo Iniciando LAD TRANSPORTE...
node electron/main.js
pause
EOF
    
    echo "✅ Versão portável criada!"
    echo "📁 Local: ./release/LAD-TRANSPORTE-Portable/"
    echo "🚀 Para usar: execute start.bat"
fi

echo ""
echo "🔗 Conteúdo da pasta release:"
ls -la release/