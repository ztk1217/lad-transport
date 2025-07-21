import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/header";
import TrackingModal from "@/components/tracking/tracking-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Clock, CheckCircle, Truck } from "lucide-react";
import { OrderWithRelations } from "@shared/schema";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function Tracking() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderWithRelations | null>(null);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Parse URL params for direct order tracking
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('order');
    if (orderId) {
      setSearchQuery(orderId);
    }
  }, []);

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

  const { data: ordersData, isLoading: ordersLoading, error } = useQuery({
    queryKey: ["/api/orders", { search: searchQuery, status: "in_transit" }],
    enabled: !!searchQuery || isAuthenticated,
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

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Busca inválida",
        description: "Digite um número de pedido ou ID para rastrear",
        variant: "destructive",
      });
      return;
    }
  };

  const handleTrackOrder = (order: OrderWithRelations) => {
    setSelectedOrder(order);
    setShowTrackingModal(true);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'in_transit':
        return <Truck className="h-4 w-4" />;
      case 'delivered':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const colorClass = ORDER_STATUS_COLORS[status as keyof typeof ORDER_STATUS_COLORS] || 'bg-gray-100 text-gray-800';
    const label = ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] || status;
    
    return (
      <Badge className={cn("text-xs font-medium border flex items-center gap-1", colorClass)}>
        {getStatusIcon(status)}
        {label}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Rastreamento" 
        subtitle="Acompanhe seus envios em tempo real"
      />

      <div className="p-4 md:p-6">
        {/* Search Section */}
        <Card className="lad-card mb-8">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900">
              Rastrear Envio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Input
                  type="text"
                  placeholder="Digite o número do pedido (ex: LAD-2024-001)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10 pr-4"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
              <Button onClick={handleSearch} className="lad-button-primary">
                <Search className="mr-2 h-4 w-4" />
                Rastrear
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {searchQuery && (
          <Card className="lad-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Resultados da Busca
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-5 w-32" />
                          <Skeleton className="h-4 w-48" />
                          <Skeleton className="h-4 w-40" />
                        </div>
                        <div className="space-y-2">
                          <Skeleton className="h-6 w-20" />
                          <Skeleton className="h-8 w-24" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : ordersData?.orders && ordersData.orders.length > 0 ? (
                <div className="space-y-4">
                  {ordersData.orders.map((order) => (
                    <div key={order.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-lg text-gray-900">
                              {order.orderNumber}
                            </h3>
                            {getStatusBadge(order.status || 'pending')}
                          </div>
                          <p className="text-gray-600 mb-1">
                            <strong>Cliente:</strong> {order.customer?.name || 'Não informado'}
                          </p>
                          <p className="text-gray-600 mb-1">
                            <strong>Rota:</strong> {' '}
                            {order.originCity && order.originState 
                              ? `${order.originCity}, ${order.originState}`
                              : 'Origem não informada'
                            } → {' '}
                            {order.destinationCity && order.destinationState
                              ? `${order.destinationCity}, ${order.destinationState}`
                              : 'Destino não informado'
                            }
                          </p>
                          <p className="text-gray-600">
                            <strong>Motorista:</strong> {order.driver?.name || 'Não atribuído'}
                          </p>
                        </div>
                        <div className="text-right">
                          <Button 
                            onClick={() => handleTrackOrder(order)}
                            className="lad-button-primary"
                          >
                            <MapPin className="mr-2 h-4 w-4" />
                            Ver Detalhes
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg mb-2">Nenhum pedido encontrado</p>
                  <p className="text-gray-400 text-sm">
                    Verifique o número do pedido e tente novamente
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        {!searchQuery && (
          <Card className="lad-card">
            <CardContent className="text-center py-12">
              <Search className="h-16 w-16 text-gray-400 mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Rastreamento de Envios
              </h3>
              <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                Digite o número do pedido no campo acima para acompanhar o status 
                e localização do seu envio em tempo real. Você receberá informações 
                detalhadas sobre a rota, motorista e previsão de entrega.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
                <div className="text-center">
                  <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                    <Search className="h-6 w-6 text-blue-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 mb-1">1. Buscar</h4>
                  <p className="text-sm text-gray-600">Digite o número do pedido</p>
                </div>
                <div className="text-center">
                  <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                    <MapPin className="h-6 w-6 text-blue-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 mb-1">2. Localizar</h4>
                  <p className="text-sm text-gray-600">Veja a localização atual</p>
                </div>
                <div className="text-center">
                  <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="h-6 w-6 text-blue-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 mb-1">3. Acompanhar</h4>
                  <p className="text-sm text-gray-600">Monitore até a entrega</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tracking Modal */}
      {selectedOrder && (
        <TrackingModal
          isOpen={showTrackingModal}
          onClose={() => {
            setShowTrackingModal(false);
            setSelectedOrder(null);
          }}
          order={selectedOrder}
        />
      )}
    </div>
  );
}
