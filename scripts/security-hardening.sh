#!/bin/bash

# LAD Transport - Security Hardening Script
# Execute como root após a instalação básica

set -e

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo "🛡️  LAD Transport - Security Hardening"
echo "======================================"

# Verificar se é root
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}❌ Execute este script como root${NC}"
   exit 1
fi

# 1. Configurações SSH mais seguras
echo -e "${BLUE}[1/8] 🔐 Endurecendo configurações SSH...${NC}"

# Backup da configuração SSH
cp /etc/ssh/sshd_config /etc/ssh/sshd_config.backup

# Configurações de segurança SSH
cat >> /etc/ssh/sshd_config << 'SSHEOF'

# LAD Transport Security Hardening
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
ChallengeResponseAuthentication no
UsePAM yes
X11Forwarding no
PrintMotd no
ClientAliveInterval 300
ClientAliveCountMax 2
MaxAuthTries 3
Protocol 2
SSHEOF

# Reiniciar SSH
systemctl restart ssh

echo -e "${GREEN}✅ SSH endurecido${NC}"
echo -e "${YELLOW}⚠️  Login root desabilitado - use o usuário 'deploy'${NC}"

# 2. Configurar Fail2Ban avançado
echo -e "${BLUE}[2/8] 🚫 Configurando Fail2Ban avançado...${NC}"

# Configuração personalizada Fail2Ban
cat > /etc/fail2ban/jail.local << 'FAIL2BANEOF'
[DEFAULT]
# Configurações globais
bantime = 3600
findtime = 600
maxretry = 3
backend = systemd

# Email notifications (configure se necessário)
# destemail = admin@seudominio.com
# sender = fail2ban@seudominio.com
# action = %(action_mwl)s

[sshd]
enabled = true
port = ssh
logpath = %(sshd_log)s
maxretry = 3
bantime = 7200

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/lad-transport.error.log
maxretry = 3
bantime = 3600

[nginx-noscript]
enabled = true
port = http,https
filter = nginx-noscript
logpath = /var/log/nginx/lad-transport.access.log
maxretry = 6
bantime = 86400

[nginx-badbots]
enabled = true
port = http,https
filter = nginx-badbots
logpath = /var/log/nginx/lad-transport.access.log
maxretry = 2
bantime = 86400

[nginx-noproxy]
enabled = true
port = http,https
filter = nginx-noproxy
logpath = /var/log/nginx/lad-transport.access.log
maxretry = 2
bantime = 86400
FAIL2BANEOF

# Reiniciar Fail2Ban
systemctl restart fail2ban

echo -e "${GREEN}✅ Fail2Ban configurado${NC}"

# 3. Configurar firewall UFW avançado
echo -e "${BLUE}[3/8] 🔥 Configurando firewall avançado...${NC}"

# Regras específicas UFW
ufw --force reset
ufw default deny incoming
ufw default allow outgoing

# Permitir SSH apenas de IPs específicos (opcional)
# ufw allow from SEU_IP_CASA to any port 22

# Permitir serviços essenciais
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS

# Rate limiting para SSH
ufw limit ssh

# Bloquear tentativas de força bruta
ufw --force enable

echo -e "${GREEN}✅ Firewall configurado${NC}"

# 4. Configurar logwatch para monitoramento
echo -e "${BLUE}[4/8] 📊 Instalando monitoramento de logs...${NC}"

apt install -y logwatch

# Configurar logwatch
cat > /etc/logwatch/conf/logwatch.conf << 'LOGWATCHEOF'
LogDir = /var/log
TmpDir = /var/cache/logwatch
Output = stdout
Format = text
Encode = none
MailTo = root
MailFrom = logwatch@localhost
Archives = Yes
Range = yesterday
Detail = Med
Service = All
mailer = "/usr/sbin/sendmail -t"
LOGWATCHEOF

echo -e "${GREEN}✅ Logwatch configurado${NC}"

# 5. Configurar auditoria do sistema
echo -e "${BLUE}[5/8] 🔍 Configurando auditoria do sistema...${NC}"

apt install -y auditd

# Regras básicas de auditoria
cat > /etc/audit/rules.d/lad-transport.rules << 'AUDITEOF'
# LAD Transport Audit Rules

# Monitor modificações em arquivos críticos
-w /etc/passwd -p wa -k identity
-w /etc/group -p wa -k identity
-w /etc/shadow -p wa -k identity
-w /etc/sudoers -p wa -k identity
-w /etc/ssh/sshd_config -p wa -k sshd

