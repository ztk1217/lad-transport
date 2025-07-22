import { useState } from "react";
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Upload, Check, FileSpreadsheet, DollarSign, Trash2, Shield } from "lucide-react";
import { FreightPriceTable, insertFreightPriceTableSchema } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const tableFormSchema = insertFreightPriceTableSchema;
type TableFormData = z.infer<typeof tableFormSchema>;

export default function FreightPrices() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [selectedTable, setSelectedTable] = useState<FreightPriceTable | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<FreightPriceTable | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

  const form = useForm<TableFormData>({
    resolver: zodResolver(tableFormSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: false,
    },
  });

  const { data: tables, isLoading: tablesLoading } = useQuery({
    queryKey: ["/api/freight-price-tables"],
    retry: false,
  });

  const createTableMutation = useMutation({
    mutationFn: async (data: TableFormData) => {
      await apiRequest("POST", "/api/freight-price-tables", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freight-price-tables"] });
      setShowCreateDialog(false);
      form.reset();
      toast({
        title: "Sucesso",
        description: "Tabela de preços criada com sucesso",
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
        description: "Falha ao criar tabela de preços",
        variant: "destructive",
      });
    },
  });

  const activateTableMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/freight-price-tables/${id}/activate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freight-price-tables"] });
      toast({
        title: "Sucesso",
        description: "Tabela de preços ativada com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao ativar tabela de preços",
        variant: "destructive",
      });
    },
  });

  const importPricesMutation = useMutation({
    mutationFn: async ({ tableId, file }: { tableId: number; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch(`/api/freight-price-tables/${tableId}/import`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/freight-price-tables"] });
      setShowImportDialog(false);
      setImportFile(null);
      setSelectedTable(null);
      toast({
        title: "Sucesso",
        description: data.message,
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao importar preços: " + error.message,
        variant: "destructive",
      });
    },
  });

  const deleteTableMutation = useMutation({
    mutationFn: async ({ tableId, adminPassword }: { tableId: number; adminPassword: string }) => {
      await apiRequest("DELETE", `/api/freight-price-tables/${tableId}`, { adminPassword });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freight-price-tables"] });
      setShowDeleteDialog(false);
      setTableToDelete(null);
      setAdminPassword("");
      toast({
        title: "Sucesso",
        description: "Tabela de preços excluída com sucesso",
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
        description: "Falha ao excluir tabela: " + (error as Error).message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: TableFormData) => {
    createTableMutation.mutate(data);
  };

  const handleActivateTable = (table: FreightPriceTable) => {
    activateTableMutation.mutate(table.id);
  };

  const handleImportPrices = (table: FreightPriceTable) => {
    setSelectedTable(table);
    setShowImportDialog(true);
  };

  const handleFileImport = () => {
    if (!selectedTable || !importFile) return;
    importPricesMutation.mutate({ tableId: selectedTable.id, file: importFile });
  };

  const handleDeleteTable = (table: FreightPriceTable) => {
    setTableToDelete(table);
    setShowDeleteDialog(true);
  };

  const confirmDeleteTable = () => {
    if (!tableToDelete || !adminPassword) return;
    deleteTableMutation.mutate({ 
      tableId: tableToDelete.id, 
      adminPassword 
    });
  };

  if (!isAuthenticated && !isLoading) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <Header
        title="Tabelas de Preços de Frete"
        subtitle="Gerencie as tabelas de preços por quilometragem e tipo de veículo"
        actions={
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Tabela
          </Button>
        }
      />

      {/* Tables List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Tabelas de Preços
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tablesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !tables || tables.length === 0 ? (
            <div className="text-center py-12">
              <FileSpreadsheet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">Nenhuma tabela de preços cadastrada</p>
              <p className="text-gray-400 text-sm mb-4">Crie uma tabela para gerenciar os preços de frete</p>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeira Tabela
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criada em</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tables.map((table: FreightPriceTable) => (
                  <TableRow key={table.id}>
                    <TableCell className="font-medium">{table.name}</TableCell>
                    <TableCell>{table.description}</TableCell>
                    <TableCell>
                      {table.isActive ? (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          <Check className="h-3 w-3 mr-1" />
                          Ativa
                        </Badge>
                      ) : (
                        <Badge variant="outline">Inativa</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(table.createdAt).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        {!table.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleActivateTable(table)}
                            disabled={activateTableMutation.isPending}
                          >
                            Ativar
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleImportPrices(table)}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Importar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteTable(table)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Table Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Tabela de Preços</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da Tabela</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Tabela Janeiro 2025" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Descrição da tabela de preços..." 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={createTableMutation.isPending}>
                  {createTableMutation.isPending ? "Criando..." : "Criar Tabela"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Import Prices Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Importar Preços - {selectedTable?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Arquivo Excel (.xlsx, .xls)
              </label>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              />
              <p className="text-sm text-gray-500 mt-2">
                O arquivo deve conter as colunas: Faixa (km), Truck (R$/km), Carreta 22 (R$/km), Carreta 27 (R$/km)
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowImportDialog(false);
                  setImportFile(null);
                  setSelectedTable(null);
                }}
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleFileImport}
                disabled={!importFile || importPricesMutation.isPending}
              >
                {importPricesMutation.isPending ? "Importando..." : "Importar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-red-600" />
              Confirmar Exclusão - Senha Necessária
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                Você está prestes a excluir a tabela de preços:{" "}
                <span className="font-semibold">{tableToDelete?.name}</span>
              </p>
              <p className="text-red-600 font-medium">
                Esta ação não pode ser desfeita. Todos os preços desta tabela serão perdidos permanentemente.
              </p>
              <div className="pt-2">
                <label className="block text-sm font-medium mb-2">
                  Senha de Administrador:
                </label>
                <Input
                  type="password"
                  placeholder="Digite a senha de administrador"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full"
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={() => {
                setShowDeleteDialog(false);
                setTableToDelete(null);
                setAdminPassword("");
              }}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteTable}
              disabled={!adminPassword || deleteTableMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteTableMutation.isPending ? "Excluindo..." : "Confirmar Exclusão"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}