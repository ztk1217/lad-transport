import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, 
  Search, 
  FileDown, 
  Building2,
  DollarSign,
  Calendar,
  Filter,
  Trash2,
  Receipt,
  Fuel,
  Settings,
  Banknote,
  Check,
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/layout/header";
import AdminPasswordDialog from "@/components/ui/admin-password-dialog";
import type { Supplier, Expense, ExpenseWithSupplier } from "@shared/schema";

// Form schemas
const supplierFormSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  document: z.string().optional(),
  type: z.string().min(1, "Tipo é obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
});

const expenseFormSchema = z.object({
  supplierId: z.coerce.number().min(1, "Fornecedor é obrigatório"),
  description: z.string().min(1, "Descrição é obrigatória"),
  amount: z.coerce.number().min(0.01, "Valor deve ser maior que zero"),
  category: z.string().min(1, "Categoria é obrigatória"),
  expenseDate: z.string().min(1, "Data da despesa é obrigatória"),
  paymentDate: z.string().optional().transform(val => val === "" ? undefined : val),
  status: z.string().default("pending"),
  invoiceNumber: z.string().optional().transform(val => val === "" ? undefined : val),
  notes: z.string().optional().transform(val => val === "" ? undefined : val),
});

type SupplierFormData = z.infer<typeof supplierFormSchema>;
type ExpenseFormData = z.infer<typeof expenseFormSchema>;

const SUPPLIER_TYPES = [
  { value: "posto", label: "Posto de Gasolina" },
  { value: "oficina", label: "Oficina Mecânica" },
  { value: "pedagio", label: "Pedágio" },
  { value: "manutencao", label: "Manutenção" },
  { value: "seguro", label: "Seguro" },
  { value: "outros", label: "Outros" },
];

const EXPENSE_CATEGORIES = [
  { value: "combustivel", label: "Combustível" },
  { value: "manutencao", label: "Manutenção" },
  { value: "pedagio", label: "Pedágio" },
  { value: "seguro", label: "Seguro" },
  { value: "documentacao", label: "Documentação" },
  { value: "multas", label: "Multas" },
  { value: "outros", label: "Outros" },
];

