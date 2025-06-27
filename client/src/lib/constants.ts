export const ORDER_STATUS = {
  PENDING: 'pending',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
} as const;

export const ORDER_STATUS_LABELS = {
  [ORDER_STATUS.PENDING]: 'Pendente',
  [ORDER_STATUS.IN_TRANSIT]: 'Em Trânsito',
  [ORDER_STATUS.DELIVERED]: 'Entregue',
  [ORDER_STATUS.CANCELLED]: 'Cancelado',
} as const;

export const ORDER_STATUS_COLORS = {
  [ORDER_STATUS.PENDING]: 'lad-status-pending',
  [ORDER_STATUS.IN_TRANSIT]: 'lad-status-in-transit',
  [ORDER_STATUS.DELIVERED]: 'lad-status-delivered',
  [ORDER_STATUS.CANCELLED]: 'lad-status-cancelled',
} as const;

export const ORDER_STATUS_ICONS = {
  [ORDER_STATUS.PENDING]: 'Clock',
  [ORDER_STATUS.IN_TRANSIT]: 'Truck',
  [ORDER_STATUS.DELIVERED]: 'CheckCircle',
  [ORDER_STATUS.CANCELLED]: 'XCircle',
} as const;

export const BRAZILIAN_STATES = [
  { value: 'AC', label: 'Acre' },
  { value: 'AL', label: 'Alagoas' },
  { value: 'AP', label: 'Amapá' },
  { value: 'AM', label: 'Amazonas' },
  { value: 'BA', label: 'Bahia' },
  { value: 'CE', label: 'Ceará' },
  { value: 'DF', label: 'Distrito Federal' },
  { value: 'ES', label: 'Espírito Santo' },
  { value: 'GO', label: 'Goiás' },
  { value: 'MA', label: 'Maranhão' },
  { value: 'MT', label: 'Mato Grosso' },
  { value: 'MS', label: 'Mato Grosso do Sul' },
  { value: 'MG', label: 'Minas Gerais' },
  { value: 'PA', label: 'Pará' },
  { value: 'PB', label: 'Paraíba' },
  { value: 'PR', label: 'Paraná' },
  { value: 'PE', label: 'Pernambuco' },
  { value: 'PI', label: 'Piauí' },
  { value: 'RJ', label: 'Rio de Janeiro' },
  { value: 'RN', label: 'Rio Grande do Norte' },
  { value: 'RS', label: 'Rio Grande do Sul' },
  { value: 'RO', label: 'Rondônia' },
  { value: 'RR', label: 'Roraima' },
  { value: 'SC', label: 'Santa Catarina' },
  { value: 'SP', label: 'São Paulo' },
  { value: 'SE', label: 'Sergipe' },
  { value: 'TO', label: 'Tocantins' },
];

export const FUEL_TYPES = [
  { value: 'gasoline', label: 'Gasolina' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'ethanol', label: 'Etanol' },
  { value: 'flex', label: 'Flex' },
  { value: 'electric', label: 'Elétrico' },
  { value: 'hybrid', label: 'Híbrido' },
] as const;

export const LICENSE_CATEGORIES = [
  { value: 'A', label: 'Categoria A' },
  { value: 'B', label: 'Categoria B' },
  { value: 'C', label: 'Categoria C' },
  { value: 'D', label: 'Categoria D' },
  { value: 'E', label: 'Categoria E' },
  { value: 'AB', label: 'Categoria AB' },
  { value: 'AC', label: 'Categoria AC' },
  { value: 'AD', label: 'Categoria AD' },
  { value: 'AE', label: 'Categoria AE' },
] as const;

export const TRACKING_EVENT_TYPES = {
  PICKUP: 'pickup',
  TRANSIT: 'transit',
  DELIVERY: 'delivery',
  DELAY: 'delay',
  EXCEPTION: 'exception',
} as const;

export const TRACKING_EVENT_LABELS = {
  [TRACKING_EVENT_TYPES.PICKUP]: 'Coleta',
  [TRACKING_EVENT_TYPES.TRANSIT]: 'Em Trânsito',
  [TRACKING_EVENT_TYPES.DELIVERY]: 'Entrega',
  [TRACKING_EVENT_TYPES.DELAY]: 'Atraso',
  [TRACKING_EVENT_TYPES.EXCEPTION]: 'Exceção',
} as const;

export const USER_ROLES = {
  ADMIN: 'admin',
  OPERATOR: 'operator',
  VIEWER: 'viewer',
} as const;

export const USER_ROLE_LABELS = {
  [USER_ROLES.ADMIN]: 'Administrador',
  [USER_ROLES.OPERATOR]: 'Operador',
  [USER_ROLES.VIEWER]: 'Visualizador',
} as const;

export const IMPORT_TYPES = {
  CUSTOMERS: 'customers',
  DRIVERS: 'drivers',
  VEHICLES: 'vehicles',
  ORDERS: 'orders',
} as const;

export const IMPORT_TYPE_LABELS = {
  [IMPORT_TYPES.CUSTOMERS]: 'Clientes',
  [IMPORT_TYPES.DRIVERS]: 'Motoristas',
  [IMPORT_TYPES.VEHICLES]: 'Veículos',
  [IMPORT_TYPES.ORDERS]: 'Pedidos',
} as const;

export const CURRENCY_FORMAT = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const DATETIME_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export const PAGINATION_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;
