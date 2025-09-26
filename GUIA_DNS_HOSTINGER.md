# 🌐 **Configuração DNS na Hostinger - LAD Transport**

## 📋 **Passo a Passo Detalhado**

### 1. **Acessar o Painel da Hostinger**

1. Faça login em: https://hpanel.hostinger.com
2. Vá em **Domains** (Domínios)
3. Selecione seu domínio

### 2. **Configurar DNS Records**

1. Clique em **DNS / Nameservers**
2. Selecione **DNS records**
3. **Remova** registros A existentes (se houver)

### 3. **Adicionar Registros Corretos**

Adicione os seguintes registros DNS:

#### **Registro A Principal**
```
Tipo: A
Nome: @ 
Aponta para: SEU_IP_VPS
TTL: 3600
```

#### **Registro A para WWW**
```
Tipo: A
Nome: www
Aponta para: SEU_IP_VPS  
TTL: 3600
```

#### **Opcional: Registro AAAA (IPv6)**
Se seu VPS tiver IPv6:
```
Tipo: AAAA
Nome: @
Aponta para: SEU_IPV6_VPS
TTL: 3600
```

### 4. **Verificar IP do VPS**

Para descobrir o IP do seu VPS, conecte via SSH e execute:
```bash
curl ifconfig.me
# ou
curl ipinfo.io/ip
```

### 5. **Configurações Recomendadas**

#### **MX Record (Email - Opcional)**
Se você quiser receber emails no domínio:
```
Tipo: MX
Nome: @
Aponta para: mail.SEU_DOMINIO.com
Prioridade: 10
TTL: 3600
```

#### **TXT Record (SPF - Opcional)**
Para emails:
```
Tipo: TXT
Nome: @
Conteúdo: "v=spf1 include:_spf.hostinger.com ~all"
TTL: 3600
```

### 6. **Tempo de Propagação**

- **Local**: 15-30 minutos
- **Global**: 24-48 horas (máximo)
- **Recomendado**: Aguardar 2-4 horas antes de configurar SSL

### 7. **Verificar Propagação**

#### **Via Terminal (no VPS)**
```bash
# Testar resolução DNS
nslookup SEU_DOMINIO.com
ping SEU_DOMINIO.com

# Verificar se aponta para o IP correto
dig +short SEU_DOMINIO.com
dig +short www.SEU_DOMINIO.com
```

#### **Via Sites Online**
- https://whatsmydns.net
- https://dnschecker.org
- https://www.nslookup.io

### 8. **Troubleshooting DNS**

#### **Problema: DNS não propaga**
- Aguarde mais tempo (até 48h)
- Limpe cache DNS local: `sudo systemctl flush-dns`
- Verifique se o IP do VPS está correto

#### **Problema: WWW não funciona**
- Certifique-se de ter adicionado o registro A para "www"
- Teste: `dig www.SEU_DOMINIO.com`

#### **Problema: SSL falha após DNS**
- Aguarde propagação DNS completa
- Teste resolução: `nslookup SEU_DOMINIO.com`
- Execute SSL novamente: `sudo certbot --nginx -d SEU_DOMINIO.com`

### 9. **Configuração Avançada (Opcional)**

#### **Subdominios Específicos**
Para criar subdomínios como `app.seudominio.com`:
```
Tipo: A
Nome: app
Aponta para: SEU_IP_VPS
TTL: 3600
```

#### **Redirect de Naked Domain**
Se quiser que `seudominio.com` redirecione para `www.seudominio.com`:
```
Tipo: CNAME
Nome: www
Aponta para: seudominio.com.
TTL: 3600
```

### 10. **Validação Final**

Execute estes comandos no VPS para confirmar:

```bash
# Verificar se o domínio aponta para o VPS
echo "Testando resolução DNS..."
MY_IP=$(curl -s ifconfig.me)
DOMAIN_IP=$(dig +short SEU_DOMINIO.com)

if [ "$MY_IP" = "$DOMAIN_IP" ]; then
    echo "✅ DNS configurado corretamente!"
    echo "   Domínio aponta para: $DOMAIN_IP"
else
    echo "❌ DNS incorreto"
    echo "   IP do VPS: $MY_IP"
    echo "   IP do domínio: $DOMAIN_IP"
fi
```

---

## 🎯 **Exemplo Prático**

### Se seu domínio for: **`ladtransporte.com`**
### E seu VPS IP for: **`203.0.113.10`**

**Configuração DNS:**
```
A     @        203.0.113.10    3600
A     www      203.0.113.10    3600
```

**Resultado:**
- ✅ `ladtransporte.com` → `203.0.113.10`
- ✅ `www.ladtransporte.com` → `203.0.113.10`

---

## ⚡ **Dicas Importantes**

1. **Não mude nameservers** - Use apenas DNS records
2. **TTL baixo inicialmente** - Use 300-600 para mudanças rápidas
3. **Aguarde propagação** antes de configurar SSL
4. **Teste sempre** com ferramentas online
5. **Documente IPs** para referência futura

---

## 🔧 **Scripts de Verificação**

### **Script para verificar DNS**
```bash
#!/bin/bash
DOMAIN="SEU_DOMINIO.com"
VPS_IP=$(curl -s ifconfig.me)

echo "🔍 Verificando DNS para $DOMAIN..."
echo "📍 IP do VPS: $VPS_IP"

# Testar domínio principal
DOMAIN_IP=$(dig +short $DOMAIN | tail -n1)
echo "🌐 IP do domínio: $DOMAIN_IP"

# Testar www
WWW_IP=$(dig +short www.$DOMAIN | tail -n1)
echo "🌍 IP do www: $WWW_IP"

if [ "$VPS_IP" = "$DOMAIN_IP" ] && [ "$VPS_IP" = "$WWW_IP" ]; then
    echo "✅ DNS configurado corretamente!"
else
    echo "❌ DNS precisa ser ajustado"
fi
```

### **Salvar como check-dns.sh e executar:**
```bash
chmod +x check-dns.sh
./check-dns.sh
```

---

## 🚀 **Próximo Passo**

Após confirmação de que o DNS está funcionando:

1. ✅ DNS propagado
2. ✅ Domínio aponta para VPS
3. ➡️ **Configurar SSL**: Execute `./scripts/setup-nginx-ssl.sh SEU_DOMINIO.com`

---

*📧 Este guia garante que seu domínio LAD Transport esteja corretamente configurado para funcionar com o VPS da Hostinger.*