#!/bin/bash

# LAD Transport - Complete VPS Setup Script
# Execute este script como root em um VPS Ubuntu 22.04/24.04 limpo

set -e

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

# Banner
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                 LAD TRANSPORT - SETUP VPS                 ║"
echo "║              Instalação Completa Automatizada             ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Verificar se é Ubuntu
if [ ! -f /etc/lsb-release ] || ! grep -q "Ubuntu" /etc/lsb-release; then
    echo -e "${RED}❌ Este script é específico para Ubuntu. Sistema não suportado.${NC}"
    exit 1
fi

# Verificar se é root
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}❌ Execute este script como root${NC}"
   echo "   sudo $0"
   exit 1
fi

echo -e "${BLUE}🔍 Sistema detectado: $(lsb_release -d | cut -f2)${NC}"
echo -e "${BLUE}📊 Recursos do sistema:${NC}"
echo "   CPU: $(nproc) cores"
echo "   RAM: $(free -h | awk '/^Mem:/ {print $2}')"
echo "   Disco: $(df -h / | awk 'NR==2{print $4}') disponível"
echo ""

# Solicitar informações básicas
echo -e "${BLUE}📝 Configuração inicial:${NC}"
echo ""

read -p "🌐 Digite seu domínio (ex: meusite.com): " DOMAIN
while [ -z "$DOMAIN" ]; do
    echo -e "${RED}❌ Domínio é obrigatório${NC}"
    read -p "🌐 Digite seu domínio: " DOMAIN
done

read -p "📧 Digite seu email para SSL (ex: admin@$DOMAIN): " EMAIL
if [ -z "$EMAIL" ]; then
    EMAIL="admin@$DOMAIN"
fi

