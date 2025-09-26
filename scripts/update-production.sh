#!/bin/bash

# LAD Transport - Production Update Script
# Execute este script para atualizar a aplicação em produção

set -e

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo "🔄 Atualizando LAD Transport em produção..."

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Execute este script na raiz do projeto${NC}"
    exit 1
fi

# Fazer backup antes da atualização
echo -e "${BLUE}📦 Criando backup...${NC}"
if [ -f ~/backup-lad.sh ]; then
    ~/backup-lad.sh
    echo -e "${GREEN}✅ Backup criado${NC}"
else
    echo -e "${YELLOW}⚠️  Script de backup não encontrado${NC}"
fi

# Parar a aplicação temporariamente
echo -e "${BLUE}⏸️  Parando aplicação...${NC}"
pm2 stop lad-transport || echo -e "${YELLOW}⚠️  Aplicação já estava parada${NC}"

# Fazer pull das mudanças
echo -e "${BLUE}📥 Baixando atualizações...${NC}"
git pull origin main

# Instalar/atualizar dependências
echo -e "${BLUE}📦 Atualizando dependências...${NC}"
npm ci

# Rebuildar aplicação
echo -e "${BLUE}🔨 Rebuilding aplicação...${NC}"
npm run build

# Executar migrações se necessário
echo -e "${BLUE}🗄️  Verificando migrações...${NC}"
npm run db:push

# Reiniciar aplicação
echo -e "${BLUE}🚀 Reiniciando aplicação...${NC}"
pm2 restart lad-transport

# Aguardar alguns segundos
echo -e "${BLUE}⏳ Aguardando inicialização...${NC}"
sleep 5

# Verificar se está funcionando
if curl -f http://localhost:5000 >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Aplicação atualizada com sucesso!${NC}"
    echo -e "${GREEN}📊 Status da aplicação:${NC}"
    pm2 status
else
    echo -e "${RED}❌ Erro na atualização${NC}"
    echo -e "${YELLOW}📋 Logs da aplicação:${NC}"
    pm2 logs lad-transport --lines 20
    exit 1
fi

echo ""
echo -e "${GREEN}🎉 Atualização concluída!${NC}"
echo -e "${BLUE}Próximos comandos úteis:${NC}"
echo "  pm2 logs lad-transport    # Ver logs"
echo "  pm2 monit                 # Monitor em tempo real"
echo "  ./scripts/check-production.sh  # Verificar saúde do sistema"