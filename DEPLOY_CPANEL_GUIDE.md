# Deploy para Hospedagem Compartilhada (cPanel) - LAD TRANSPORTE

## ⚠️ VERIFICAÇÕES IMPORTANTES ANTES DE COMEÇAR

### 1. Verifique se sua hospedagem suporta Node.js
Nem todas as hospedagens compartilhadas têm Node.js disponível. Você precisa verificar:
- **cPanel > Seletor de Node.js** (se existir)
- **Versão do Node.js**: Precisa ser 18+ 
- **PostgreSQL disponível**: Essencial para o banco de dados

### 2. Se NÃO tem suporte a Node.js
Você precisará migrar para:
- **VPS básico** (Hostinger, DigitalOcean, Vultr) - R$ 15-30/mês
- **Hospedagem especializada** (Vercel, Railway) - Gratuita ou R$ 20-50/mês

## 📋 PROCESSO DE DEPLOY (Se sua hospedagem suporta Node.js)

### Passo 1: Preparar arquivos para upload
```bash
# Criar pasta para upload
mkdir lad-transporte-deploy
cp -r dist/* lad-transporte-deploy/
cp package.json lad-transporte-deploy/
```

### Passo 2: Configurar Node.js no cPanel
1. Acesse **cPanel > Node.js App** (ou similar)
2. Crie nova aplicação:
   - **Node.js Version**: 18+ ou mais recente
   - **Application Mode**: Production
   - **Application Root**: /public_html/lad-transporte (ou pasta desejada)
   - **Application URL**: seudominio.com (ou subdomínio)
   - **Application Startup File**: index.js

### Passo 3: Upload dos arquivos
1. **File Manager** ou **FTP**:
   - Vá para a pasta da aplicação criada
   - Faça upload de todos os arquivos da pasta `dist/`
   - Upload do `package.json`

### Passo 4: Instalar dependências
1. **Terminal SSH** (se disponível) ou **cPanel Terminal**:
```bash
cd /caminho/para/sua/aplicacao
npm install --production
```

### Passo 5: Configurar Banco PostgreSQL
1. **cPanel > Bancos de Dados PostgreSQL**:
   - Criar banco: `lad_transporte`
   - Criar usuário: `lad_user`
   - Definir senha segura
   - Associar usuário ao banco

### Passo 6: Variáveis de ambiente
No **cPanel > Node.js App**, adicionar variáveis:
```
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://lad_user:sua_senha@localhost:5432/lad_transporte
SESSION_SECRET=chave-secreta-muito-forte-32-caracteres
```

### Passo 7: Configurar domínio
1. **cPanel > Subdomínios** (se usar subdomínio):
   - Criar: app.seudominio.com
   - Apontar para pasta da aplicação

2. **Ou configurar domínio principal**:
   - Mover arquivos para `/public_html/`

### Passo 8: Inicializar banco
Execute uma única vez via SSH ou Terminal:
```bash
node -e "
const { db } = require('./index.js');
console.log('Inicializando banco...');
"
```

## 🔧 ESTRUTURA DE ARQUIVOS NO SERVIDOR

```
/public_html/lad-transporte/
├── index.js              # Servidor principal
├── package.json          # Dependências
├── public/              # Frontend
│   ├── index.html
│   └── assets/
│       ├── index.css
│       └── index.js
└── node_modules/        # Gerado após npm install
```

## 🚨 LIMITAÇÕES COMUNS E SOLUÇÕES

### 1. "Node.js não disponível"
**Solução**: Migrar para VPS ou cloud hosting

### 2. "PostgreSQL não disponível"
**Problema**: Maioria das hospedagens compartilhadas só tem MySQL
**Solução**: 
- Migrar para VPS
- Ou adaptar código para MySQL (complexo)

### 3. "Limite de memória/CPU"
**Problema**: Aplicação React é pesada
**Solução**: Upgrade para plano superior ou VPS

### 4. "Porta bloqueada"
**Problema**: Hosting não permite porta customizada
**Solução**: Usar porta padrão (80/443) ou proxy

## ✅ CHECKLIST DE VERIFICAÇÃO

Antes de começar, confirme sua hospedagem tem:
- [ ] Node.js 18+ disponível
- [ ] PostgreSQL disponível
- [ ] SSH/Terminal access
- [ ] Pelo menos 512MB RAM
- [ ] Suporte a aplicações Node.js

## 🔄 ALTERNATIVAS RECOMENDADAS

Se sua hospedagem atual não suporta, considere:

### 1. **Railway** (Mais fácil)
- Deploy automático via Git
- PostgreSQL incluso
- Plano gratuito disponível
- Upload simples do código

### 2. **VPS Básico** (Mais controle)
- Hostinger VPS: ~R$ 25/mês
- DigitalOcean Droplet: ~$6/mês
- Controle total do ambiente

### 3. **Vercel** (Para frontend + Neon para BD)
- Frontend grátis no Vercel
- Banco PostgreSQL no Neon
- Configuração específica necessária

## 🆘 PRÓXIMOS PASSOS

1. **Verifique primeiro** se sua hospedagem suporta Node.js
2. **Se sim**: Siga este guia
3. **Se não**: Recomendo migração para Railway ou VPS

Quer que eu te ajude a verificar se sua hospedagem atual suporta Node.js ou prefere explorar as alternativas?