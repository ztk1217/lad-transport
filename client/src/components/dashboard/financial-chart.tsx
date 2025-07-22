import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export default function FinancialChart() {
  const { data: financialData, isLoading } = useQuery({
    queryKey: ["/api/dashboard/financial-data"],
    retry: false,
  });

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

  const totalRevenue = financialData.reduce((sum, item) => sum + (item.revenue || 0), 0);
  const totalExpenses = financialData.reduce((sum, item) => sum + (item.expenses || 0), 0);
  const totalProfit = totalRevenue - totalExpenses;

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
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Análise Financeira - Últimos 6 Meses
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              {profitTrend === 'up' ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              <span className={profitTrend === 'up' ? 'text-green-600' : 'text-red-600'}>
                {profitTrend === 'up' ? '+' : ''}R$ {profitChange.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-green-700">Faturamento Total</div>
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
              Lucro {totalProfit >= 0 ? 'Total' : '(Prejuízo)'}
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