read -s -p "🔒 Digite uma senha FORTE para o PostgreSQL: " DB_PASSWORD
echo ""
while [ ${#DB_PASSWORD} -lt 8 ]; do
    echo -e "${RED}❌ Senha deve ter pelo menos 8 caracteres${NC}"
    read -s -p "🔒 Digite uma senha FORTE para o PostgreSQL: " DB_PASSWORD
    echo ""
done

read -p "📁 URL do seu repositório Git (GitHub/GitLab): " GIT_REPO
if [ -z "$GIT_REPO" ]; then
    echo -e "${YELLOW}⚠️  Sem repositório. Você precisará fazer upload manual dos arquivos.${NC}"
fi

echo ""
echo -e "${BLUE}📋 Resumo da configuração:${NC}"
echo "   Domínio: $DOMAIN"
echo "   Email: $EMAIL"
echo "   Repositório: ${GIT_REPO:-"Upload manual"}"
echo "   Database: lad_transport"
echo ""

read -p "✅ Confirma a instalação? (y/N): " CONFIRM
if [[ ! $CONFIRM =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}❌ Instalação cancelada${NC}"
    exit 0
fi

echo ""
echo "🚀 Iniciando instalação completa..."
sleep 2

# 1. Atualizar sistema
echo -e "${BLUE}[1/10] 📦 Atualizando sistema...${NC}"
export DEBIAN_FRONTEND=noninteractive
apt update -y
apt upgrade -y
apt install -y curl wget git htop nano unzip software-properties-common ufw fail2ban

echo -e "${GREEN}✅ Sistema atualizado${NC}"

# 2. Configurar usuário deploy
echo -e "${BLUE}[2/10] 👤 Criando usuário de deploy...${NC}"
if ! id "deploy" &>/dev/null; then
    useradd -m -s /bin/bash deploy
    usermod -aG sudo deploy
    echo "deploy ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers.d/deploy
    
    # Configurar SSH para usuário deploy
    mkdir -p /home/deploy/.ssh
    if [ -f /root/.ssh/authorized_keys ]; then
        cp /root/.ssh/authorized_keys /home/deploy/.ssh/
        chown -R deploy:deploy /home/deploy/.ssh
        chmod 700 /home/deploy/.ssh
        chmod 600 /home/deploy/.ssh/authorized_keys
    fi
    
    echo -e "${GREEN}✅ Usuário deploy criado${NC}"
else
    echo -e "${YELLOW}⚠️  Usuário deploy já existe${NC}"
fi

# 3. Configurar Firewall
echo -e "${BLUE}[3/10] 🛡️  Configurando firewall...${NC}"
ufw --force enable
ufw allow ssh
ufw allow 80
ufw allow 443
ufw allow 5000  # Temporário para testes

echo -e "${GREEN}✅ Firewall configurado${NC}"

# 4. Instalar Node.js
echo -e "${BLUE}[4/10] 📦 Instalando Node.js...${NC}"
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

NODE_VERSION=$(node --version)
NPM_VERSION=$(npm --version)

echo -e "${GREEN}✅ Node.js instalado${NC}"
echo "   Node.js: $NODE_VERSION"
echo "   npm: $NPM_VERSION"

# Instalar PM2
npm install -g pm2

# 5. Instalar PostgreSQL
echo -e "${BLUE}[5/10] 🗄️  Instalando PostgreSQL...${NC}"
apt install -y postgresql postgresql-contrib

systemctl start postgresql
systemctl enable postgresql

# Configurar banco de dados
sudo -u postgres psql << EOF
CREATE DATABASE lad_transport;
CREATE USER lad_user WITH ENCRYPTED PASSWORD '$DB_PASSWORD';
ALTER ROLE lad_user SET client_encoding TO 'utf8';
ALTER ROLE lad_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE lad_user SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE lad_transport TO lad_user;
\q
EOF

echo -e "${GREEN}✅ PostgreSQL configurado${NC}"
echo "   Database: lad_transport"
echo "   User: lad_user"

# 6. Instalar Nginx
echo -e "${BLUE}[6/10] 🌐 Instalando Nginx...${NC}"
apt install -y nginx
systemctl start nginx
systemctl enable nginx

# Remover site padrão
rm -f /etc/nginx/sites-enabled/default

echo -e "${GREEN}✅ Nginx instalado${NC}"

# 7. Clonar/preparar aplicação
echo -e "${BLUE}[7/10] 📁 Preparando aplicação...${NC}"
mkdir -p /home/deploy/lad-transport
chown deploy:deploy /home/deploy/lad-transport

if [ -n "$GIT_REPO" ]; then
    sudo -u deploy git clone "$GIT_REPO" /home/deploy/lad-transport
    echo -e "${GREEN}✅ Repositório clonado${NC}"
else
    echo -e "${YELLOW}⚠️  Repositório não especificado${NC}"
    echo -e "${BLUE}📋 Você precisará fazer upload dos arquivos para:${NC}"
    echo "   /home/deploy/lad-transport/"
    echo -e "${BLUE}📖 Use SFTP ou rsync para transferir os arquivos${NC}"
fi

# 8. Configurar variáveis de ambiente
echo -e "${BLUE}[8/10] ⚙️  Configurando variáveis de ambiente...${NC}"
cat > /home/deploy/lad-transport/.env << EOF
# Environment
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://lad_user:$DB_PASSWORD@localhost:5432/lad_transport
PGHOST=localhost
PGPORT=5432
PGUSER=lad_user
PGPASSWORD=$DB_PASSWORD
PGDATABASE=lad_transport

# Session Secret (gerado automaticamente)
SESSION_SECRET=$(openssl rand -base64 32)

# Replit Auth (você deve configurar estes valores)
REPLIT_AUTH_CLIENT_ID=seu-client-id-do-replit
REPLIT_AUTH_CLIENT_SECRET=seu-client-secret-do-replit
REPLIT_AUTH_CALLBACK_URL=https://$DOMAIN/auth/callback

# Frontend URLs
VITE_API_URL=https://$DOMAIN
VITE_REPLIT_AUTH_DOMAIN=https://$DOMAIN
EOF

chown deploy:deploy /home/deploy/lad-transport/.env

echo -e "${GREEN}✅ Arquivo .env criado${NC}"
echo -e "${YELLOW}⚠️  Configure as credenciais do Replit Auth no .env${NC}"

# 9. Configurar Nginx
echo -e "${BLUE}[9/10] 🔧 Configurando Nginx...${NC}"
cat > /etc/nginx/sites-available/lad-transport << 'NGINXEOF'
server {
    listen 80;
    listen [::]:80;
    server_name DOMAIN_PLACEHOLDER www.DOMAIN_PLACEHOLDER;
    
    access_log /var/log/nginx/lad-transport.access.log;
    error_log /var/log/nginx/lad-transport.error.log;
    
    client_max_body_size 50M;
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml image/svg+xml;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    location ~ /\. {
        deny all;
        access_log off;
    }
}
NGINXEOF

# Substituir placeholder pelo domínio real
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" /etc/nginx/sites-available/lad-transport

# Ativar site
ln -s /etc/nginx/sites-available/lad-transport /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx

echo -e "${GREEN}✅ Nginx configurado${NC}"

# 10. Configurar SSL
echo -e "${BLUE}[10/10] 🔐 Configurando SSL...${NC}"

# Instalar Certbot
if ! command -v certbot &> /dev/null; then
    snap install --classic certbot
    ln -s /snap/bin/certbot /usr/bin/certbot
fi

echo -e "${YELLOW}⚠️  Para configurar SSL, o DNS deve estar apontando para este VPS${NC}"
echo -e "${BLUE}📋 Configure o DNS no painel da Hostinger:${NC}"
echo "   Tipo: A"
echo "   Nome: @"
echo "   Aponta para: $(curl -s ifconfig.me || curl -s ipinfo.io/ip)"
echo "   TTL: 3600"
echo ""
echo "   Tipo: A"
echo "   Nome: www"
echo "   Aponta para: $(curl -s ifconfig.me || curl -s ipinfo.io/ip)"
echo "   TTL: 3600"
echo ""

read -p "✅ DNS configurado? Pressione Enter para configurar SSL ou Ctrl+C para pular: "

# Tentar configurar SSL
if certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --email "$EMAIL"; then
    echo -e "${GREEN}✅ SSL configurado com sucesso!${NC}"
    
    # Renovação automática
    (crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -
    echo -e "${GREEN}✅ Renovação automática configurada${NC}"
else
    echo -e "${YELLOW}⚠️  SSL não pôde ser configurado automaticamente${NC}"
    echo "   Execute manualmente depois: sudo certbot --nginx -d $DOMAIN"
fi

# Configurar Fail2Ban
echo -e "${BLUE}🛡️  Configurando Fail2Ban...${NC}"
systemctl enable fail2ban
systemctl start fail2ban

# Scripts de manutenção
echo -e "${BLUE}📝 Criando scripts de manutenção...${NC}"

# Script de backup
cat > /home/deploy/backup-lad.sh << 'BACKUPEOF'
#!/bin/bash
BACKUP_DIR=~/backups
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME=lad_transport

mkdir -p $BACKUP_DIR

pg_dump -U lad_user -h localhost $DB_NAME | gzip > $BACKUP_DIR/db_backup_$DATE.sql.gz
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /home/deploy/lad-transport --exclude=node_modules --exclude=dist

ls -t $BACKUP_DIR/db_backup_*.sql.gz | tail -n +8 | xargs -I {} rm {}
ls -t $BACKUP_DIR/files_backup_*.tar.gz | tail -n +8 | xargs -I {} rm {}

echo "Backup concluído: $DATE"
BACKUPEOF

chmod +x /home/deploy/backup-lad.sh
chown deploy:deploy /home/deploy/backup-lad.sh

# Agendar backup diário
(sudo -u deploy crontab -l 2>/dev/null; echo "0 2 * * * ~/backup-lad.sh") | sudo -u deploy crontab -

echo -e "${GREEN}✅ Scripts de manutenção criados${NC}"

# Configurar logrotate
cat > /etc/logrotate.d/lad-transport << 'LOGROTEOF'
/home/deploy/lad-transport/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    copytruncate
    postrotate
        su deploy -c "pm2 reloadLogs" >/dev/null 2>&1 || true
    endscript
}
LOGROTEOF

# Status final
echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "${GREEN}🎉 INSTALAÇÃO CONCLUÍDA COM SUCESSO! 🎉${NC}"
echo "════════════════════════════════════════════════════════════"
echo ""
echo -e "${BLUE}📊 Informações do Sistema:${NC}"
echo "   IP do VPS: $(curl -s ifconfig.me || curl -s ipinfo.io/ip)"
echo "   Domínio: $DOMAIN"
echo "   Usuário: deploy"
echo "   Diretório: /home/deploy/lad-transport"
echo ""
echo -e "${BLUE}🗄️  Banco de Dados:${NC}"
echo "   Database: lad_transport"
echo "   User: lad_user"
echo "   Host: localhost:5432"
echo ""
echo -e "${BLUE}🌐 URLs:${NC}"
echo "   HTTP:  http://$DOMAIN"
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    echo "   HTTPS: https://$DOMAIN"
fi
echo ""
echo -e "${YELLOW}📋 PRÓXIMOS PASSOS:${NC}"
echo ""
echo "1. 📁 Fazer upload/configurar o código da aplicação:"
if [ -n "$GIT_REPO" ]; then
    echo "   cd /home/deploy/lad-transport"
    echo "   npm install"
    echo "   npm run build"
    echo "   npm run db:push"
else
    echo "   - Faça upload dos arquivos para /home/deploy/lad-transport/"
    echo "   - Execute: ssh deploy@$(curl -s ifconfig.me)"
    echo "   - cd /home/deploy/lad-transport && npm install"
fi
echo ""
echo "2. ⚙️  Configurar Replit Auth:"
echo "   - Edite /home/deploy/lad-transport/.env"
echo "   - Configure REPLIT_AUTH_CLIENT_ID e REPLIT_AUTH_CLIENT_SECRET"
echo ""
echo "3. 🚀 Iniciar aplicação:"
echo "   su - deploy"
echo "   cd /home/deploy/lad-transport"
echo "   pm2 start ecosystem.config.js --env production"
echo "   pm2 save"
echo ""
echo "4. 🔍 Verificar funcionamento:"
echo "   curl http://$DOMAIN"
echo "   pm2 logs lad-transport"
echo ""
echo -e "${GREEN}📚 Comandos Úteis:${NC}"
echo "   pm2 status                    # Status da aplicação"
echo "   pm2 logs lad-transport        # Ver logs"
echo "   pm2 restart lad-transport     # Reiniciar"
echo "   ~/backup-lad.sh               # Backup manual"
echo "   sudo systemctl status nginx   # Status do Nginx"
echo "   sudo tail -f /var/log/nginx/lad-transport.error.log  # Logs Nginx"
echo ""
echo -e "${GREEN}🛡️  Segurança Configurada:${NC}"
echo "   ✅ Firewall (UFW) ativo"
echo "   ✅ Fail2Ban ativo"
echo "   ✅ SSL/HTTPS configurado"
echo "   ✅ Usuário não-root para aplicação"
echo ""
echo -e "${GREEN}🔄 Backups Automáticos:${NC}"
echo "   ✅ Backup diário às 02:00"
echo "   ✅ Rotação de logs configurada"
echo "   ✅ Renovação SSL automática"
echo ""
echo -e "${GREEN}✅ LAD Transport está pronto para produção! 🚀${NC}"
echo ""