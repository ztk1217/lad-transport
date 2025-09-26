#!/bin/bash

# LAD Transport - Nginx + SSL Setup Script
# Execute como root ou com sudo

set -e

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo "🔧 Configurando Nginx + SSL para LAD Transport..."

# Verificar se é root ou sudo
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}❌ Execute este script como root ou com sudo${NC}"
   exit 1
fi

# Solicitar domínio se não foi fornecido
if [ -z "$1" ]; then
    echo -e "${BLUE}📝 Digite seu domínio (ex: meusite.com):${NC}"
    read -r DOMAIN
else
    DOMAIN=$1
fi

if [ -z "$DOMAIN" ]; then
    echo -e "${RED}❌ Domínio é obrigatório${NC}"
    exit 1
fi

echo -e "${BLUE}🌐 Configurando para o domínio: $DOMAIN${NC}"

# Verificar se Nginx está instalado
if ! command -v nginx &> /dev/null; then
    echo -e "${BLUE}📦 Instalando Nginx...${NC}"
    apt update
    apt install -y nginx
fi

# Parar Nginx temporariamente
systemctl stop nginx

# Remover site padrão se existir
if [ -f /etc/nginx/sites-enabled/default ]; then
    echo -e "${BLUE}🗑️  Removendo site padrão do Nginx...${NC}"
    rm -f /etc/nginx/sites-enabled/default
fi

# Criar configuração do site
echo -e "${BLUE}📝 Criando configuração do Nginx...${NC}"
cat > /etc/nginx/sites-available/lad-transport << EOF
# LAD Transport - Nginx Configuration
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;
    
    # Logs
    access_log /var/log/nginx/lad-transport.access.log;
    error_log /var/log/nginx/lad-transport.error.log;
    
    # Tamanho máximo para uploads
    client_max_body_size 50M;
    
    # Timeout configurations
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
    
    # Headers de segurança
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    
    # Compressão
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/json
        application/xml
        image/svg+xml;
    
    # Servir arquivos estáticos
    location /assets/ {
        alias /home/deploy/lad-transport/dist/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files \$uri @proxy;
    }
    
    # Favicon e robots
    location = /favicon.ico {
        alias /home/deploy/lad-transport/dist/favicon.ico;
        expires 1y;
        log_not_found off;
    }
    
    location = /robots.txt {
        alias /home/deploy/lad-transport/dist/robots.txt;
        expires 1d;
        log_not_found off;
    }
    
    # API routes
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # Auth routes
    location /auth/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # Uploads
    location /uploads/ {
        proxy_pass http://localhost:5000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
    }
    
    # Todas as outras rotas (SPA)
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # Bloquear arquivos sensíveis
    location ~ /\. {
        deny all;
        access_log off;
    }
    
    location ~ \.(env|log|sql|md)$ {
        deny all;
        access_log off;
    }
}
EOF

# Ativar site
echo -e "${BLUE}🔗 Ativando site...${NC}"
ln -sf /etc/nginx/sites-available/lad-transport /etc/nginx/sites-enabled/

# Testar configuração
echo -e "${BLUE}🧪 Testando configuração do Nginx...${NC}"
if nginx -t; then
    echo -e "${GREEN}✅ Configuração do Nginx OK${NC}"
else
    echo -e "${RED}❌ Erro na configuração do Nginx${NC}"
    exit 1
fi

# Iniciar Nginx
echo -e "${BLUE}🚀 Iniciando Nginx...${NC}"
systemctl start nginx
systemctl enable nginx

# Verificar se a aplicação está rodando
echo -e "${BLUE}🔍 Verificando se a aplicação está rodando...${NC}"
if curl -f http://localhost:5000 >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Aplicação LAD Transport está rodando${NC}"
else
    echo -e "${YELLOW}⚠️  Aplicação não está rodando. Inicie com PM2 primeiro${NC}"
    echo "   cd /home/deploy/lad-transport && pm2 start ecosystem.config.js --env production"
fi

# Instalar Certbot se não estiver instalado
if ! command -v certbot &> /dev/null; then
    echo -e "${BLUE}📦 Instalando Certbot...${NC}"
    snap install --classic certbot
    ln -sf /snap/bin/certbot /usr/bin/certbot
fi

# Solicitar certificado SSL
echo -e "${BLUE}🔐 Configurando SSL com Let's Encrypt...${NC}"
echo -e "${YELLOW}⚠️  Certifique-se de que o DNS já está apontando para este VPS!${NC}"
echo -e "${BLUE}Pressione Enter para continuar ou Ctrl+C para cancelar${NC}"
read -r

if certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --email "admin@$DOMAIN"; then
    echo -e "${GREEN}✅ SSL configurado com sucesso!${NC}"
    
    # Configurar renovação automática
    echo -e "${BLUE}⚙️  Configurando renovação automática...${NC}"
    (crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -
    
    echo -e "${GREEN}✅ Renovação automática configurada${NC}"
else
    echo -e "${RED}❌ Falha ao configurar SSL${NC}"
    echo -e "${YELLOW}Verifique se:${NC}"
    echo "   1. O domínio está apontando para este IP"
    echo "   2. As portas 80 e 443 estão abertas"
    echo "   3. Não há outros serviços usando essas portas"
fi

# Configurar redirect HTTP -> HTTPS se SSL foi configurado
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    echo -e "${BLUE}🔄 Configurando redirect HTTP -> HTTPS...${NC}"
    # O Certbot já deve ter configurado isso automaticamente
    systemctl reload nginx
    echo -e "${GREEN}✅ Redirect HTTPS configurado${NC}"
fi

# Testar configuração final
echo -e "${BLUE}🧪 Testando configuração final...${NC}"
if curl -I -s "http://$DOMAIN" | head -n 1 | grep -q "200\|301\|302"; then
    echo -e "${GREEN}✅ HTTP funcionando${NC}"
else
    echo -e "${RED}❌ HTTP não está funcionando${NC}"
fi

if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    if curl -I -s "https://$DOMAIN" | head -n 1 | grep -q "200"; then
        echo -e "${GREEN}✅ HTTPS funcionando${NC}"
    else
        echo -e "${RED}❌ HTTPS não está funcionando${NC}"
    fi
fi

# Status final
echo ""
echo "=================================================="
echo -e "${GREEN}🎉 Configuração do Nginx + SSL concluída!${NC}"
echo "=================================================="
echo ""
echo -e "${GREEN}✅ Seu site LAD Transport está disponível em:${NC}"
echo -e "${BLUE}   HTTP:${NC}  http://$DOMAIN"
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    echo -e "${BLUE}   HTTPS:${NC} https://$DOMAIN"
fi
echo ""
echo "Comandos úteis:"
echo "  sudo nginx -t              # Testar configuração"
echo "  sudo systemctl reload nginx # Recarregar configuração"
echo "  sudo certbot renew         # Renovar certificados"
echo "  sudo tail -f /var/log/nginx/lad-transport.access.log # Ver logs"
echo ""

# Informações sobre firewall
echo -e "${YELLOW}⚠️  Não esqueça de configurar o firewall:${NC}"
echo "  sudo ufw allow 'Nginx Full'"
echo "  sudo ufw enable"