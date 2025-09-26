# 🚀 Guia Completo de Deploy - LAD Transport na Hostinger VPS

## 📋 Pré-requisitos

### Na Hostinger:
- ✅ VPS contratado (KVM 1 recomendado: 1 vCPU, 4GB RAM, 50GB)
- ✅ Ubuntu 22.04 ou 24.04 instalado
- ✅ IP do VPS e credenciais de acesso root
- ✅ Domínio registrado (opcional mas recomendado)

### Localmente:
- Git instalado
- Código do LAD Transport no GitHub/GitLab
- Credenciais do Replit Auth configuradas

---

## 🔧 **ETAPA 1: Configuração Inicial do VPS**

### 1.1 Conectar ao VPS via SSH
```bash
ssh root@SEU_IP_VPS
```
> **Substitua:** `SEU_IP_VPS` pelo IP do seu VPS Hostinger

### 1.2 Atualizar Sistema
```bash
# Atualizar pacotes
apt update && apt upgrade -y

# Instalar utilitários básicos
apt install -y curl wget git htop nano unzip software-properties-common
```

### 1.3 Criar Usuário Deploy (Segurança)
```bash
# Criar usuário para deploy (não usar root em produção)
adduser deploy
usermod -aG sudo deploy

# Configurar SSH para o usuário deploy
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
```

### 1.4 Configurar Firewall
```bash
# Instalar e configurar UFW
ufw enable
ufw allow ssh
ufw allow 80
ufw allow 443
ufw status
```

---

## 📦 **ETAPA 2: Instalação de Dependências**

### 2.1 Node.js (Versão LTS 20.x)
```bash
# Adicionar repositório oficial Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Instalar Node.js
apt install -y nodejs

# Verificar versão
node --version
npm --version
```

### 2.2 PM2 (Gerenciador de Processos)
```bash
# Instalar PM2 globalmente
npm install -g pm2

# Configurar PM2 para iniciar com o sistema
pm2 startup systemd -u deploy --hp /home/deploy
```

### 2.3 Nginx (Servidor Web/Proxy Reverso)
```bash
# Instalar Nginx
apt install -y nginx

# Iniciar e ativar
systemctl start nginx
systemctl enable nginx
```

### 2.4 PostgreSQL
```bash
# Instalar PostgreSQL
apt install -y postgresql postgresql-contrib

# Iniciar e ativar
systemctl start postgresql
systemctl enable postgresql

# Verificar status
systemctl status postgresql
```

---

## 🗄️ **ETAPA 3: Configuração do Banco de Dados**

### 3.1 Configurar PostgreSQL
```bash
# Entrar como usuário postgres
sudo -u postgres psql

# Dentro do PostgreSQL, executar:
CREATE DATABASE lad_transport;
CREATE USER lad_user WITH ENCRYPTED PASSWORD 'SUA_SENHA_FORTE';
ALTER ROLE lad_user SET client_encoding TO 'utf8';
ALTER ROLE lad_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE lad_user SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE lad_transport TO lad_user;
\q
```

### 3.2 Configurar Acesso Local
```bash
# Editar configuração do PostgreSQL
nano /etc/postgresql/14/main/pg_hba.conf

# Adicionar esta linha após as configurações existentes:
local   all             lad_user                                md5

# Reiniciar PostgreSQL
systemctl restart postgresql
```

### 3.3 Testar Conexão
```bash
# Testar conexão com o novo usuário
psql -U lad_user -d lad_transport -h localhost
# Digite a senha quando solicitado
\q
```

---

## 🚀 **ETAPA 4: Deploy da Aplicação**

### 4.1 Preparar Diretório do Projeto
```bash
# Mudar para usuário deploy
su - deploy

# Criar diretório para a aplicação
mkdir -p /home/deploy/lad-transport
cd /home/deploy/lad-transport
```

### 4.2 Clonar Repositório
```bash
# Clonar seu repositório (substitua pela sua URL)
git clone https://github.com/SEU_USUARIO/lad-transport.git .

# OU upload manual dos arquivos via SFTP se preferir
```

