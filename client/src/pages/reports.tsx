import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  FileText, 
  Download, 
  TrendingUp, 
  DollarSign, 
  Truck, 
  Users, 
  Calendar,
  BarChart3,
  PieChart,
  Activity
} from "lucide-react";
import { CURRENCY_FORMAT, DATE_FORMAT } from "@/lib/constants";

interface ReportCard {
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  type: string;
  format: 'excel' | 'pdf';
}

const reportTypes: ReportCard[] = [
  {
    title: "Relatório de Entregas",
    description: "Relatório detalhado de todas as entregas realizadas no período",
    icon: Truck,
    type: "deliveries",
    format: "excel"
  },
  {
    title: "Análise Financeira",
    description: "Receitas, custos e margem de lucro por período",
    icon: DollarSign,
    type: "financial",
    format: "excel"
  },
  {
    title: "Performance de Motoristas",
    description: "Desempenho individual dos motoristas",
    icon: Users,
    type: "drivers-performance",
    format: "excel"
  },
  {
    title: "Utilização de Veículos",
    description: "Taxa de utilização e manutenção da frota",
    icon: Activity,
    type: "vehicles-usage",
    format: "excel"
  },
  {
    title: "Análise de Rotas",
    description: "Eficiência e custos das rotas utilizadas",
    icon: BarChart3,
    type: "routes-analysis",
    format: "excel"
  },
  {
    title: "Satisfação do Cliente",
    description: "Métricas de qualidade e pontualidade",
    icon: TrendingUp,
    type: "customer-satisfaction",
    format: "excel"
  }
];

export default function Reports() {
  const [selectedPeriod, setSelectedPeriod] = useState("30days");
  const [generatingReport, setGeneratingReport] = useState<string | null>(null);
  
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

  const { data: kpis, isLoading: kpisLoading, error } = useQuery({
    queryKey: ["/api/dashboard/kpis"],
    retry: false,
  });

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/orders", { limit: 1000 }],
    retry: false,
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Não autorizado",
        description: "Você foi desconectado. Fazendo login novamente...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const handleExportDeliveries = async () => {
    const today = new Date().toISOString().split('T')[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

    try {
      const response = await fetch(`/api/export/delivery-reports?startDate=${monthStart}&endDate=${today}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Falha ao exportar dados');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `relatorio_entregas_${monthStart}_${today}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Sucesso",
        description: "Relatório de entregas exportado com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao exportar relatório de entregas. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleGenerateReport = async (reportType: string) => {
    setGeneratingReport(reportType);
    
    try {
      if (reportType === "deliveries") {
        await handleExportDeliveries();
      } else {
        toast({
          title: "Em desenvolvimento",
          description: `O relatório de ${reportType} será implementado em breve.`,
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao gerar relatório. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setGeneratingReport(null);
    }
  };

  const getPeriodLabel = (period: string) => {
    switch (period) {
      case "7days": return "Últimos 7 dias";
      case "30days": return "Últimos 30 dias";
      case "90days": return "Últimos 3 meses";
      case "1year": return "Último ano";
      default: return "Últimos 30 dias";
    }
  };

  const getMetricByPeriod = (value: number, period: string) => {
    // Simulate different values based on period
    const multiplier = {
      "7days": 0.25,
      "30days": 1,
      "90days": 3,
      "1year": 12
    }[period] || 1;
    
    return Math.floor(value * multiplier);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Relatórios" 
        subtitle="Análises e relatórios de desempenho"
      />

      <div className="p-4 md:p-6 space-y-6 md:space-y-8">
        {/* Period Selection */}
        <Card className="lad-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Período de Análise
              </CardTitle>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">Últimos 7 dias</SelectItem>
                  <SelectItem value="30days">Últimos 30 dias</SelectItem>
                  <SelectItem value="90days">Últimos 3 meses</SelectItem>
                  <SelectItem value="1year">Último ano</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Os relatórios e métricas abaixo são baseados no período: <strong>{getPeriodLabel(selectedPeriod)}</strong>
            </p>
          </CardContent>
        </Card>

        {/* Key Metrics Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <Card className="lad-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total de Entregas</p>
                  {kpisLoading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : (
                    <p className="text-3xl font-bold text-gray-900">
                      {getMetricByPeriod(kpis?.deliveriesToday || 0, selectedPeriod).toLocaleString('pt-BR')}
                    </p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">Entregas no período</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <Truck className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lad-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Receita Total</p>
                  {kpisLoading ? (
                    <Skeleton className="h-8 w-20 mt-2" />
                  ) : (
                    <p className="text-3xl font-bold text-gray-900">
                      {CURRENCY_FORMAT.format(getMetricByPeriod(kpis?.monthlyRevenue || 0, selectedPeriod))}
                    </p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">Receita no período</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lad-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Taxa de Pontualidade</p>
                  {kpisLoading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : (
                    <p className="text-3xl font-bold text-gray-900">-</p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">Dados em desenvolvimento</p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lad-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pedidos Processados</p>
                  {ordersLoading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : (
                    <p className="text-3xl font-bold text-gray-900">
                      {getMetricByPeriod(ordersData?.total || 0, selectedPeriod).toLocaleString('pt-BR')}
                    </p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">Pedidos no período</p>
                </div>
                <div className="bg-orange-100 p-3 rounded-lg">
                  <FileText className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Available Reports */}
        <Card className="lad-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900">
              Relatórios Disponíveis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reportTypes.map((report) => {
                const Icon = report.icon;
                const isGenerating = generatingReport === report.type;
                
                return (
                  <Card key={report.type} className="border border-gray-200 hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-primary/10 rounded-lg p-3">
                          <Icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">
                            {report.title}
                          </h3>
                          <p className="text-sm text-gray-600 mb-4">
                            {report.description}
                          </p>
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="text-xs">
                              {report.format.toUpperCase()}
                            </Badge>
                            <Button
                              onClick={() => handleGenerateReport(report.type)}
                              disabled={isGenerating}
                              size="sm"
                              className="lad-button-primary"
                            >
                              {isGenerating ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                  Gerando...
                                </>
                              ) : (
                                <>
                                  <Download className="mr-2 h-4 w-4" />
                                  Gerar
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Chart Placeholders */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="lad-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Evolução de Entregas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="font-medium mb-2">Gráfico de Evolução</p>
                  <p className="text-sm">
                    Acompanhe o crescimento das entregas ao longo do tempo
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lad-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Distribuição por Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <PieChart className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="font-medium mb-2">Gráfico de Pizza</p>
                  <p className="text-sm">
                    Visualize a distribuição dos pedidos por status
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="lad-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
              <Calendar className="mr-2 h-5 w-5" />
              Como Usar os Relatórios
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">1. Selecione o Período</h3>
                <p className="text-sm text-gray-600">
                  Escolha o período que deseja analisar para obter dados mais precisos.
                </p>
              </div>
              
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">2. Escolha o Relatório</h3>
                <p className="text-sm text-gray-600">
                  Selecione o tipo de relatório que melhor atende às suas necessidades.
                </p>
              </div>
              
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Download className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">3. Baixe e Analise</h3>
                <p className="text-sm text-gray-600">
                  Clique em "Gerar" para baixar o relatório em formato Excel.
                </p>
              </div>
            </div>

            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <Activity className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Dicas para Análise</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Compare períodos diferentes para identificar tendências</li>
                    <li>• Use os relatórios para tomar decisões estratégicas</li>
                    <li>• Monitore regularmente os indicadores de performance</li>
                    <li>• Identifique oportunidades de melhoria nos processos</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