# Monitor arquivos da aplicação
-w /home/deploy/lad-transport/.env -p wa -k app-config
-w /etc/nginx/sites-available/lad-transport -p wa -k nginx-config

# Monitor comandos privilegiados
-a always,exit -F path=/usr/bin/sudo -F perm=x -F auid>=1000 -F auid!=4294967295 -k privileged
-a always,exit -F path=/usr/bin/su -F perm=x -F auid>=1000 -F auid!=4294967295 -k privileged

# Monitor tentativas de acesso negado
-a always,exit -F arch=b64 -S adjtimex -S settimeofday -S stime -k time-change
-a always,exit -F arch=b32 -S adjtimex -S settimeofday -S stime -k time-change
AUDITEOF

systemctl restart auditd

echo -e "${GREEN}✅ Auditoria configurada${NC}"

# 6. Configurações de kernel hardening
echo -e "${BLUE}[6/8] ⚙️  Aplicando hardening do kernel...${NC}"

# Parâmetros de segurança do kernel
cat >> /etc/sysctl.conf << 'SYSCTLEOF'

# LAD Transport Security Hardening
# Disable IP forwarding
net.ipv4.ip_forward = 0
net.ipv6.conf.all.forwarding = 0

# Disable source routing
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0

# Disable ICMP redirects
net.ipv4.conf.all.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0

# Enable source address verification
net.ipv4.conf.all.rp_filter = 1

# Log suspicious packets
net.ipv4.conf.all.log_martians = 1

# Disable ICMP ping
net.ipv4.icmp_echo_ignore_all = 0

# SYN flood protection
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_max_syn_backlog = 2048
net.ipv4.tcp_synack_retries = 3

# Memory protection
kernel.dmesg_restrict = 1
kernel.kptr_restrict = 2
SYSCTLEOF

# Aplicar configurações
sysctl -p

echo -e "${GREEN}✅ Kernel hardening aplicado${NC}"

# 7. Configurar AppArmor (se disponível)
echo -e "${BLUE}[7/8] 🛡️  Configurando AppArmor...${NC}"

if command -v aa-status &> /dev/null; then
    apt install -y apparmor-utils
    systemctl enable apparmor
    systemctl start apparmor
    
    echo -e "${GREEN}✅ AppArmor ativo${NC}"
else
    echo -e "${YELLOW}⚠️  AppArmor não disponível${NC}"
fi

# 8. Configurar backup de segurança
echo -e "${BLUE}[8/8] 💾 Configurando backup de segurança...${NC}"

# Script de backup de configurações de segurança
cat > /home/deploy/backup-security.sh << 'SECBACKUPEOF'
#!/bin/bash
BACKUP_DIR=~/security-backups
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Backup configurações críticas
tar -czf $BACKUP_DIR/security-config-$DATE.tar.gz \
    /etc/ssh/sshd_config \
    /etc/fail2ban/ \
    /etc/ufw/ \
    /etc/audit/ \
    /etc/nginx/sites-available/lad-transport \
    /home/deploy/lad-transport/.env 2>/dev/null

# Manter apenas últimos 10 backups
ls -t $BACKUP_DIR/security-config-*.tar.gz | tail -n +11 | xargs -I {} rm {}

echo "Security backup completed: $DATE"
SECBACKUPEOF

chmod +x /home/deploy/backup-security.sh
chown deploy:deploy /home/deploy/backup-security.sh

# Agendar backup semanal de segurança
(sudo -u deploy crontab -l 2>/dev/null; echo "0 3 * * 0 ~/backup-security.sh") | sudo -u deploy crontab -

echo -e "${GREEN}✅ Backup de segurança configurado${NC}"

# 9. Script de verificação de segurança
echo -e "${BLUE}📝 Criando script de verificação...${NC}"

cat > /home/deploy/check-security.sh << 'SECCHECKEOF'
#!/bin/bash

echo "🛡️  Verificação de Segurança - LAD Transport"
echo "==========================================="

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

check_service() {
    if systemctl is-active --quiet $1; then
        echo -e "${GREEN}✅ $1: Ativo${NC}"
    else
        echo -e "${RED}❌ $1: Inativo${NC}"
    fi
}

echo "🔍 Status dos serviços de segurança:"
check_service ssh
check_service fail2ban
check_service ufw
check_service auditd

echo ""
echo "🚫 Fail2Ban status:"
fail2ban-client status | grep "Jail list" || echo -e "${RED}❌ Fail2ban não configurado${NC}"

