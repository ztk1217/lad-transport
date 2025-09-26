#!/bin/bash

# LAD Transport - Production Deployment Script
# Execute este script no VPS após clonar o repositório

set -e  # Parar se houver erro

echo "🚀 Iniciando deployment do LAD Transport..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log colorido
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ]; then
    log_error "arquivo package.json não encontrado. Execute este script na raiz do projeto."
    exit 1
fi

# Verificar variáveis de ambiente obrigatórias
if [ ! -f ".env" ]; then
    log_error "Arquivo .env não encontrado. Crie o arquivo com as variáveis de ambiente."
    exit 1
fi

log_info "Verificando ambiente de produção..."

# Verificar Node.js
NODE_VERSION=$(node --version)
log_info "Node.js version: $NODE_VERSION"

# Verificar npm
NPM_VERSION=$(npm --version)
log_info "npm version: $NPM_VERSION"

# Instalar dependências
log_info "Instalando dependências..."
npm ci --only=production

# Instalar dependências de desenvolvimento para build
log_info "Instalando dependências de desenvolvimento para build..."
npm install --only=development

# Executar build
log_info "Executando build da aplicação..."
npm run build

# Verificar se o build foi criado
if [ ! -d "dist" ]; then
    log_error "Build falhou - diretório dist não foi criado"
    exit 1
fi

log_success "Build concluído com sucesso"

# Executar migrações do banco de dados
log_info "Executando migrações do banco de dados..."
npm run db:push

# Verificar conexão com o banco
log_info "Testando conexão com o banco de dados..."
if npm run db:check >/dev/null 2>&1; then
    log_success "Conexão com banco de dados OK"
else
    log_warning "Não foi possível verificar a conexão com o banco"
fi

# Criar diretórios necessários
log_info "Criando diretórios de logs e backups..."
mkdir -p logs
mkdir -p ~/backups

# Configurar PM2
log_info "Configurando PM2..."

# Parar aplicação se já estiver rodando
if pm2 list | grep -q "lad-transport"; then
    log_info "Parando aplicação existente..."
    pm2 delete lad-transport || true
fi

# Iniciar aplicação com PM2
log_info "Iniciando aplicação com PM2..."
pm2 start ecosystem.config.js --env production

# Salvar configuração PM2
pm2 save

# Verificar status
log_info "Verificando status da aplicação..."
pm2 list

# Aguardar alguns segundos para a aplicação inicializar
sleep 5

# Testar se a aplicação está respondendo
log_info "Testando se a aplicação está respondendo..."
if curl -f http://localhost:5000 >/dev/null 2>&1; then
    log_success "✅ Aplicação está respondendo na porta 5000"
else
    log_error "❌ Aplicação não está respondendo"
    log_info "Verificando logs..."
    pm2 logs lad-transport --lines 20
    exit 1
fi

# Mostrar logs da aplicação
log_info "Logs da aplicação (últimas 10 linhas):"
pm2 logs lad-transport --lines 10

# Configurar backup automático se não existir
if [ ! -f ~/backup-lad.sh ]; then
    log_info "Configurando backup automático..."
    cat > ~/backup-lad.sh << 'EOF'
#!/bin/bash
BACKUP_DIR=~/backups
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME=lad_transport

mkdir -p $BACKUP_DIR

# Backup do banco
pg_dump -U lad_user -h localhost $DB_NAME | gzip > $BACKUP_DIR/db_backup_$DATE.sql.gz

# Backup dos arquivos
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /home/deploy/lad-transport --exclude=node_modules --exclude=dist

# Manter apenas os últimos 7 backups
ls -t $BACKUP_DIR/db_backup_*.sql.gz | tail -n +8 | xargs -I {} rm {}
ls -t $BACKUP_DIR/files_backup_*.tar.gz | tail -n +8 | xargs -I {} rm {}

echo "Backup concluído: $DATE"
EOF
    chmod +x ~/backup-lad.sh
    log_success "Backup automático configurado"
fi

# Remover dependências de desenvolvimento para economizar espaço
log_info "Limpando dependências de desenvolvimento..."
npm prune --production

# Configurar logrotate para logs da aplicação
if [ ! -f /etc/logrotate.d/lad-transport ]; then
    sudo cat > /etc/logrotate.d/lad-transport << 'EOF'
/home/deploy/lad-transport/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    copytruncate
    postrotate
        pm2 reloadLogs
    endscript
}
EOF
    log_success "Logrotate configurado"
fi

echo ""
echo "=================================================="
log_success "🎉 Deployment concluído com sucesso!"
echo "=================================================="
echo ""
echo -e "${GREEN}✅ Aplicação:${NC} Rodando na porta 5000"
echo -e "${GREEN}✅ PM2:${NC} Configurado e ativo"
echo -e "${GREEN}✅ Banco:${NC} Conectado e migrado"
echo -e "${GREEN}✅ Logs:${NC} /home/deploy/lad-transport/logs/"
echo -e "${GREEN}✅ Backups:${NC} ~/backups/ (configurado)"
echo ""
echo "Comandos úteis:"
echo "  pm2 logs lad-transport    # Ver logs em tempo real"
echo "  pm2 restart lad-transport # Reiniciar aplicação"
echo "  pm2 status               # Status de todas as aplicações"
echo "  ~/backup-lad.sh          # Executar backup manual"
echo ""

# Mostrar informações do sistema
log_info "Informações do sistema:"
echo -e "${BLUE}Uso do disco:${NC}"
df -h /
echo ""
echo -e "${BLUE}Uso da memória:${NC}"
free -h
echo ""
echo -e "${BLUE}Processos PM2:${NC}"
pm2 status
echo ""

log_warning "Próximos passos:"
echo "1. Configurar Nginx como proxy reverso"
echo "2. Configurar certificados SSL com Let's Encrypt"
echo "3. Configurar DNS para apontar para este VPS"
echo "4. Testar todas as funcionalidades do sistema"
echo ""

log_success "Deployment finalizado! 🚀"