export default function Expenses() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateSupplierDialog, setShowCreateSupplierDialog] = useState(false);
  const [showCreateExpenseDialog, setShowCreateExpenseDialog] = useState(false);
  const [adminDialog, setAdminDialog] = useState<{
    open: boolean;
    action: 'approve' | 'reject' | 'delete' | null;
    expenseId: number | null;
  }>({ open: false, action: null, expenseId: null });
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

  const supplierForm = useForm<SupplierFormData>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: "",
      document: "",
      type: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
    },
  });

  const expenseForm = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      supplierId: 0,
      description: "",
      amount: 0,
      category: "",
      expenseDate: new Date().toISOString().split('T')[0],
      paymentDate: undefined,
      status: "pending",
      invoiceNumber: "",
      notes: "",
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

  const { data: expensesData, isLoading: expensesLoading, error } = useQuery({
    queryKey: ["/api/expenses", { search: searchQuery, category: selectedCategory, status: selectedStatus }],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: "50",
        offset: "0",
      });
      
      if (searchQuery) params.append("search", searchQuery);
      if (selectedCategory && selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedStatus && selectedStatus !== "all") params.append("status", selectedStatus);
      
      const url = `/api/expenses?${params.toString()}`;
      const response = await fetch(url, { credentials: "include" });
      
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`${response.status}: ${text}`);
      }
      
      return response.json();
    },
    retry: false,
  });

  const { data: suppliers } = useQuery({
    queryKey: ["/api/suppliers"],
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

  const createSupplierMutation = useMutation({
    mutationFn: async (data: SupplierFormData) => {
      const response = await apiRequest("POST", "/api/suppliers", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      setShowCreateSupplierDialog(false);
      supplierForm.reset();
      toast({
        title: "Sucesso",
        description: "Fornecedor criado com sucesso!",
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
        description: "Falha ao criar fornecedor. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const createExpenseMutation = useMutation({
    mutationFn: async (data: ExpenseFormData) => {
      const response = await apiRequest("POST", "/api/expenses", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setShowCreateExpenseDialog(false);
      expenseForm.reset();
      toast({
        title: "Sucesso",
        description: "Despesa criada com sucesso!",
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
        description: "Falha ao criar despesa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const approveExpenseMutation = useMutation({
    mutationFn: async ({ expenseId, adminPassword }: { expenseId: number; adminPassword: string }) => {
      const response = await apiRequest("PATCH", `/api/expenses/${expenseId}/approve`, { adminPassword });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setAdminDialog({ open: false, action: null, expenseId: null });
      toast({
        title: "Sucesso",
        description: "Despesa aprovada com sucesso!",
      });
    },
    onError: (error) => {
      const errorMessage = error.message.includes("403") 
        ? "Senha de administrador incorreta" 
        : "Falha ao aprovar despesa. Tente novamente.";
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const rejectExpenseMutation = useMutation({
    mutationFn: async ({ expenseId, adminPassword }: { expenseId: number; adminPassword: string }) => {
      const response = await apiRequest("PATCH", `/api/expenses/${expenseId}/reject`, { adminPassword });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setAdminDialog({ open: false, action: null, expenseId: null });
      toast({
        title: "Sucesso",
        description: "Despesa rejeitada!",
      });
    },
    onError: (error) => {
      const errorMessage = error.message.includes("403") 
        ? "Senha de administrador incorreta" 
        : "Falha ao rejeitar despesa. Tente novamente.";
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: async ({ expenseId, adminPassword }: { expenseId: number; adminPassword: string }) => {
      const response = await apiRequest("DELETE", `/api/expenses/${expenseId}`, { adminPassword });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setAdminDialog({ open: false, action: null, expenseId: null });
      toast({
        title: "Sucesso",
        description: "Despesa excluída com sucesso!",
      });
    },
    onError: (error) => {
      const errorMessage = error.message.includes("403") 
        ? "Senha de administrador incorreta" 
        : "Falha ao excluir despesa. Tente novamente.";
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleExport = async () => {
    try {
      const response = await fetch('/api/export/expenses', {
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
      a.download = 'despesas_export.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Sucesso",
        description: "Dados de despesas exportados com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao exportar dados. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pendente", className: "bg-yellow-100 text-yellow-800" },
      approved: { label: "Aprovada", className: "bg-green-100 text-green-800" },
      rejected: { label: "Rejeitada", className: "bg-red-100 text-red-800" },
      paid: { label: "Pago", className: "bg-blue-100 text-blue-800" },
      overdue: { label: "Atrasado", className: "bg-red-100 text-red-800" },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    
    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const getCategoryIcon = (category: string) => {
    const iconMap = {
      combustivel: Fuel,
      manutencao: Settings,
      pedagio: Receipt,
      seguro: Building2,
      documentacao: FileDown,
      multas: Banknote,
      outros: DollarSign,
    };
    
    const IconComponent = iconMap[category as keyof typeof iconMap] || DollarSign;
    return <IconComponent className="h-4 w-4" />;
  };

  const handleAdminAction = (action: 'approve' | 'reject' | 'delete', expenseId: number) => {
    setAdminDialog({ open: true, action, expenseId });
  };

  const handleAdminConfirm = (adminPassword: string) => {
    if (!adminDialog.expenseId || !adminDialog.action) return;

    const params = { expenseId: adminDialog.expenseId, adminPassword };

    switch (adminDialog.action) {
      case 'approve':
        approveExpenseMutation.mutate(params);
        break;
      case 'reject':
        rejectExpenseMutation.mutate(params);
        break;
      case 'delete':
        deleteExpenseMutation.mutate(params);
        break;
    }
  };

  const getActionText = () => {
    switch (adminDialog.action) {
      case 'approve': return { title: "Aprovar Despesa", description: "Confirme a aprovação desta despesa." };
      case 'reject': return { title: "Rejeitar Despesa", description: "Confirme a rejeição desta despesa." };
      case 'delete': return { title: "Excluir Despesa", description: "Esta ação não pode ser desfeita. Confirme a exclusão desta despesa." };
      default: return { title: "", description: "" };
    }
  };

  if (!isAuthenticated && !isLoading) {
    return null;
  }

  const expenses = expensesData?.expenses || [];
  const totalExpenses = expensesData?.total || 0;

  return (
    <div className="container mx-auto p-4 md:p-6">
      <Header
        title="Controle de Despesas"
        subtitle="Gerencie fornecedores e despesas da empresa"
        actions={
          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleExport} variant="outline" size="sm">
              <FileDown className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <Dialog open={showCreateSupplierDialog} onOpenChange={setShowCreateSupplierDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Building2 className="h-4 w-4 mr-2" />
                  Novo Fornecedor
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Criar Novo Fornecedor</DialogTitle>
                </DialogHeader>
                <Form {...supplierForm}>
                  <form onSubmit={supplierForm.handleSubmit((data) => createSupplierMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={supplierForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nome *</FormLabel>
                          <FormControl>
                            <Input placeholder="Ex: Posto Shell" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={supplierForm.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tipo *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o tipo" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {SUPPLIER_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={supplierForm.control}
                      name="document"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CNPJ/CPF</FormLabel>
                          <FormControl>
                            <Input placeholder="00.000.000/0000-00" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={supplierForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telefone</FormLabel>
                          <FormControl>
                            <Input placeholder="(11) 99999-9999" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setShowCreateSupplierDialog(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={createSupplierMutation.isPending}>
                        {createSupplierMutation.isPending ? "Criando..." : "Criar Fornecedor"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
            
            <Dialog open={showCreateExpenseDialog} onOpenChange={setShowCreateExpenseDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Despesa
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Criar Nova Despesa</DialogTitle>
                </DialogHeader>
                <Form {...expenseForm}>
                  <form onSubmit={expenseForm.handleSubmit((data) => createExpenseMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={expenseForm.control}
                      name="supplierId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fornecedor *</FormLabel>
                          <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o fornecedor" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {suppliers?.map((supplier: Supplier) => (
                                <SelectItem key={supplier.id} value={supplier.id.toString()}>
                                  {supplier.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={expenseForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descrição *</FormLabel>
                          <FormControl>
                            <Input placeholder="Ex: Abastecimento caminhão 001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={expenseForm.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Valor *</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" placeholder="0,00" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={expenseForm.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Categoria *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Categoria" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {EXPENSE_CATEGORIES.map((category) => (
                                  <SelectItem key={category.value} value={category.value}>
                                    {category.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={expenseForm.control}
                      name="expenseDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Data da Despesa *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={expenseForm.control}
                      name="invoiceNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número da Nota</FormLabel>
                          <FormControl>
                            <Input placeholder="NF-123456" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setShowCreateExpenseDialog(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={createExpenseMutation.isPending}>
                        {createExpenseMutation.isPending ? "Criando..." : "Criar Despesa"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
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
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por descrição ou fornecedor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {EXPENSE_CATEGORIES.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="paid">Pago</SelectItem>
                <SelectItem value="overdue">Atrasado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Expenses List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Despesas ({totalExpenses})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {expensesLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div className="text-center py-8">
              <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Nenhuma despesa encontrada</p>
              <p className="text-sm text-gray-400">Crie uma nova despesa para começar</p>
            </div>
          ) : (
            <div className="space-y-4">
              {expenses.map((expense: ExpenseWithSupplier) => (
                <div key={expense.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      {getCategoryIcon(expense.category)}
                    </div>
                    <div>
                      <div className="font-semibold">{expense.description}</div>
                      <div className="text-sm text-gray-600">
                        {expense.supplier?.name} • {expense.category}
                      </div>
                      <div className="text-xs text-gray-500">
                        {expense.expenseDate}
                        {expense.invoiceNumber && ` • NF: ${expense.invoiceNumber}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-semibold text-lg">R$ {expense.amount}</div>
                      {getStatusBadge(expense.status)}
                    </div>
                    <div className="flex gap-2">
                      {expense.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 border-green-600 hover:bg-green-50"
                            onClick={() => handleAdminAction('approve', expense.id)}
                            disabled={approveExpenseMutation.isPending}
                          >
                            <Check className="h-4 w-4" />
                            Aprovar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-600 hover:bg-red-50"
                            onClick={() => handleAdminAction('reject', expense.id)}
                            disabled={rejectExpenseMutation.isPending}
                          >
                            <X className="h-4 w-4" />
                            Rejeitar
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-gray-600 border-gray-600 hover:bg-gray-50"
                        onClick={() => handleAdminAction('delete', expense.id)}
                        disabled={deleteExpenseMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                        Excluir
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Password Dialog */}
      <AdminPasswordDialog
        open={adminDialog.open}
        onOpenChange={(open) => setAdminDialog(prev => ({ ...prev, open }))}
        title={getActionText().title}
        description={getActionText().description}
        onConfirm={handleAdminConfirm}
        isLoading={approveExpenseMutation.isPending || rejectExpenseMutation.isPending || deleteExpenseMutation.isPending}
      />
    </div>
  );
}