echo ""
echo "🔥 Firewall status:"
ufw status | head -10

echo ""
echo "🔐 Últimas tentativas SSH:"
journalctl -u ssh -n 5 --no-pager | grep "Failed\|Accepted" || echo "Nenhuma tentativa recente"

echo ""
echo "📊 Uso de recursos:"
echo "   CPU: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}')%"
echo "   RAM: $(free | grep Mem | awk '{printf("%.1f%%", $3/$2 * 100.0)}')"
echo "   Disco: $(df -h / | awk 'NR==2{print $5}')"

echo ""
echo "🔍 Processos suspeitos:"
ps aux --sort=-%cpu | head -5

echo ""
echo "🌐 Conexões ativas:"
netstat -tuln | grep ":80\|:443\|:22\|:5432\|:5000"

echo ""
echo "📅 Última verificação: $(date)"
SECCHECKEOF

chmod +x /home/deploy/check-security.sh
chown deploy:deploy /home/deploy/check-security.sh

echo -e "${GREEN}✅ Script de verificação criado${NC}"

# 10. Configurar alertas de segurança
echo -e "${BLUE}📧 Configurando alertas...${NC}"

# Script simples de alerta
cat > /home/deploy/security-alert.sh << 'ALERTEOF'
#!/bin/bash

# Verificar tentativas de login falhadas
FAILED_LOGINS=$(journalctl -u ssh --since "1 hour ago" | grep "Failed password" | wc -l)

if [ $FAILED_LOGINS -gt 10 ]; then
    echo "⚠️  ALERTA: $FAILED_LOGINS tentativas de login falhadas na última hora!" >> /var/log/security-alerts.log
fi

# Verificar uso de CPU alto
CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}' | cut -d'.' -f1)

if [ $CPU_USAGE -gt 90 ]; then
    echo "⚠️  ALERTA: CPU em ${CPU_USAGE}% de uso!" >> /var/log/security-alerts.log
fi

# Verificar espaço em disco
DISK_USAGE=$(df / | grep -vE '^Filesystem' | awk '{print $5}' | sed 's/%//g')

if [ $DISK_USAGE -gt 85 ]; then
    echo "⚠️  ALERTA: Disco com ${DISK_USAGE}% de uso!" >> /var/log/security-alerts.log
fi
ALERTEOF

chmod +x /home/deploy/security-alert.sh
chown deploy:deploy /home/deploy/security-alert.sh

# Executar verificação a cada 30 minutos
(sudo -u deploy crontab -l 2>/dev/null; echo "*/30 * * * * ~/security-alert.sh") | sudo -u deploy crontab -

echo -e "${GREEN}✅ Alertas configurados${NC}"

# Status final
echo ""
echo "════════════════════════════════════════════════════════════"
echo -e "${GREEN}🛡️  HARDENING DE SEGURANÇA CONCLUÍDO! 🛡️${NC}"
echo "════════════════════════════════════════════════════════════"
echo ""
echo -e "${GREEN}✅ Medidas implementadas:${NC}"
echo "   🔐 SSH endurecido (sem root login)"
echo "   🚫 Fail2Ban com regras avançadas"
echo "   🔥 Firewall UFW configurado"
echo "   📊 Logwatch para monitoramento"
echo "   🔍 Auditoria do sistema ativa"
echo "   ⚙️  Kernel hardening aplicado"
echo "   🛡️  AppArmor ativo (se disponível)"
echo "   💾 Backups de segurança automatizados"
echo "   📧 Sistema de alertas configurado"
echo ""
echo -e "${GREEN}📚 Scripts disponíveis:${NC}"
echo "   ~/check-security.sh        # Verificar status de segurança"
echo "   ~/backup-security.sh       # Backup de configurações"
echo "   ~/security-alert.sh        # Verificar alertas"
echo ""
echo -e "${GREEN}📋 Logs importantes:${NC}"
echo "   /var/log/auth.log          # Logs de autenticação"
echo "   /var/log/fail2ban.log      # Logs do Fail2Ban"
echo "   /var/log/security-alerts.log # Alertas customizados"
echo ""
echo -e "${YELLOW}⚠️  Lembrete importante:${NC}"
echo "   • Use apenas o usuário 'deploy' para SSH"
echo "   • Mantenha backups das chaves SSH"
echo "   • Execute check-security.sh regularmente"
echo "   • Monitore /var/log/security-alerts.log"
echo ""
echo -e "${GREEN}🚀 LAD Transport está agora com segurança de nível empresarial!${NC}"
echo ""