### 4.3 Configurar Variáveis de Ambiente
```bash
# Criar arquivo .env
nano .env

# Adicionar as seguintes variáveis:
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://lad_user:SUA_SENHA_FORTE@localhost:5432/lad_transport
PGHOST=localhost
PGPORT=5432
PGUSER=lad_user
PGPASSWORD=SUA_SENHA_FORTE
PGDATABASE=lad_transport

# Session Secret (gere uma chave forte)
SESSION_SECRET=sua-chave-session-super-secreta-aqui

# Replit Auth (suas credenciais)
REPLIT_AUTH_CLIENT_ID=seu-client-id-replit
REPLIT_AUTH_CLIENT_SECRET=seu-client-secret-replit
REPLIT_AUTH_CALLBACK_URL=https://SEU_DOMINIO.com/auth/callback

# Frontend URLs
VITE_API_URL=https://SEU_DOMINIO.com
VITE_REPLIT_AUTH_DOMAIN=https://SEU_DOMINIO.com
```

### 4.4 Instalar Dependências e Build
```bash
# Instalar dependências
npm install

# Executar migrações do banco
npm run db:push

# Criar build de produção
npm run build
```

---

## ⚙️ **ETAPA 5: Configuração do Nginx**

### 5.1 Criar Configuração do Site
```bash
# Criar arquivo de configuração (como root)
sudo nano /etc/nginx/sites-available/lad-transport

# Adicionar esta configuração:
server {
    listen 80;
    server_name SEU_DOMINIO.com www.SEU_DOMINIO.com;

    # Logs
    access_log /var/log/nginx/lad-transport.access.log;
    error_log /var/log/nginx/lad-transport.error.log;

    # Proxy para aplicação Node.js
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
        proxy_read_timeout 300;
        proxy_connect_timeout 300;
        proxy_send_timeout 300;
    }

    # Servir arquivos estáticos diretamente
    location /assets/ {
        root /home/deploy/lad-transport/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Compressão
    gzip on;
    gzip_vary on;
    gzip_min_length 10240;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types text/plain text/css text/xml text/javascript 
               application/javascript application/xml+rss application/json;
}
```

### 5.2 Ativar Site
```bash
# Criar link simbólico
sudo ln -s /etc/nginx/sites-available/lad-transport /etc/nginx/sites-enabled/

# Remover site padrão
sudo rm /etc/nginx/sites-enabled/default

# Testar configuração
sudo nginx -t

# Reiniciar Nginx
sudo systemctl reload nginx
```

---

## 🔒 **ETAPA 6: Certificado SSL (Let's Encrypt)**

### 6.1 Instalar Certbot
```bash
# Instalar Certbot
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

### 6.2 Obter Certificado SSL
```bash
# Obter certificado (substitua seu domínio)
sudo certbot --nginx -d SEU_DOMINIO.com -d www.SEU_DOMINIO.com

# Configurar renovação automática
sudo certbot renew --dry-run
```

---

## 🔧 **ETAPA 7: Configuração do PM2**

### 7.1 Criar Arquivo de Configuração PM2
```bash
# Navegar para o diretório do projeto
cd /home/deploy/lad-transport

# Criar ecosystem file
nano ecosystem.config.js

