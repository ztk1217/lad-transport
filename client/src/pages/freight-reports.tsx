import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, FileDown, Filter, MapPin, DollarSign } from "lucide-react";
import { FreightWithRelations } from "@shared/schema";
import { CURRENCY_FORMAT, DATE_FORMAT } from "@/lib/constants";

const STATUS_OPTIONS = [
  { value: "all", label: "Todos os Status" },
  { value: "pending", label: "Pendentes" },
  { value: "approved", label: "Aprovados" },
  { value: "rejected", label: "Rejeitados" },
  { value: "completed", label: "Concluídos" },
];

export default function FreightReports() {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedStatus, setSelectedStatus] = useState("all");
  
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

  const { data: freights, isLoading: freightsLoading, error } = useQuery({
    queryKey: ["/api/freights/reports", startDate, endDate, selectedStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate,
        endDate,
        ...(selectedStatus !== "all" && { status: selectedStatus })
      });
      
      const response = await fetch(`/api/freights/reports?${params}`);
      if (!response.ok) {
        throw new Error(`${response.status}: ${await response.text()}`);
      }
      return response.json();
    },
    enabled: !!startDate && !!endDate,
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

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pendente", className: "bg-yellow-100 text-yellow-800" },
      approved: { label: "Aprovado", className: "bg-green-100 text-green-800" },
      rejected: { label: "Rejeitado", className: "bg-red-100 text-red-800" },
      completed: { label: "Concluído", className: "bg-emerald-100 text-emerald-800" },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    
    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const calculateSummary = () => {
    if (!freights || !Array.isArray(freights) || freights.length === 0) return null;

    const totalFreights = freights.length;
    const totalValue = freights.reduce((sum: number, freight: FreightWithRelations) => sum + parseFloat(freight.totalValue || '0'), 0);
    const totalKilometers = freights.reduce((sum: number, freight: FreightWithRelations) => sum + freight.kilometers, 0);
    const avgPricePerKm = totalKilometers > 0 ? totalValue / totalKilometers : 0;

    const statusCounts = freights.reduce((acc: Record<string, number>, freight: FreightWithRelations) => {
      acc[freight.status] = (acc[freight.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalFreights,
      totalValue,
      totalKilometers,
      avgPricePerKm,
      statusCounts,
    };
  };

  const handleExport = async () => {
    if (!startDate || !endDate) {
      toast({
        title: "Erro",
        description: "Selecione as datas de início e fim antes de exportar.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/export/freight-reports?startDate=${startDate}&endDate=${endDate}${selectedStatus !== "all" ? `&status=${selectedStatus}` : ''}`, {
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
      a.download = `relatorio_fretes_${startDate}_${endDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Sucesso",
        description: "Relatório de fretes exportado com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao exportar relatório. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const summary = calculateSummary();

  if (!isAuthenticated && !isLoading) {
    return null;
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <Header
        title="Relatórios de Fretes"
        subtitle="Análise detalhada de fretes por período e status"
        actions={
          <Button onClick={handleExport} disabled={!startDate || !endDate}>
            <FileDown className="h-4 w-4 mr-2" />
            Exportar Excel
          </Button>
        }
      />

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Pesquisa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Data Inicial
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Data Final
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Status
              </label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button 
                onClick={() => {
                  // Force refetch with current filters
                }}
                className="w-full"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Buscar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total de Fretes</p>
                  <p className="text-3xl font-bold text-gray-900">{summary.totalFreights}</p>
                  <p className="text-sm text-gray-500 mt-1">No período selecionado</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Valor Total</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {CURRENCY_FORMAT.format(summary.totalValue)}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">Receita bruta</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Km</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {summary.totalKilometers.toLocaleString('pt-BR')}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">Quilômetros rodados</p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <MapPin className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Preço Médio/Km</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {CURRENCY_FORMAT.format(summary.avgPricePerKm)}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">Média do período</p>
                </div>
                <div className="bg-orange-100 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Freights Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhes dos Fretes</CardTitle>
        </CardHeader>
        <CardContent>
          {freightsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : freights && Array.isArray(freights) && freights.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Frete</TableHead>
                  <TableHead>Motorista</TableHead>
                  <TableHead>Veículo</TableHead>
                  <TableHead>Rota</TableHead>
                  <TableHead>Km</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(freights as FreightWithRelations[]).map((freight: FreightWithRelations) => (
                  <TableRow key={freight.id}>
                    <TableCell className="font-medium">{freight.freightNumber}</TableCell>
                    <TableCell>{freight.driver?.name || "-"}</TableCell>
                    <TableCell>{freight.vehicle?.licensePlate || "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <MapPin className="h-3 w-3" />
                        {freight.origin} → {freight.destination}
                      </div>
                    </TableCell>
                    <TableCell>{freight.kilometers} km</TableCell>
                    <TableCell className="font-medium">
                      {CURRENCY_FORMAT.format(parseFloat(freight.totalValue || '0'))}
                    </TableCell>
                    <TableCell>{getStatusBadge(freight.status)}</TableCell>
                    <TableCell>
                      {freight.freightDate ? DATE_FORMAT.format(new Date(freight.freightDate.toString())) : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum frete encontrado</h3>
              <p className="mt-1 text-sm text-gray-500">
                Não há fretes no período selecionado com os filtros aplicados.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}