import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/header";
import KPICard from "@/components/dashboard/kpi-card";
import PerformanceChart from "@/components/dashboard/performance-chart";
import FinancialChart from "@/components/dashboard/financial-chart";
import OrderTable from "@/components/orders/order-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Truck, 
  Clock, 
  CheckCircle, 
  DollarSign, 
  Plus, 
  FolderInput, 
  BarChart3, 
  Search 
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Não autorizado",
        description: "Você precisa estar logado. Redirecionando...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: kpis, isLoading: kpisLoading } = useQuery({
    queryKey: ["/api/dashboard/kpis"],
    retry: false,
  });

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/orders", { page: 1, limit: 10 }],
    retry: false,
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'newOrder':
        window.location.href = '/orders';
        break;
      case 'import':
        window.location.href = '/import';
        break;
      case 'reports':
        window.location.href = '/reports';
        break;
      case 'tracking':
        window.location.href = '/tracking';
        break;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Dashboard" 
        subtitle="Visão geral das operações de transporte" 
      />

      <div className="p-4 md:p-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
          <KPICard
            title="Entregas Hoje"
            value={kpis?.deliveriesToday || 0}
            subtitle="Entregas concluídas"
            icon={CheckCircle}
            color="success"
            isLoading={kpisLoading}
          />
          <KPICard
            title="Em Trânsito"
            value={kpis?.inTransit || 0}
            subtitle="Pedidos e fretes em andamento"
            icon={Truck}
            color="primary"
            isLoading={kpisLoading}
          />
          <KPICard
            title="Pendentes"
            value={kpis?.pending || 0}
            subtitle="Aguardando aprovação"
            icon={Clock}
            color="warning"
            isLoading={kpisLoading}
          />
          <KPICard
            title="Receita Mensal"
            value={`R$ ${(kpis?.monthlyRevenue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle="Total do mês atual"
            icon={DollarSign}
            color="success"
            isLoading={kpisLoading}
          />
        </div>

        {/* Financial Chart */}
        <div className="mb-6 md:mb-8">
          <FinancialChart />
        </div>

        {/* Charts and Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
          {/* Performance Chart */}
          <div className="lg:col-span-2">
            <PerformanceChart />
          </div>

          {/* Quick Actions */}
          <Card className="lad-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Ações Rápidas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 md:space-y-4">
              <Button 
                onClick={() => handleQuickAction('newOrder')}
                className="w-full lad-button-primary justify-start"
              >
                <Plus className="mr-3 h-4 w-4" />
                Novo Pedido
              </Button>
              <Button 
                onClick={() => handleQuickAction('import')}
                variant="outline" 
                className="w-full justify-start"
              >
                <FolderInput className="mr-3 h-4 w-4" />
                Importar Planilha
              </Button>
              <Button 
                onClick={() => handleQuickAction('reports')}
                variant="outline" 
                className="w-full justify-start"
              >
                <BarChart3 className="mr-3 h-4 w-4" />
                Gerar Relatório
              </Button>
              <Button 
                onClick={() => handleQuickAction('tracking')}
                variant="outline" 
                className="w-full justify-start"
              >
                <Search className="mr-3 h-4 w-4" />
                Rastrear Envio
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders */}
        <Card className="lad-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Pedidos Recentes
              </CardTitle>
              <Button 
                variant="outline" 
                onClick={() => window.location.href = '/orders'}
              >
                Ver Todos
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <OrderTable 
              orders={ordersData?.orders || []} 
              isLoading={ordersLoading}
              showPagination={false}
              limit={10}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
