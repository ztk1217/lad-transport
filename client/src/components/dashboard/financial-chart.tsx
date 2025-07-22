import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Search } from "lucide-react";

export default function FinancialChart() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isCustomRange, setIsCustomRange] = useState(false);

  // Set default dates (last 6 months)
  useEffect(() => {
    const today = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 6);
    
    setEndDate(today.toISOString().split('T')[0]);
    setStartDate(sixMonthsAgo.toISOString().split('T')[0]);
  }, []);

  const { data: financialData, isLoading, refetch } = useQuery({
    queryKey: ["/api/dashboard/financial-data", startDate, endDate, isCustomRange],
    queryFn: async () => {
      if (!startDate || !endDate) return null;
      
      const params = new URLSearchParams();
      params.append('startDate', startDate);
      params.append('endDate', endDate);
      params.append('isCustomRange', isCustomRange.toString());
      
      const response = await fetch(`/api/dashboard/financial-data?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch financial data');
      }
      return response.json();
    },
    enabled: !!startDate && !!endDate,
    retry: false,
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache
  });

  // Debug logs
  console.log("Financial Data:", financialData);
  console.log("Start Date:", startDate, "End Date:", endDate, "Is Custom:", isCustomRange);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Análise Financeira
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 bg-gray-200 animate-pulse rounded"></div>
        </CardContent>
      </Card>
    );
  }

  if (!financialData || financialData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Análise Financeira
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Dados financeiros em desenvolvimento</p>
            <p className="text-sm text-gray-400">Os dados serão atualizados conforme as transações são registradas</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate totals and trends
  const currentMonth = financialData[financialData.length - 1];
  const previousMonth = financialData[financialData.length - 2];
  
  const currentProfit = currentMonth?.profit || 0;
  const previousProfit = previousMonth?.profit || 0;
  const profitChange = currentProfit - previousProfit;
  const profitTrend = profitChange >= 0 ? 'up' : 'down';

  const totalRevenue = financialData.reduce((sum, item) => sum + (parseFloat(item.revenue) || 0), 0);
  const totalExpenses = financialData.reduce((sum, item) => sum + (parseFloat(item.expenses) || 0), 0);
  const totalProfit = totalRevenue - totalExpenses;

  console.log("Totals calculated:", { totalRevenue, totalExpenses, totalProfit });

  // Calculate period info
  const getPeriodInfo = () => {
    if (!startDate || !endDate) return "período selecionado";
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    
    if (diffDays === 1) return "1 dia";
    if (diffDays <= 7) return `${diffDays} dias`;
    if (diffDays <= 31) return `${diffDays} dias`;
    if (diffDays <= 365) return `${Math.ceil(diffDays / 30)} meses`;
    return `${Math.ceil(diffDays / 365)} anos`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-semibold">{`${label}`}</p>
          <p className="text-green-600">
            {`Faturamento: R$ ${payload[0]?.value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          </p>
          <p className="text-red-600">
            {`Despesas: R$ ${payload[1]?.value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          </p>
          <p className={`font-semibold ${payload[2]?.value >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {`Lucro: R$ ${payload[2]?.value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Análise Financeira
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="start-date" className="text-sm font-normal">De:</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setIsCustomRange(true);
                  console.log("Start date changed to:", e.target.value);
                }}
                className="w-auto text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="end-date" className="text-sm font-normal">Até:</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setIsCustomRange(true);
                  console.log("End date changed to:", e.target.value);
                }}
                className="w-auto text-sm"
              />
            </div>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => {
                const today = new Date();
                const sixMonthsAgo = new Date();
                sixMonthsAgo.setMonth(today.getMonth() - 6);
                setStartDate(sixMonthsAgo.toISOString().split('T')[0]);
                setEndDate(today.toISOString().split('T')[0]);
                setIsCustomRange(false);
              }}
            >
              <Calendar className="h-4 w-4 mr-1" />
              6 Meses
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-green-700">
              Receita<br />
              <span className="text-xs">total faturado no período de {getPeriodInfo()}</span>
            </div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-red-700">Despesas Total</div>
          </div>
          <div className={`text-center p-4 rounded-lg ${totalProfit >= 0 ? 'bg-blue-50' : 'bg-red-50'}`}>
            <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              R$ {totalProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className={`text-sm ${totalProfit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
              Saldo {totalProfit >= 0 ? 'Total' : '(Negativo)'}
            </div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={financialData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `R$ ${value.toLocaleString('pt-BR')}`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#10b981" 
                strokeWidth={3}
                name="Faturamento"
                dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="expenses" 
                stroke="#ef4444" 
                strokeWidth={3}
                name="Despesas"
                dot={{ fill: '#ef4444', strokeWidth: 2, r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="profit" 
                stroke="#3b82f6" 
                strokeWidth={3}
                name="Lucro"
                dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        <div className="mt-4 text-xs text-gray-500 text-center">
          * Dados baseados em pedidos entregues, fretes aprovados e despesas aprovadas
        </div>
      </CardContent>
    </Card>
  );
}