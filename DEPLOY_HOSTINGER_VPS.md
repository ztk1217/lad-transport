# Deploy LAD TRANSPORTE - Hostinger VPS

## 🚀 Guia Completo para VPS Hostinger

### Pré-requisitos
- VPS Hostinger ativo (Ubuntu 22.04 LTS)
- Acesso SSH configurado
- Domínio apontado para o IP do VPS

### Sistema Operacional
O VPS Hostinger usa **Ubuntu 22.04 LTS** por padrão, que é ideal para nosso sistema Node.js + PostgreSQL.

## 1. PREPARAÇÃO DO SERVIDOR

### Conectar via SSH
```bash
ssh root@SEU_IP_VPS
# ou
ssh username@SEU_IP_VPS
```

### Atualizar sistema Ubuntu
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install curl wget git -y
```

### Instalar Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version  # Deve mostrar v20.x
npm --version
```

### Instalar PostgreSQL
```bash
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Configurar PostgreSQL
```bash
sudo -u postgres psql
```
```sql
CREATE DATABASE lad_transporte;
CREATE USER lad_user WITH PASSWORD 'SUA_SENHA_FORTE_AQUI';
GRANT ALL PRIVILEGES ON DATABASE lad_transporte TO lad_user;
\q
```

### Instalar PM2 (Gerenciador de processos)
```bash
sudo npm install -g pm2
```

### Instalar Nginx
```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

## 2. UPLOAD DOS ARQUIVOS

### Opção A: Upload via SCP
```bash
# Do seu computador local
scp -r dist/ package.json root@SEU_IP:/var/www/lad-transporte/
```

### Opção B: Upload via SFTP/FileZilla
- Host: IP do seu VPS
- Usuário: root (ou seu usuário)
- Porta: 22
- Destino: /var/www/lad-transporte/

## 3. CONFIGURAÇÃO DA APLICAÇÃO

### Criar diretório e configurar permissões
```bash
cd /var/www/
sudo mkdir lad-transporte
sudo chown -R $USER:$USER lad-transporte
cd lad-transporte
```

### Instalar dependências
```bash
npm install --production
```

### Criar arquivo de ambiente
```bash
nano .env
```
```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://lad_user:SUA_SENHA_FORTE_AQUI@localhost:5432/lad_transporte
SESSION_SECRET=gere-uma-chave-aleatoria-de-32-caracteres-ou-mais
```

### Testar aplicação
```bash
node index.js
# Se funcionar, pressione Ctrl+C
```

## 4. CONFIGURAR PM2

### Iniciar com PM2
```bash
pm2 start index.js --name "lad-transporte"
pm2 startup
pm2 save
```

### Verificar status
```bash
pm2 status
pm2 logs lad-transporte
```

## 5. CONFIGURAR NGINX

### Criar configuração do site
```bash
sudo nano /etc/nginx/sites-available/lad-transporte
```

```nginx
server {
    listen 80;
    server_name seudominio.com www.seudominio.com;
    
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
        
        # Timeout settings
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Static files
    location /assets/ {
        alias /var/www/lad-transporte/public/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Ativar site
```bash
sudo ln -s /etc/nginx/sites-available/lad-transporte /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 6. CONFIGURAR SSL (HTTPS)

### Instalar Certbot
```bash
sudo apt install snapd
sudo snap install core; sudo snap refresh core
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

### Obter certificado SSL
```bash
sudo certbot --nginx -d seudominio.com -d www.seudominio.com
```

## 7. CONFIGURAR FIREWALL

```bash
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

## 8. COMANDOS ÚTEIS

### Gerenciar aplicação
```bash
pm2 restart lad-transporte    # Reiniciar
pm2 stop lad-transporte       # Parar
pm2 logs lad-transporte       # Ver logs
```

### Verificar logs
```bash
pm2 logs --lines 100          # Últimas 100 linhas
tail -f /var/log/nginx/error.log  # Logs do Nginx
```

### Atualizar aplicação
```bash
cd /var/www/lad-transporte
# Substituir arquivos
pm2 restart lad-transporte
```

## ✅ CHECKLIST COMPLETO

- [ ] VPS Hostinger ativo e acessível via SSH
- [ ] Node.js 20+ instalado
- [ ] PostgreSQL instalado e configurado
- [ ] Arquivos uploaded para /var/www/lad-transporte/
- [ ] Dependências instaladas (npm install)
- [ ] Arquivo .env criado
- [ ] PM2 configurado e aplicação rodando
- [ ] Nginx configurado como proxy reverso
- [ ] SSL configurado (HTTPS)
- [ ] Firewall configurado
- [ ] Domínio apontando para IP do VPS

## 🎯 RESULTADO FINAL

Sua aplicação estará rodando em:
- **HTTP**: http://seudominio.com
- **HTTPS**: https://seudominio.com (após SSL)
- **IP direto**: http://IP_VPS:5000

Sistema completo com:
- Alta disponibilidade (PM2)
- Proxy reverso (Nginx)
- SSL automático
- Logs organizados
- Processo supervisionado