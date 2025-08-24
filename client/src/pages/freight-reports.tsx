import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Download, 
  Users, 
  Building2, 
  Calendar,
  DollarSign,
  Receipt
} from "lucide-react";
import { Driver } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function FreightReports() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedDriver, setSelectedDriver] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  const { data: drivers } = useQuery({
    queryKey: ["/api/drivers"],
    retry: false,
  });

  const generateDriverReport = async () => {
    if (!selectedDriver || !startDate || !endDate) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione o motorista e o período para gerar o relatório",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(`/api/reports/driver-settlement/${selectedDriver}?startDate=${startDate}&endDate=${endDate}`);
      
      if (!response.ok) {
        throw new Error('Erro ao gerar relatório');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `acerto-motorista-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Relatório gerado com sucesso",
        description: "O arquivo PDF foi baixado automaticamente",
      });
    } catch (error) {
      toast({
        title: "Erro ao gerar relatório",
        description: "Tente novamente em alguns instantes",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateCompanyReport = async () => {
    if (!startDate || !endDate) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione o período para gerar o relatório",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(`/api/reports/company-financial?startDate=${startDate}&endDate=${endDate}`);
      
      if (!response.ok) {
        throw new Error('Erro ao gerar relatório');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `relatorio-gerencial-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Relatório gerado com sucesso",
        description: "O arquivo PDF foi baixado automaticamente",
      });
    } catch (error) {
      toast({
        title: "Erro ao gerar relatório",
        description: "Tente novamente em alguns instantes",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isAuthenticated && !isLoading) {
    return null;
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <Header
        title="Relatórios de Fretes"
        subtitle="Gere relatórios PDF para acerto de motoristas e controle financeiro"
        actions={null}
      />

      <Tabs defaultValue="driver" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="driver" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Acerto de Motorista
          </TabsTrigger>
          <TabsTrigger value="company" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Relatório Gerencial
          </TabsTrigger>
        </TabsList>

        <TabsContent value="driver" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Relatório de Acerto de Motorista
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                  O que inclui este relatório:
                </h4>
                <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                  <li>• <strong>Créditos:</strong> Todos os fretes aprovados do motorista no período</li>
                  <li>• <strong>Débitos:</strong> Todas as despesas registradas nos fretes (combustível, pedágio, etc.)</li>
                  <li>• <strong>Valor Líquido:</strong> Diferença entre créditos e débitos</li>
                  <li>• <strong>Controle de Notas:</strong> Identificação de fretes com/sem nota fiscal</li>
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Motorista</label>
                  <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o motorista" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers?.map((driver: Driver) => (
                        <SelectItem key={driver.id} value={driver.id.toString()}>
                          {driver.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Data Inicial</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Data Final</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                onClick={generateDriverReport}
                disabled={isGenerating || !selectedDriver || !startDate || !endDate}
                className="w-full md:w-auto"
              >
                <Download className="h-4 w-4 mr-2" />
                {isGenerating ? "Gerando..." : "Gerar Relatório PDF"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="company" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Relatório Financeiro Gerencial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">
                  O que inclui este relatório:
                </h4>
                <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                  <li>• <strong>Receitas:</strong> Total de fretes aprovados por tipo (JBS e Gado Magro)</li>
                  <li>• <strong>Despesas:</strong> Total de despesas organizadas por categoria</li>
                  <li>• <strong>Lucro Líquido:</strong> Resultado financeiro do período</li>
                  <li>• <strong>Análise:</strong> Comparativo de performance por tipo de frete</li>
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Data Inicial</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Data Final</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                onClick={generateCompanyReport}
                disabled={isGenerating || !startDate || !endDate}
                className="w-full md:w-auto"
              >
                <Download className="h-4 w-4 mr-2" />
                {isGenerating ? "Gerando..." : "Gerar Relatório PDF"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Períodos Pré-definidos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              variant="outline"
              onClick={() => {
                const today = new Date();
                const sevenDaysAgo = new Date(today);
                sevenDaysAgo.setDate(today.getDate() - 7);
                setStartDate(sevenDaysAgo.toISOString().split('T')[0]);
                setEndDate(today.toISOString().split('T')[0]);
              }}
            >
              Últimos 7 dias
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const today = new Date();
                const thirtyDaysAgo = new Date(today);
                thirtyDaysAgo.setDate(today.getDate() - 30);
                setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
                setEndDate(today.toISOString().split('T')[0]);
              }}
            >
              Últimos 30 dias
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const today = new Date();
                const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                setStartDate(firstDayOfMonth.toISOString().split('T')[0]);
                setEndDate(today.toISOString().split('T')[0]);
              }}
            >
              Mês atual
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const today = new Date();
                const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                const lastDayOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                setStartDate(lastMonth.toISOString().split('T')[0]);
                setEndDate(lastDayOfLastMonth.toISOString().split('T')[0]);
              }}
            >
              Mês passado
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}