import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { 
  Menu,
  Truck, 
  BarChart3, 
  ClipboardList, 
  MapPin, 
  Route, 
  Car, 
  UserCheck, 
  Building, 
  FolderInput, 
  ChartBar,
  Calculator,
  DollarSign,
  FileText,
  LogOut,
  X
} from "lucide-react";

const navigation = [
  { name: 'Dashboard', href: '/', icon: BarChart3 },
  { name: 'Lançar Fretes', href: '/freights', icon: Calculator },
  { name: 'Tabelas de Preços', href: '/freight-prices', icon: DollarSign },
  { name: 'Relatórios de Fretes', href: '/freight-reports', icon: FileText },
  { name: 'Pedidos', href: '/orders', icon: ClipboardList },
  { name: 'Rastreamento', href: '/tracking', icon: MapPin },
  { name: 'Rotas', href: '/routes', icon: Route },
  { name: 'Veículos', href: '/vehicles', icon: Car },
  { name: 'Motoristas', href: '/drivers', icon: UserCheck },
  { name: 'Clientes', href: '/customers', icon: Building },
  { name: 'Importar Dados', href: '/import', icon: FolderInput },
  { name: 'Relatórios', href: '/reports', icon: ChartBar },
];

export default function MobileSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const isActive = (path: string) => {
    if (path === '/') {
      return location === path;
    }
    return location.startsWith(path);
  };

  const handleNavClick = (href: string) => {
    setIsOpen(false);
    window.location.href = href;
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-6 w-6" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 p-0">
        <div className="flex flex-col h-full">
          {/* Company Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-primary text-white rounded-lg w-10 h-10 flex items-center justify-center">
                  <Truck className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-bold text-lg text-gray-900">LAD TRANSPORTE</h1>
                  <p className="text-xs text-gray-500">Sistema de Gestão</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 p-4 overflow-y-auto">
            <ul className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                
                return (
                  <li key={item.name}>
                    <Button
                      onClick={() => handleNavClick(item.href)}
                      variant={active ? "default" : "ghost"}
                      className={`w-full justify-start text-sm ${
                        active 
                          ? "bg-primary text-white hover:bg-primary/90" 
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      <Icon className="mr-3 h-4 w-4" />
                      {item.name}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-gray-200">
            {user && (
              <div className="flex items-center space-x-3 mb-4">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.profileImageUrl} alt={user.firstName || "User"} />
                  <AvatarFallback>
                    {(user.firstName && user.lastName) 
                      ? `${user.firstName[0]}${user.lastName[0]}` 
                      : user.email[0].toUpperCase()
                    }
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.firstName && user.lastName 
                      ? `${user.firstName} ${user.lastName}` 
                      : user.email
                    }
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
            )}
            
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full justify-start"
            >
              <LogOut className="mr-3 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}