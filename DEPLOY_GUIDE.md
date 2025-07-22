# Guia de Deploy - LAD TRANSPORTE

## Arquivos Gerados para Produção

Após executar `npm run build`, os seguintes arquivos foram criados:
- `dist/public/` - Frontend otimizado (HTML, CSS, JS)
- `dist/index.js` - Backend compilado em um único arquivo

## Opções de Deploy

### 1. Hospedagem com Node.js (VPS/Servidor Dedicado)

**Requisitos:**
- Node.js 18+ 
- PostgreSQL Database
- PM2 ou similar para gerenciar o processo

**Passos:**
1. Faça upload dos arquivos:
   ```
   dist/
   package.json
   node_modules/ (ou rode npm install --production)
   ```

2. Configure as variáveis de ambiente:
   ```bash
   export NODE_ENV=production
   export DATABASE_URL="postgresql://user:pass@host:port/db"
   export SESSION_SECRET="sua-chave-secreta-aqui"
   export REPL_ID="seu-repl-id"
   export REPLIT_DOMAINS="seudominio.com"
   export ISSUER_URL="https://replit.com/oidc"
   ```

3. Inicie o servidor:
   ```bash
   npm start
   # ou com PM2:
   pm2 start dist/index.js --name "lad-transport"
   ```

### 2. Hospedagem Shared (cPanel/Similar)

**Limitações:** 
- Nem todas as hospedagens compartilhadas suportam Node.js
- Verifique se sua hospedagem tem suporte a Node.js 18+

**Se suportado:**
1. Faça upload via FTP/File Manager
2. Configure as variáveis no painel da hospedagem
3. Aponte o domínio para `dist/index.js`

### 3. Serviços de Cloud (Recomendado)

**Vercel/Netlify:**
- Ideais para projetos React/Node.js
- Deploy automático via Git
- Suporte nativo a PostgreSQL

**Heroku/Railway/Render:**
- Específicos para aplicações full-stack
- Configuração via arquivos de deploy

## Configuração do Banco de Dados

### PostgreSQL Setup
1. Crie um banco PostgreSQL na sua hospedagem
2. Execute as migrações:
   ```bash
   npm run db:push
   ```
3. Configure a URL de conexão na variável `DATABASE_URL`

### Dados Iniciais
O sistema criará automaticamente:
- Tabelas necessárias
- Usuário admin padrão (admin/admin123)
- Estrutura de sessões

## Nginx (Proxy Reverso)

Se usar VPS, configure o Nginx:

```nginx
server {
    listen 80;
    server_name seudominio.com;
    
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
}
```

## Variáveis de Ambiente Essenciais

```bash
# Produção
NODE_ENV=production
PORT=5000

# Banco de Dados
DATABASE_URL=postgresql://user:password@host:port/database

# Sessões (OBRIGATÓRIO)
SESSION_SECRET=uma-chave-muito-segura-de-pelo-menos-32-caracteres

# Autenticação Replit (se usar)
REPL_ID=seu-repl-id
REPLIT_DOMAINS=seudominio.com,www.seudominio.com
ISSUER_URL=https://replit.com/oidc
```

## Checklist Pré-Deploy

- [ ] Build executado com sucesso (`npm run build`)
- [ ] Banco PostgreSQL configurado
- [ ] Variáveis de ambiente definidas
- [ ] Domínio configurado
- [ ] SSL configurado (HTTPS)
- [ ] Backup do banco configurado

## Teste Local de Produção

Antes do deploy, teste localmente:
```bash
npm run build
NODE_ENV=production npm start
```

Acesse http://localhost:5000 e verifique:
- Login funciona
- Dashboard carrega dados
- Exportação de relatórios funciona
- Todas as funcionalidades operam normalmente

## Suporte Técnico

Para problemas específicos de hospedagem:
1. Verifique os logs do servidor
2. Confirme que todas as variáveis estão definidas
3. Teste a conectividade com o banco
4. Verifique as permissões de arquivo

## Arquivos Importantes

- `dist/index.js` - Servidor principal
- `dist/public/` - Assets do frontend
- `package.json` - Dependências de produção