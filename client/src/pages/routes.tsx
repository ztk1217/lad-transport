import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Route as RouteIcon, Clock, DollarSign, Edit, Trash2 } from "lucide-react";
import { Route, InsertRoute, insertRouteSchema } from "@shared/schema";
import { CURRENCY_FORMAT } from "@/lib/constants";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const routeFormSchema = insertRouteSchema.extend({
  estimatedTime: z.number().min(1, "Tempo estimado deve ser maior que 0"),
});

type RouteFormData = z.infer<typeof routeFormSchema>;

export default function Routes() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

  const form = useForm<RouteFormData>({
    resolver: zodResolver(routeFormSchema),
    defaultValues: {
      name: "",
      origin: "",
      destination: "",
      distance: 0,
      estimatedTime: 0,
      tollCost: 0,
      fuelCost: 0,
      active: true,
    },
  });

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

  const { data: routes, isLoading: routesLoading, error } = useQuery({
    queryKey: ["/api/routes"],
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

  const createRouteMutation = useMutation({
    mutationFn: async (data: RouteFormData) => {
      await apiRequest("POST", "/api/routes", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setShowCreateDialog(false);
      form.reset();
      toast({
        title: "Sucesso",
        description: "Rota criada com sucesso!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Não autorizado",
          description: "Você foi desconectado. Fazendo login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Falha ao criar rota. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const updateRouteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<RouteFormData> }) => {
      await apiRequest("PUT", `/api/routes/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setEditingRoute(null);
      setShowCreateDialog(false);
      form.reset();
      toast({
        title: "Sucesso",
        description: "Rota atualizada com sucesso!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Não autorizado",
          description: "Você foi desconectado. Fazendo login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Falha ao atualizar rota. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const deleteRouteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/routes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      toast({
        title: "Sucesso",
        description: "Rota removida com sucesso!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Não autorizado",
          description: "Você foi desconectado. Fazendo login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Falha ao remover rota. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const handleSubmit = (data: RouteFormData) => {
    if (editingRoute) {
      updateRouteMutation.mutate({ id: editingRoute.id, data });
    } else {
      createRouteMutation.mutate(data);
    }
  };

  const handleEdit = (route: Route) => {
    setEditingRoute(route);
    form.reset({
      name: route.name,
      origin: route.origin,
      destination: route.destination,
      distance: Number(route.distance) || 0,
      estimatedTime: route.estimatedTime || 0,
      tollCost: Number(route.tollCost) || 0,
      fuelCost: Number(route.fuelCost) || 0,
      active: route.active ?? true,
    });
    setShowCreateDialog(true);
  };

  const handleDelete = (route: Route) => {
    if (confirm(`Tem certeza que deseja remover a rota "${route.name}"?`)) {
      deleteRouteMutation.mutate(route.id);
    }
  };

  const handleCreateNew = () => {
    setEditingRoute(null);
    form.reset();
    setShowCreateDialog(true);
  };

  const filteredRoutes = routes?.filter((route: Route) =>
    route.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    route.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
    route.destination.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Rotas" 
        subtitle="Gerencie as rotas de transporte"
        actions={
          <Button onClick={handleCreateNew} className="lad-button-primary">
            <Plus className="mr-2 h-4 w-4" />
            Nova Rota
          </Button>
        }
      />

      <div className="p-4 md:p-6">
        <Card className="lad-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Lista de Rotas
              </CardTitle>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Buscar rotas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 w-64"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {routesLoading ? (
              <div className="p-6">
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-center space-x-4">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  ))}
                </div>
              </div>
            ) : filteredRoutes.length === 0 ? (
              <div className="text-center py-12">
                <RouteIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">
                  {searchQuery ? "Nenhuma rota encontrada" : "Nenhuma rota cadastrada"}
                </p>
                <p className="text-gray-400 text-sm mb-4">
                  {searchQuery 
                    ? "Tente ajustar os termos de busca" 
                    : "Comece criando sua primeira rota de transporte"
                  }
                </p>
                {!searchQuery && (
                  <Button onClick={handleCreateNew} className="lad-button-primary">
                    <Plus className="mr-2 h-4 w-4" />
                    Criar Primeira Rota
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="lad-table-header">Nome da Rota</TableHead>
                      <TableHead className="lad-table-header">Origem → Destino</TableHead>
                      <TableHead className="lad-table-header">Distância</TableHead>
                      <TableHead className="lad-table-header">Tempo Estimado</TableHead>
                      <TableHead className="lad-table-header">Custo Pedágio</TableHead>
                      <TableHead className="lad-table-header">Custo Combustível</TableHead>
                      <TableHead className="lad-table-header">Status</TableHead>
                      <TableHead className="lad-table-header">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRoutes.map((route: Route) => (
                      <TableRow key={route.id} className="hover:bg-gray-50">
                        <TableCell className="lad-table-cell font-medium">
                          {route.name}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          {route.origin} → {route.destination}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          {route.distance ? `${Number(route.distance).toFixed(1)} km` : 'N/A'}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          {route.estimatedTime ? `${Math.floor(route.estimatedTime / 60)}h ${route.estimatedTime % 60}min` : 'N/A'}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          {route.tollCost ? CURRENCY_FORMAT.format(Number(route.tollCost)) : 'N/A'}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          {route.fuelCost ? CURRENCY_FORMAT.format(Number(route.fuelCost)) : 'N/A'}
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          <Badge className={route.active ? "lad-status-delivered" : "lad-status-cancelled"}>
                            {route.active ? "Ativa" : "Inativa"}
                          </Badge>
                        </TableCell>
                        <TableCell className="lad-table-cell">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(route)}
                              className="text-primary hover:text-primary/80"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(route)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Route Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingRoute ? "Editar Rota" : "Nova Rota"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Rota</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: SP-RJ Via Dutra" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="distance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Distância (km)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.1"
                          placeholder="450.5"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="origin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origem</FormLabel>
                      <FormControl>
                        <Input placeholder="São Paulo, SP" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="destination"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destino</FormLabel>
                      <FormControl>
                        <Input placeholder="Rio de Janeiro, RJ" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="estimatedTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tempo Estimado (minutos)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          placeholder="360"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tollCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Custo Pedágio (R$)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="85.50"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fuelCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Custo Combustível (R$)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="120.00"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCreateDialog(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="lad-button-primary"
                  disabled={createRouteMutation.isPending || updateRouteMutation.isPending}
                >
                  {editingRoute ? "Atualizar" : "Criar"} Rota
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
