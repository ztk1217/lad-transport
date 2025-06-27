import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  X, 
  MapPin, 
  Clock, 
  CheckCircle, 
  Truck, 
  User, 
  Car, 
  Phone,
  Mail,
  Calendar,
  AlertCircle
} from "lucide-react";
import { OrderWithRelations, TrackingEvent } from "@shared/schema";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, CURRENCY_FORMAT, DATETIME_FORMAT } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface TrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderWithRelations;
}

export default function TrackingModal({ isOpen, onClose, order }: TrackingModalProps) {
  const { data: trackingEvents, isLoading: trackingLoading } = useQuery({
    queryKey: ["/api/tracking", order.id],
    enabled: isOpen && !!order.id,
    retry: false,
  });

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

  const getTrackingEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'pickup':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'transit':
        return <Truck className="h-4 w-4 text-blue-600" />;
      case 'delivery':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'delay':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <MapPin className="h-4 w-4 text-gray-400" />;
    }
  };

  // Mock tracking events if none are loaded
  const mockTrackingEvents: TrackingEvent[] = [
    {
      id: 1,
      orderId: order.id,
      eventType: 'pickup',
      description: 'Mercadoria coletada',
      location: order.originCity && order.originState ? `${order.originCity}, ${order.originState}` : 'Origem',
      latitude: null,
      longitude: null,
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      createdAt: new Date(),
    },
    {
      id: 2,
      orderId: order.id,
      eventType: 'transit',
      description: 'Em trânsito',
      location: 'BR-050, km 120',
      latitude: null,
      longitude: null,
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      createdAt: new Date(),
    }
  ];

  const events = trackingEvents && trackingEvents.length > 0 ? trackingEvents : mockTrackingEvents;
  const estimatedDelivery = order.estimatedDelivery ? new Date(order.estimatedDelivery) : new Date(Date.now() + 4 * 60 * 60 * 1000);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Rastreamento - {order.orderNumber}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Details */}
          <div className="space-y-6">
            {/* Basic Order Info */}
            <Card className="lad-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Detalhes do Pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">ID do Pedido</p>
                    <p className="font-medium text-gray-900">{order.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    {getStatusBadge(order.status || 'pending')}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Cliente</p>
                    <p className="font-medium text-gray-900">{order.customer?.name || 'Não informado'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Valor</p>
                    <p className="font-medium text-gray-900">
                      {order.value ? CURRENCY_FORMAT.format(Number(order.value)) : 'N/A'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Rota</p>
                  <p className="font-medium text-gray-900">
                    {order.originCity && order.originState 
                      ? `${order.originCity}, ${order.originState}`
                      : 'Origem não informada'
                    } → {' '}
                    {order.destinationCity && order.destinationState
                      ? `${order.destinationCity}, ${order.destinationState}`
                      : 'Destino não informado'
                    }
                  </p>
                </div>

                {order.distance && (
                  <div>
                    <p className="text-sm text-gray-600">Distância</p>
                    <p className="font-medium text-gray-900">{Number(order.distance).toFixed(1)} km</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Driver and Vehicle Info */}
            <Card className="lad-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Responsável pela Entrega
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {order.driver ? (
                  <div className="flex items-start space-x-4">
                    <div className="bg-blue-100 rounded-full p-3">
                      <User className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{order.driver.name}</h4>
                      <div className="mt-2 space-y-1 text-sm text-gray-600">
                        {order.driver.phone && (
                          <div className="flex items-center">
                            <Phone className="h-3 w-3 mr-2" />
                            {order.driver.phone}
                          </div>
                        )}
                        {order.driver.email && (
                          <div className="flex items-center">
                            <Mail className="h-3 w-3 mr-2" />
                            {order.driver.email}
                          </div>
                        )}
                        {order.driver.licenseNumber && (
                          <div className="flex items-center">
                            <span className="text-xs">CNH: {order.driver.licenseNumber}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <User className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p>Motorista não atribuído</p>
                  </div>
                )}

                {order.vehicle ? (
                  <div className="flex items-start space-x-4 pt-4 border-t border-gray-200">
                    <div className="bg-green-100 rounded-full p-3">
                      <Car className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {order.vehicle.brand && order.vehicle.model 
                          ? `${order.vehicle.brand} ${order.vehicle.model}`
                          : 'Veículo'
                        }
                      </h4>
                      <div className="mt-2 space-y-1 text-sm text-gray-600">
                        <div><strong>Placa:</strong> {order.vehicle.licensePlate}</div>
                        {order.vehicle.year && <div><strong>Ano:</strong> {order.vehicle.year}</div>}
                        {order.vehicle.capacity && (
                          <div><strong>Capacidade:</strong> {Number(order.vehicle.capacity).toLocaleString('pt-BR')} kg</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500 border-t border-gray-200">
                    <Car className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p>Veículo não atribuído</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card className="lad-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Histórico de Movimentação
                </CardTitle>
              </CardHeader>
              <CardContent>
                {trackingLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="flex items-start space-x-4">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                          <Skeleton className="h-3 w-28" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {events.map((event, index) => (
                      <div key={event.id} className="flex items-start space-x-4">
                        <div className="bg-white rounded-full p-2 border-2 border-gray-200">
                          {getTrackingEventIcon(event.eventType)}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{event.description}</h4>
                          <p className="text-sm text-gray-600">{event.location}</p>
                          <p className="text-xs text-gray-500">
                            {DATETIME_FORMAT.format(new Date(event.timestamp))}
                          </p>
                        </div>
                      </div>
                    ))}
                    
                    {/* Future delivery event */}
                    {order.status !== 'delivered' && (
                      <div className="flex items-start space-x-4 opacity-50">
                        <div className="bg-white rounded-full p-2 border-2 border-dashed border-gray-300">
                          <MapPin className="h-4 w-4 text-gray-400" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-500">Entrega prevista</h4>
                          <p className="text-sm text-gray-500">
                            {order.destinationCity && order.destinationState
                              ? `${order.destinationCity}, ${order.destinationState}`
                              : 'Destino'
                            }
                          </p>
                          <p className="text-xs text-gray-400">
                            {DATETIME_FORMAT.format(estimatedDelivery)} (previsto)
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Map and Status */}
          <div className="space-y-6">
            {/* Map Placeholder */}
            <Card className="lad-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Localização Atual
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-100 rounded-lg h-80 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <MapPin className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                    <p className="font-medium mb-2">Mapa de Rastreamento</p>
                    <p className="text-sm mb-4">
                      Integração com serviços de mapas será implementada aqui
                    </p>
                    
                    {events.length > 0 && (
                      <div className="text-sm bg-white rounded-lg p-4 inline-block">
                        <p><strong>Última posição conhecida:</strong></p>
                        <p className="text-gray-600">{events[0].location}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Atualizado: {DATETIME_FORMAT.format(new Date(events[0].timestamp))}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Delivery Estimate */}
            <Card className="lad-card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
                  <Calendar className="mr-2 h-5 w-5" />
                  Previsão de Entrega
                </CardTitle>
              </CardHeader>
              <CardContent>
                {order.status === 'delivered' ? (
                  <div className="text-center py-4">
                    <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
                    <p className="font-medium text-green-900 mb-1">Entrega Concluída</p>
                    {order.actualDelivery && (
                      <p className="text-sm text-gray-600">
                        Entregue em: {DATETIME_FORMAT.format(new Date(order.actualDelivery))}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">
                        {Math.ceil((estimatedDelivery.getTime() - Date.now()) / (1000 * 60 * 60))}h
                      </div>
                      <p className="text-sm text-gray-600">Tempo estimado restante</p>
                    </div>
                    
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <h4 className="text-sm font-medium text-blue-900 mb-1">
                            Previsão de Chegada
                          </h4>
                          <p className="text-sm text-blue-800">
                            <strong>{DATETIME_FORMAT.format(estimatedDelivery)}</strong>
                          </p>
                          <p className="text-xs text-blue-700 mt-1">
                            * Previsão sujeita a alterações devido ao trânsito e condições da estrada
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Additional Info */}
            {order.notes && (
              <Card className="lad-card">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    Observações
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{order.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
