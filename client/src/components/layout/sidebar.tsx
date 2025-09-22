import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Truck, 
  BarChart3, 
  MapPin, 
  Car, 
  UserCheck, 
  Building, 
  FolderInput, 
  ChartBar,
  Calculator,
  DollarSign,
  FileText,
  LogOut,
  Receipt,
  Settings
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const navigation = [
  { name: 'Dashboard', href: '/', icon: BarChart3 },
  { name: 'Lançar Fretes', href: '/freights', icon: Calculator },
  { name: 'Tabelas de Preços', href: '/freight-prices', icon: DollarSign },
  { name: 'Relatórios de Fretes', href: '/freight-reports', icon: FileText },
  { name: 'Despesas', href: '/expenses', icon: Receipt },
  { name: 'Rastreamento', href: '/tracking', icon: MapPin },
  { name: 'Veículos', href: '/vehicles', icon: Car },
  { name: 'Motoristas', href: '/drivers', icon: UserCheck },
  { name: 'Clientes', href: '/customers', icon: Building },
  { name: 'Importar Dados', href: '/import', icon: FolderInput },
  { name: 'Relatórios', href: '/reports', icon: ChartBar },
  { name: 'Configurações', href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const isActive = (path: string) => {
    if (path === '/') {
      return location === path;
    }
    return location.startsWith(path);
  };

  return (
    <div className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-white dark:bg-gray-900 shadow-lg z-40 flex-col">
      {/* Company Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="bg-primary text-white rounded-lg w-10 h-10 flex items-center justify-center">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-gray-900 dark:text-white">LAD TRANSPORTE</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sistema de Gestão</p>
          </div>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="p-4 flex-1">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            
            return (
              <li key={item.name}>
                <a 
                  href={item.href}
                  className={active ? 'lad-sidebar-link-active' : 'lad-sidebar-link'}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      
      {/* User Profile */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3 p-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={user?.profileImageUrl || ""} alt={user?.firstName || ""} />
            <AvatarFallback className="bg-gray-300 text-gray-600 text-sm">
              {user?.firstName?.[0] || user?.email?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}`
                : user?.email || "Usuário"}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.role === 'admin' ? 'Administrador' : 
               user?.role === 'operator' ? 'Operador' : 'Visualizador'}
            </p>
          </div>
          <div className="flex gap-1">
            <ThemeToggle />
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleLogout}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
