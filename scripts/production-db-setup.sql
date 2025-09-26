-- LAD Transport - Production Database Setup
-- Execute este script no PostgreSQL do VPS após criar o banco

-- 1. Verificar se o banco foi criado corretamente
SELECT current_database();

-- 2. Instalar extensões necessárias (se não estiverem disponíveis)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 3. Configurar o schema público com permissões apropriadas
GRANT ALL PRIVILEGES ON SCHEMA public TO lad_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO lad_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO lad_user;

-- 4. Ajustar permissões por padrão para novos objetos
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO lad_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO lad_user;

-- 5. Inserir configuração inicial do sistema
INSERT INTO system_settings (key, value, description, updated_by) VALUES
  ('master_password', 'senhaFinal789', 'Senha master do sistema para operações administrativas', 'system')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 6. Inserir usuário administrador inicial (substitua pelos dados reais)
INSERT INTO users (id, email, first_name, last_name, role) VALUES
  ('admin-initial', 'admin@ladtransporte.com', 'Administrador', 'Sistema', 'super_admin')
ON CONFLICT (id) DO UPDATE SET 
  email = EXCLUDED.email,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  role = EXCLUDED.role;

-- 7. Criar índices adicionais para performance
CREATE INDEX IF NOT EXISTS idx_freights_lad_number ON freights(lad_number);
CREATE INDEX IF NOT EXISTS idx_freights_status ON freights(status);
CREATE INDEX IF NOT EXISTS idx_freights_date ON freights(freight_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_tracking_events_order ON tracking_events(order_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);

-- 8. Verificação final
SELECT 'Database setup completed successfully!' AS status;
SELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;