# Adicionar configuração:
module.exports = {
  apps: [{
    name: 'lad-transport',
    script: './dist/server.js',
    instances: 1,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    log_date_format: 'YYYY-MM-DD HH:mm Z',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

### 7.2 Criar Diretório de Logs e Iniciar Aplicação
```bash
# Criar diretório de logs
mkdir -p logs

# Iniciar aplicação
pm2 start ecosystem.config.js --env production

# Salvar configuração PM2
pm2 save

# Verificar status
pm2 list
pm2 logs lad-transport
```

---

## 🌐 **ETAPA 8: Configuração do Domínio na Hostinger**

### 8.1 Configurar DNS na Hostinger
1. **Acesse o Painel Hostinger**
   - Login → **Domains** → Selecione seu domínio

2. **Configurar DNS Records**
   - **DNS / Nameservers** → **DNS records**
   - Adicionar/editar registros:

```
Tipo: A
Nome: @ (para dominio.com)
Aponta para: SEU_IP_VPS
TTL: 3600

Tipo: A  
Nome: www
Aponta para: SEU_IP_VPS
TTL: 3600
```

### 8.2 Verificar Propagação DNS
```bash
# Verificar DNS (executar localmente)
nslookup SEU_DOMINIO.com
ping SEU_DOMINIO.com
```

---

## 🛡️ **ETAPA 9: Segurança e Otimizações**

### 9.1 Configurar Fail2Ban
```bash
# Instalar Fail2Ban
sudo apt install -y fail2ban

# Configurar
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local

# Ativar proteção SSH (uncommentar/modificar):
[sshd]
enabled = true
port = ssh
logpath = %(sshd_log)s
maxretry = 5
bantime = 3600

# Iniciar serviço
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 9.2 Configurar Backup Automático
```bash
# Criar script de backup
nano ~/backup-lad.sh

# Adicionar conteúdo:
#!/bin/bash
BACKUP_DIR=~/backups
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME=lad_transport

# Criar diretório de backup
mkdir -p $BACKUP_DIR

# Backup do banco
pg_dump -U lad_user -h localhost $DB_NAME | gzip > $BACKUP_DIR/db_backup_$DATE.sql.gz

# Backup dos arquivos
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /home/deploy/lad-transport --exclude=node_modules

# Manter apenas os últimos 7 backups
ls -t $BACKUP_DIR/db_backup_*.sql.gz | tail -n +8 | xargs -I {} rm {}
ls -t $BACKUP_DIR/files_backup_*.tar.gz | tail -n +8 | xargs -I {} rm {}

echo "Backup concluído: $DATE"

# Tornar executável
chmod +x ~/backup-lad.sh

# Agendar backup diário (2:00 AM)
crontab -e
# Adicionar: 0 2 * * * ~/backup-lad.sh
```

---

## ✅ **ETAPA 10: Verificação Final**

### 10.1 Testes de Funcionamento
```bash
# Verificar serviços
sudo systemctl status nginx
sudo systemctl status postgresql
pm2 status

# Verificar logs
pm2 logs lad-transport --lines 50
sudo tail -f /var/log/nginx/lad-transport.access.log

# Testar HTTPS
curl -I https://SEU_DOMINIO.com
```

### 10.2 Checklist Final
- [ ] ✅ Aplicação rodando na porta 5000
- [ ] ✅ PM2 configurado e rodando
- [ ] ✅ Nginx proxy reverso funcionando
- [ ] ✅ SSL/HTTPS ativo e funcionando
- [ ] ✅ Banco PostgreSQL conectado
- [ ] ✅ DNS apontando corretamente
- [ ] ✅ Firewall configurado
- [ ] ✅ Backups automáticos configurados

---

## 🔄 **Comandos de Manutenção**

### Atualizar Aplicação
```bash
cd /home/deploy/lad-transport
git pull origin main
npm install
npm run build
pm2 reload lad-transport
```

### Monitoramento
```bash
# Status dos serviços
sudo systemctl status nginx postgresql
pm2 status

# Logs em tempo real
pm2 logs lad-transport --lines 100
sudo tail -f /var/log/nginx/lad-transport.error.log

# Recursos do sistema
htop
df -h
free -h
```

### Backup Manual
```bash
# Executar backup
~/backup-lad.sh

# Restaurar backup
gunzip -c ~/backups/db_backup_YYYYMMDD_HHMMSS.sql.gz | psql -U lad_user -h localhost lad_transport
```

---

## 🆘 **Resolução de Problemas Comuns**

### Aplicação não inicia
```bash
# Verificar logs do PM2
pm2 logs lad-transport

# Verificar variáveis de ambiente
cat .env

# Testar conexão com banco
psql -U lad_user -d lad_transport -h localhost
```

### Nginx/SSL não funciona
```bash
# Testar configuração Nginx
sudo nginx -t

# Renovar certificado SSL
sudo certbot renew

# Verificar logs Nginx
sudo tail -f /var/log/nginx/error.log
```

### DNS não propagou
- Aguardar 24-48h para propagação completa
- Verificar configurações no painel Hostinger
- Usar ferramentas online: whatsmydns.net

---

## 🎉 **Conclusão**

Após seguir todos os passos, seu sistema LAD Transport estará rodando em produção na Hostinger VPS com:

- ✅ **Alta Performance**: Node.js + PM2 + Nginx
- ✅ **Segurança**: SSL, Firewall, Fail2Ban
- ✅ **Confiabilidade**: Backups automáticos, logs
- ✅ **Escalabilidade**: Configuração profissional

**Seu site estará disponível em:** `https://SEU_DOMINIO.com`

---

*📧 Em caso de dúvidas, consulte os logs ou entre em contato com o suporte técnico.*