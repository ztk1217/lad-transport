import builder from 'electron-builder';
import path from 'path';

async function buildDesktop() {
  try {
    console.log('🔨 Iniciando build do LAD TRANSPORTE Desktop...\n');
    
    // Configuração do electron-builder
    const config = {
      appId: 'com.ladtransporte.desktop',
      productName: 'LAD TRANSPORTE',
      copyright: '© 2025 LAD TRANSPORTE',
      description: 'Sistema de Gestão de Transportes Desktop',
      
      directories: {
        output: 'release'
      },
      
      files: [
        'dist/**/*',
        'electron/**/*',
        'node_modules/**/*',
        '!node_modules/**/*.md',
        '!node_modules/**/README*',
        '!node_modules/**/CHANGELOG*',
        '!node_modules/**/LICENSE*',
        '!**/.*'
      ],
      
      win: {
        target: 'nsis',
        icon: 'electron/assets/icon.ico',
        artifactName: '${productName}-Setup-${version}.${ext}',
        requestedExecutionLevel: 'asInvoker'
      },
      
      nsis: {
        oneClick: false,
        allowElevation: true,
        allowToChangeInstallationDirectory: true,
        createDesktopShortcut: true,
        createStartMenuShortcut: true,
        shortcutName: 'LAD TRANSPORTE',
        installerIcon: 'electron/assets/icon.ico',
        uninstallerIcon: 'electron/assets/icon.ico'
      },
      
      publish: null
    };

    // Build para Windows
    console.log('📦 Gerando executável Windows (.exe)...');
    const result = await builder.build({
      targets: builder.Platform.WINDOWS.createTarget(),
      config: config,
      projectDir: process.cwd()
    });

    console.log('✅ Build concluído com sucesso!');
    console.log('📁 Arquivos gerados em: ./release/');
    console.log('🚀 Instalador: LAD TRANSPORTE-Setup-1.0.0.exe');
    
    return result;
    
  } catch (error) {
    console.error('❌ Erro durante o build:', error.message);
    throw error;
  }
}

// Executar build
buildDesktop()
  .then(() => {
    console.log('\n🎉 LAD TRANSPORTE Desktop pronto para instalação!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Falha no build:', error);
    process.exit(1);
  });