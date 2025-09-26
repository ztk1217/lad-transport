#!/bin/bash

# LAD Transport - Production Health Check Script
# Execute este script para verificar se tudo está funcionando

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "🔍 Verificando saúde do LAD Transport em produção..."
echo "=================================================="

# Função para verificar serviços
check_service() {
    local service_name=$1
    if systemctl is-active --quiet $service_name; then
        echo -e "${GREEN}✅ $service_name:${NC} Ativo"
    else
        echo -e "${RED}❌ $service_name:${NC} Inativo"
        return 1
    fi
}

# Função para verificar conexão
check_connection() {
    local url=$1
    local description=$2
    if curl -f -s $url > /dev/null; then
        echo -e "${GREEN}✅ $description:${NC} OK"
    else
        echo -e "${RED}❌ $description:${NC} Falhou"
        return 1
    fi
}

# 1. Verificar serviços do sistema
echo -e "${BLUE}[1] Verificando serviços do sistema:${NC}"
check_service postgresql
check_service nginx
echo ""

# 2. Verificar PM2
echo -e "${BLUE}[2] Verificando PM2:${NC}"
if pm2 list | grep -q "lad-transport.*online"; then
    echo -e "${GREEN}✅ PM2 lad-transport:${NC} Online"
    PM2_STATUS=$(pm2 jlist | grep -A 10 "lad-transport" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
    echo -e "   Status: $PM2_STATUS"
else
    echo -e "${RED}❌ PM2 lad-transport:${NC} Offline"
fi
echo ""

# 3. Verificar conexões de rede
echo -e "${BLUE}[3] Verificando conectividade:${NC}"
check_connection "http://localhost:5000" "Aplicação (porta 5000)"
if [ -f /etc/nginx/sites-enabled/lad-transport ]; then
    check_connection "http://localhost:80" "Nginx (porta 80)"
    if command -v openssl &> /dev/null && netstat -tlnp | grep -q ":443"; then
        check_connection "https://localhost:443" "HTTPS (porta 443)"
    fi
fi
echo ""

# 4. Verificar banco de dados
echo -e "${BLUE}[4] Verificando banco de dados:${NC}"
if psql -U lad_user -d lad_transport -h localhost -c "SELECT 1;" &>/dev/null; then
    echo -e "${GREEN}✅ PostgreSQL:${NC} Conexão OK"
    
    # Contar tabelas principais
    TABLES_COUNT=$(psql -U lad_user -d lad_transport -h localhost -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')
    echo -e "   Tabelas criadas: $TABLES_COUNT"
    
    # Verificar se há dados
    USER_COUNT=$(psql -U lad_user -d lad_transport -h localhost -t -c "SELECT COUNT(*) FROM users;" 2>/dev/null | tr -d ' ')
    echo -e "   Usuários cadastrados: $USER_COUNT"
else
    echo -e "${RED}❌ PostgreSQL:${NC} Conexão falhou"
fi
echo ""

# 5. Verificar arquivos e permissões
echo -e "${BLUE}[5] Verificando arquivos:${NC}"
if [ -f ".env" ]; then
    echo -e "${GREEN}✅ .env:${NC} Presente"
else
    echo -e "${RED}❌ .env:${NC} Ausente"
fi

if [ -d "dist" ]; then
    echo -e "${GREEN}✅ dist/ (build):${NC} Presente"
    BUILD_SIZE=$(du -sh dist | cut -f1)
    echo -e "   Tamanho do build: $BUILD_SIZE"
else
    echo -e "${RED}❌ dist/ (build):${NC} Ausente"
fi

if [ -d "logs" ]; then
    echo -e "${GREEN}✅ logs/:${NC} Presente"
    if [ -f "logs/combined.log" ]; then
        LOG_SIZE=$(du -sh logs/combined.log | cut -f1)
        echo -e "   Tamanho do log: $LOG_SIZE"
    fi
else
    echo -e "${YELLOW}⚠️  logs/:${NC} Ausente (será criado automaticamente)"
fi
echo ""

# 6. Verificar recursos do sistema
echo -e "${BLUE}[6] Recursos do sistema:${NC}"
DISK_USAGE=$(df -h / | awk 'NR==2{printf "%s", $5}')
MEMORY_USAGE=$(free | grep Mem | awk '{printf("%.1f%%", $3/$2 * 100.0)}')
LOAD_AVG=$(uptime | awk -F'load average:' '{ print $2 }')

echo -e "   Uso do disco: $DISK_USAGE"
echo -e "   Uso da memória: $MEMORY_USAGE"
echo -e "   Carga do sistema:$LOAD_AVG"
echo ""

# 7. Verificar logs recentes
echo -e "${BLUE}[7] Logs recentes (últimas 5 linhas):${NC}"
if [ -f "logs/combined.log" ]; then
    tail -n 5 logs/combined.log
else
    echo -e "${YELLOW}   Nenhum log encontrado${NC}"
fi
echo ""

# 8. Verificar certificados SSL (se existirem)
echo -e "${BLUE}[8] Verificando SSL:${NC}"
if [ -d "/etc/letsencrypt/live" ]; then
    CERT_COUNT=$(ls /etc/letsencrypt/live/ | wc -l)
    echo -e "${GREEN}✅ Certificados SSL:${NC} $CERT_COUNT domínio(s)"
    
    # Verificar validade dos certificados
    for domain_dir in /etc/letsencrypt/live/*/; do
        if [ -d "$domain_dir" ]; then
            domain=$(basename "$domain_dir")
            if [ -f "$domain_dir/cert.pem" ]; then
                EXPIRY=$(openssl x509 -enddate -noout -in "$domain_dir/cert.pem" | cut -d= -f2)
                echo -e "   $domain: válido até $EXPIRY"
            fi
        fi
    done
else
    echo -e "${YELLOW}⚠️  SSL:${NC} Certificados não encontrados"
fi
echo ""

# 9. Verificar portas abertas
echo -e "${BLUE}[9] Portas abertas:${NC}"
if command -v netstat &> /dev/null; then
    echo "   Serviços escutando:"
    netstat -tlnp | grep -E ":80|:443|:5000|:5432" | while read line; do
        echo -e "${GREEN}   ✅${NC} $line"
    done
fi
echo ""

# 10. Status final
echo "=================================================="
echo -e "${BLUE}📊 Resumo do Status:${NC}"

# Verificar status geral
ISSUES=0

# Verificar serviços críticos
if ! systemctl is-active --quiet postgresql; then ((ISSUES++)); fi
if ! systemctl is-active --quiet nginx; then ((ISSUES++)); fi
if ! pm2 list | grep -q "lad-transport.*online"; then ((ISSUES++)); fi
if ! curl -f -s http://localhost:5000 > /dev/null; then ((ISSUES++)); fi

if [ $ISSUES -eq 0 ]; then
    echo -e "${GREEN}🎉 Sistema funcionando perfeitamente!${NC}"
    echo -e "${GREEN}   Todos os serviços estão operacionais${NC}"
else
    echo -e "${RED}⚠️  Encontrados $ISSUES problema(s)${NC}"
    echo -e "${YELLOW}   Verifique os itens marcados com ❌ acima${NC}"
fi

echo ""
echo "Para mais detalhes:"
echo "  pm2 logs lad-transport    # Logs da aplicação"
echo "  sudo journalctl -u nginx  # Logs do Nginx"
echo "  sudo tail -f /var/log/postgresql/postgresql-*-main.log  # Logs do PostgreSQL"
echo ""
echo "Data da verificação: $(date)"