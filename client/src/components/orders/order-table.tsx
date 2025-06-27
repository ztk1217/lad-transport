import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, MapPin, Edit } from "lucide-react";
import { OrderWithRelations } from "@shared/schema";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, CURRENCY_FORMAT, DATE_FORMAT } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface OrderTableProps {
  orders: OrderWithRelations[];
  isLoading?: boolean;
  showPagination?: boolean;
  limit?: number;
  onView?: (order: OrderWithRelations) => void;
  onTrack?: (order: OrderWithRelations) => void;
  onEdit?: (order: OrderWithRelations) => void;
}

export default function OrderTable({
  orders,
  isLoading = false,
  showPagination = true,
  limit,
  onView,
  onTrack,
  onEdit,
}: OrderTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: limit || 5 }).map((_, index) => (
          <div key={index} className="flex items-center space-x-4 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">Nenhum pedido encontrado</p>
        <p className="text-gray-400 text-sm mt-2">
          Os pedidos aparecerão aqui quando forem criados
        </p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const colorClass = ORDER_STATUS_COLORS[status as keyof typeof ORDER_STATUS_COLORS] || 'bg-gray-100 text-gray-800';
    const label = ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] || status;
    
    return (
      <Badge className={cn("text-xs font-medium border", colorClass)}>
        {label}
      </Badge>
    );
  };

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="lad-table-header">Pedido ID</TableHead>
            <TableHead className="lad-table-header">Cliente</TableHead>
            <TableHead className="lad-table-header">Origem → Destino</TableHead>
            <TableHead className="lad-table-header">Status</TableHead>
            <TableHead className="lad-table-header">Motorista</TableHead>
            <TableHead className="lad-table-header">Valor</TableHead>
            <TableHead className="lad-table-header">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id} className="hover:bg-gray-50">
              <TableCell className="lad-table-cell font-medium">
                {order.orderNumber}
              </TableCell>
              <TableCell className="lad-table-cell">
                {order.customer?.name || 'Cliente não informado'}
              </TableCell>
              <TableCell className="lad-table-cell text-gray-500">
                {order.originCity && order.originState 
                  ? `${order.originCity}, ${order.originState}`
                  : 'Origem não informada'
                } → {' '}
                {order.destinationCity && order.destinationState
                  ? `${order.destinationCity}, ${order.destinationState}`
                  : 'Destino não informado'
                }
              </TableCell>
              <TableCell className="lad-table-cell">
                {getStatusBadge(order.status || 'pending')}
              </TableCell>
              <TableCell className="lad-table-cell">
                {order.driver?.name || 'Não atribuído'}
              </TableCell>
              <TableCell className="lad-table-cell">
                {order.value ? CURRENCY_FORMAT.format(Number(order.value)) : 'N/A'}
              </TableCell>
              <TableCell className="lad-table-cell">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onView?.(order)}
                    className="text-primary hover:text-primary/80"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onTrack?.(order)}
                    className="text-green-600 hover:text-green-700"
                  >
                    <MapPin className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit?.(order)}
                    className="text-gray-600 hover:text-gray-700"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
