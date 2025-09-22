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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Truck, Calculator, MapPin, DollarSign, Trash2, CheckCircle, XCircle, Edit, Receipt } from "lucide-react";
import { 
  FreightWithRelations, 
  Driver, 
  Vehicle, 
  insertFreightSchema 
} from "@shared/schema";
import { CURRENCY_FORMAT, DATE_FORMAT } from "@/lib/constants";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Enhanced schema for freight form with expenses and client info
const freightFormSchema = z.object({
  driverId: z.number().min(1, "Selecione um motorista"),
  vehicleId: z.number().min(1, "Selecione um veículo"),
  vehicleType: z.string().min(1, "Selecione o tipo do veículo"),
  freightType: z.string().default("jbs"), // jbs or gado_magro
  kilometers: z.coerce.number().min(1, "Quilometragem deve ser maior que 0"),
  pricePerKm: z.coerce.number().min(0, "Preço por km é obrigatório"),
  totalValue: z.coerce.number().min(0, "Valor total é obrigatório"),
  customerId: z.number().min(1, "Selecione um cliente"),
  transporterFee: z.coerce.number().min(0, "Taxa da transportadora é obrigatória"),
  freightDate: z.string().min(1, "Data do frete é obrigatória"),
  hasInvoice: z.boolean().default(true),
  status: z.string().default("pending"),
  notes: z.string().optional(),
  // Expenses fields
  fuelExpense: z.coerce.number().min(0).optional(),
  tollExpense: z.coerce.number().min(0).optional(),
  mechanicExpense: z.coerce.number().min(0).optional(),
  transportationExpense: z.coerce.number().min(0).optional(),
  tireShopExpense: z.coerce.number().min(0).optional(),
  carWashExpense: z.coerce.number().min(0).optional(),
  otherExpenses: z.coerce.number().min(0).optional(),
});

type FreightFormData = z.infer<typeof freightFormSchema>;

const VEHICLE_TYPES = [
  { value: "truck", label: "Truck até 11,50m (18 cab)" },
  { value: "carreta_22", label: "Carreta Gaiola (22 cab)" },
  { value: "carreta_27", label: "Carreta Gaiola (27 cab)" },
];

export default function Freights() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingFreight, setEditingFreight] = useState<FreightWithRelations | null>(null);
  const [calculatedPrice, setCalculatedPrice] = useState<{
    pricePerKm: number;
    totalValue: number;
  } | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [freightToDelete, setFreightToDelete] = useState<number | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [freightToApprove, setFreightToApprove] = useState<number | null>(null);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject'>('approve');
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editAdminPassword, setEditAdminPassword] = useState("");
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

  const form = useForm<FreightFormData>({
    resolver: zodResolver(freightFormSchema),
    defaultValues: {
      driverId: 0,
      vehicleId: 0,
      vehicleType: "",
      freightType: "jbs",
      kilometers: 0,
      pricePerKm: 0,
      totalValue: 0,
      customerId: 0,
      transporterFee: 0,
      freightDate: new Date().toISOString().split('T')[0], // Data atual sempre
      hasInvoice: true,
      status: "pending",
      notes: "",
      fuelExpense: 0,
      tollExpense: 0,
      mechanicExpense: 0,
      transportationExpense: 0,
      tireShopExpense: 0,
      carWashExpense: 0,
      otherExpenses: 0,
    },
  });

  const watchedKilometers = form.watch("kilometers");
  const watchedVehicleType = form.watch("vehicleType");
  const watchedFreightType = form.watch("freightType");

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

  const { data: freightsData, isLoading: freightsLoading } = useQuery({
    queryKey: ["/api/freights", { search: searchQuery }],
    retry: false,
  });

  const { data: drivers } = useQuery({
    queryKey: ["/api/drivers"],
    retry: false,
  });

  const { data: vehicles } = useQuery({
    queryKey: ["/api/vehicles"],
    retry: false,
  });

  const { data: customers } = useQuery({
    queryKey: ["/api/customers"],
    retry: false,
  });

  // Calculate freight price when kilometers or vehicle type changes
  const calculatePriceMutation = useMutation({
    mutationFn: async ({ kilometers, vehicleType }: { kilometers: number; vehicleType: string }) => {
      const response = await apiRequest("POST", "/api/freight/calculate", { kilometers, vehicleType });
      return await response.json();
    },
    onSuccess: (data) => {
      setCalculatedPrice(data);
      form.setValue("pricePerKm", data.pricePerKm);
      form.setValue("totalValue", data.totalValue);
    },
    onError: (error) => {
      toast({
        title: "Erro no cálculo",
        description: "Falha ao calcular preço do frete: " + error.message,
        variant: "destructive",
      });
      setCalculatedPrice(null);
    },
  });

  // Auto-calculate only for JBS freights, manual calculation for Gado Magro
  useEffect(() => {
    if (watchedFreightType === "jbs" && watchedKilometers > 0 && watchedVehicleType) {
      calculatePriceMutation.mutate({
        kilometers: watchedKilometers,
        vehicleType: watchedVehicleType,
      });
    } else {
      setCalculatedPrice(null);
      // For Gado Magro, don't auto-calculate - user must enter manually
      if (watchedFreightType === "gado_magro") {
        form.setValue("pricePerKm", 0);
        form.setValue("totalValue", 0);
      }
    }
  }, [watchedKilometers, watchedVehicleType, watchedFreightType]);

  const createFreightMutation = useMutation({
    mutationFn: async (data: FreightFormData) => {
      console.log('[FRONTEND] Criando frete:', data);
      
      // Transform data to match backend schema (strings for decimal fields)
      // Calculate transporter fee based on freight type
      let finalTransporterFee = data.transporterFee;
      if (data.freightType === "jbs") {
        // Validate percentage range for JBS freights
        if (data.transporterFee > 100) {
          toast({
            title: "Erro de validação",
            description: "Para fretes JBS, a taxa deve ser uma porcentagem entre 0% e 100%.",
            variant: "destructive",
          });
          return;
        }
        if (data.totalValue <= 0) {
          // Guard against zero/invalid totals for JBS freights
          toast({
            title: "Erro de validação",
            description: "Para fretes JBS, o valor total deve ser maior que zero para calcular a taxa em porcentagem.",
            variant: "destructive",
          });
          return;
        }
        // For JBS freights, transporterFee is a percentage, calculate the actual amount
        finalTransporterFee = (data.totalValue * data.transporterFee) / 100;
        // Round to 2 decimal places to avoid floating point artifacts
        finalTransporterFee = Number(finalTransporterFee.toFixed(2));
        console.log(`💰 Taxa JBS calculada: ${data.transporterFee}% de ${data.totalValue} = R$ ${finalTransporterFee.toFixed(2)}`);
      }

      const freightData = {
        driverId: data.driverId || null,
        vehicleId: data.vehicleId || null,
        vehicleType: data.vehicleType,
        freightType: data.freightType || "jbs",
        kilometers: data.kilometers,
        pricePerKm: data.pricePerKm.toString(),
        totalValue: data.totalValue.toString(),
        customerId: data.customerId || null,
        transporterFee: finalTransporterFee.toString(),
        freightDate: data.freightDate,
        hasInvoice: data.hasInvoice || true,
        status: data.status || "pending",
        notes: data.notes || null,
        // Include expenses
        expenses: {
          fuel: data.fuelExpense || 0,
          toll: data.tollExpense || 0,
          mechanic: data.mechanicExpense || 0,
          transportation: data.transportationExpense || 0,
          tire_shop: data.tireShopExpense || 0,
          car_wash: data.carWashExpense || 0,
          others: data.otherExpenses || 0,
        }
      };
      
      console.log('[FRONTEND] Dados transformados:', freightData);
      return await apiRequest("POST", "/api/freights", freightData);
    },
    onSuccess: () => {
      console.log('[FRONTEND] Frete criado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ["/api/freights"] });
      setShowCreateDialog(false);
      form.reset();
      setCalculatedPrice(null);
      toast({
        title: "Sucesso",
        description: "Frete lançado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('[FRONTEND] Erro ao criar frete:', error);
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
        description: "Falha ao lançar frete: " + error.message,
        variant: "destructive",
      });
    },
  });

  const deleteFreightMutation = useMutation({
    mutationFn: async ({ id, password }: { id: number; password: string }) => {
      return await apiRequest("DELETE", `/api/freights/${id}`, { adminPassword: password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freights"] });
      setShowDeleteDialog(false);
      setFreightToDelete(null);
      setAdminPassword("");
      toast({
        title: "Sucesso",
        description: "Frete excluído com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao excluir frete: " + error.message,
        variant: "destructive",
      });
    },
  });

  // Approve freight mutation
  const approveFreightMutation = useMutation({
    mutationFn: async ({ id, password }: { id: number; password: string }) => {
      return await apiRequest("PATCH", `/api/freights/${id}/approve`, { adminPassword: password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freights"] });
      setShowApprovalDialog(false);
      setFreightToApprove(null);
      setAdminPassword("");
      toast({
        title: "Sucesso",
        description: "Frete aprovado com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao aprovar frete: " + error.message,
        variant: "destructive",
      });
    },
  });

  // Reject freight mutation
  const rejectFreightMutation = useMutation({
    mutationFn: async ({ id, password }: { id: number; password: string }) => {
      return await apiRequest("PATCH", `/api/freights/${id}/reject`, { adminPassword: password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freights"] });
      setShowApprovalDialog(false);
      setFreightToApprove(null);
      setAdminPassword("");
      toast({
        title: "Sucesso",
        description: "Frete rejeitado com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao rejeitar frete: " + error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: FreightFormData) => {
    console.log('[FRONTEND] Submit iniciado!');
    console.log('[FRONTEND] Dados do formulário:', data);
    console.log('[FRONTEND] Erros de validação:', form.formState.errors);
    
    if (Object.keys(form.formState.errors).length > 0) {
      console.log('[FRONTEND] Formulário tem erros, não enviando');
      toast({
        title: "Erro de validação",
        description: "Verifique os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }
    
    console.log('[FRONTEND] Enviando para mutation...');
    if (editingFreight) {
      updateFreightMutation.mutate({ id: editingFreight.id, data });
    } else {
      createFreightMutation.mutate(data);
    }
  };

  const updateFreightMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: FreightFormData }) => {
      // Calculate transporter fee based on freight type
      let finalTransporterFee = data.transporterFee;
      if (data.freightType === "jbs") {
        // Validate percentage range for JBS freights
        if (data.transporterFee > 100) {
          toast({
            title: "Erro de validação",
            description: "Para fretes JBS, a taxa deve ser uma porcentagem entre 0% e 100%.",
            variant: "destructive",
          });
          return;
        }
        if (data.totalValue <= 0) {
          // Guard against zero/invalid totals for JBS freights
          toast({
            title: "Erro de validação",
            description: "Para fretes JBS, o valor total deve ser maior que zero para calcular a taxa em porcentagem.",
            variant: "destructive",
          });
          return;
        }
        // For JBS freights, transporterFee is a percentage, calculate the actual amount
        finalTransporterFee = (data.totalValue * data.transporterFee) / 100;
        // Round to 2 decimal places to avoid floating point artifacts
        finalTransporterFee = Number(finalTransporterFee.toFixed(2));
        console.log(`💰 Taxa JBS atualizada: ${data.transporterFee}% de ${data.totalValue} = R$ ${finalTransporterFee.toFixed(2)}`);
      }

      const freightData = {
        driverId: data.driverId || null,
        vehicleId: data.vehicleId || null,
        vehicleType: data.vehicleType,
        freightType: data.freightType || "jbs",
        kilometers: data.kilometers,
        pricePerKm: data.pricePerKm.toString(),
        totalValue: data.totalValue.toString(),
        customerId: data.customerId || null,
        transporterFee: finalTransporterFee.toString(),
        freightDate: data.freightDate,
        hasInvoice: data.hasInvoice || true,
        status: data.status || "pending",
        notes: data.notes || null,
      };
      return await apiRequest("PUT", `/api/freights/${id}`, freightData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/freights"] });
      setShowCreateDialog(false);
      setEditingFreight(null);
      form.reset();
      setCalculatedPrice(null);
      toast({
        title: "Sucesso",
        description: "Frete atualizado com sucesso!",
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
        description: "Falha ao atualizar frete. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleCreateNew = () => {
    setEditingFreight(null);
    form.reset({
      driverId: 0,
      vehicleId: 0,
      vehicleType: "",
      freightType: "jbs",
      kilometers: 0,
      pricePerKm: 0,
      totalValue: 0,
      customerId: 0,
      transporterFee: 0,
      freightDate: new Date().toISOString().split('T')[0], // Data atual sempre
      hasInvoice: true,
      status: "pending",
      notes: "",
      fuelExpense: 0,
      tollExpense: 0,
      mechanicExpense: 0,
      transportationExpense: 0,
      tireShopExpense: 0,
      carWashExpense: 0,
      otherExpenses: 0,
    });
    setCalculatedPrice(null);
    setShowCreateDialog(true);
  };

  const handleEdit = async (freight: FreightWithRelations) => {
    console.log('=== INICIANDO EDIÇÃO ===');
    console.log('Status do frete:', freight.status);
    
    // Se o frete já foi aprovado, precisa de senha de admin
    if (freight.status === 'approved') {
      console.log('Frete aprovado - abrindo dialog de senha');
      setEditingFreight(freight);
      setShowEditDialog(true);
      return;
    }
    
    // Buscar despesas existentes
    try {
      console.log(`Buscando despesas para frete ${freight.id}`);
      const expenses = await apiRequest("GET", `/api/freights/${freight.id}/expenses`);
      console.log('Despesas recebidas:', expenses);
      
      // Preparar dados das despesas para o formulário
      const expenseData = {
        fuelExpense: 0,
        tollExpense: 0,
        mechanicExpense: 0,
        transportationExpense: 0,
        tireShopExpense: 0,
        carWashExpense: 0,
        otherExpenses: 0,
      };
      
      // Preencher com as despesas existentes
      if (Array.isArray(expenses)) {
        console.log('Processando despesas:', expenses.length);
        expenses.forEach((expense: any) => {
          console.log(`Processando despesa: ${expense.expenseType} = ${expense.amount}`);
          console.log('Despesa completa:', expense);
          switch (expense.expenseType) {
            case 'fuel':
            case 'combustivel':
              expenseData.fuelExpense = parseFloat(expense.amount);
              break;
            case 'toll':
            case 'pedagio':
              expenseData.tollExpense = parseFloat(expense.amount);
              break;
            case 'mechanic':
            case 'mecanico':
              console.log('✓ Mapeando mecânico:', expense.amount);
              expenseData.mechanicExpense = parseFloat(expense.amount);
              break;
            case 'transportation':
            case 'transporte':
              expenseData.transportationExpense = parseFloat(expense.amount);
              break;
            case 'tire_shop':
            case 'borracharia':
              console.log('✓ Mapeando borracharia:', expense.amount);
              expenseData.tireShopExpense = parseFloat(expense.amount);
              break;
            case 'car_wash':
            case 'lavajato':
              console.log('✓ Mapeando lava jato:', expense.amount);
              expenseData.carWashExpense = parseFloat(expense.amount);
              break;
            case 'others':
            case 'outros':
              expenseData.otherExpenses = parseFloat(expense.amount);
              break;
          }
        });
      }
      
      console.log('Dados de despesas preparados:', expenseData);
      console.log('Resetando formulário com dados:', {
        ...freight,
        ...expenseData
      });
      
      // Se não foi aprovado, pode editar diretamente
      setEditingFreight(freight);
      
      // Calculate transporter fee display value based on freight type
      let displayTransporterFee = parseFloat(freight.transporterFee || "0");
      if (freight.freightType === "jbs") {
        const totalValue = parseFloat(freight.totalValue || "0");
        if (totalValue > 0) {
          // For JBS freights, convert R$ amount back to percentage for display
          const feeAmount = parseFloat(freight.transporterFee || "0");
          displayTransporterFee = (feeAmount / totalValue) * 100;
          console.log(`📊 Convertendo taxa JBS para edição: R$ ${feeAmount} de R$ ${totalValue} = ${displayTransporterFee.toFixed(1)}%`);
        } else {
          // If totalValue is zero, set displayTransporterFee to 0 to avoid misinterpretation
          displayTransporterFee = 0;
          console.log(`⚠️ Total zero para frete JBS - definindo taxa como 0%`);
        }
      }
      
      form.reset({
        driverId: freight.driverId || 0,
        vehicleId: freight.vehicleId || 0,
        vehicleType: freight.vehicleType || "",
        freightType: freight.freightType || "jbs",
        kilometers: freight.kilometers || 0,
        pricePerKm: parseFloat(freight.pricePerKm || "0"),
        totalValue: parseFloat(freight.totalValue || "0"),
        customerId: freight.customerId || 0,
        transporterFee: displayTransporterFee,
        freightDate: freight.freightDate || new Date().toISOString().split('T')[0],
        hasInvoice: freight.hasInvoice ?? true,
        status: freight.status || "pending",
        notes: freight.notes || "",
        ...expenseData,
      });
      setShowCreateDialog(true);
    } catch (error) {
      console.error('Erro ao buscar despesas:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do frete",
        variant: "destructive",
      });
    }
  };

  const handleEditWithPassword = async () => {
    if (editingFreight && editAdminPassword === "admin123") {
      try {
        // Buscar despesas existentes
        console.log(`Buscando despesas para frete aprovado ${editingFreight.id}`);
        const expenses = await apiRequest("GET", `/api/freights/${editingFreight.id}/expenses`);
        console.log('Despesas recebidas (frete aprovado):', expenses);
        
        // Preparar dados das despesas para o formulário
        const expenseData = {
          fuelExpense: 0,
          tollExpense: 0,
          mechanicExpense: 0,
          transportationExpense: 0,
          tireShopExpense: 0,
          carWashExpense: 0,
          otherExpenses: 0,
        };
        
        // Preencher com as despesas existentes
        if (Array.isArray(expenses)) {
          console.log('Processando despesas (frete aprovado):', expenses.length);
          expenses.forEach((expense: any) => {
            console.log(`Processando despesa: ${expense.expenseType} = ${expense.amount}`);
            switch (expense.expenseType) {
              case 'fuel':
              case 'combustivel':
                expenseData.fuelExpense = parseFloat(expense.amount);
                break;
              case 'toll':
              case 'pedagio':
                expenseData.tollExpense = parseFloat(expense.amount);
                break;
              case 'mechanic':
              case 'mecanico':
                console.log('✓ Mapeando mecânico (aprovado):', expense.amount);
                expenseData.mechanicExpense = parseFloat(expense.amount);
                break;
              case 'transportation':
              case 'transporte':
                expenseData.transportationExpense = parseFloat(expense.amount);
                break;
              case 'tire_shop':
              case 'borracharia':
                console.log('✓ Mapeando borracharia (aprovado):', expense.amount);
                expenseData.tireShopExpense = parseFloat(expense.amount);
                break;
              case 'car_wash':
              case 'lavajato':
                console.log('✓ Mapeando lava jato (aprovado):', expense.amount);
                expenseData.carWashExpense = parseFloat(expense.amount);
                break;
              case 'others':
              case 'outros':
                expenseData.otherExpenses = parseFloat(expense.amount);
                break;
            }
          });
        }
        
        console.log('Dados de despesas preparados (frete aprovado):', expenseData);
        console.log('Resetando formulário (frete aprovado) com dados:', {
          ...editingFreight,
          ...expenseData
        });
        
        // Calculate transporter fee display value based on freight type
        let displayTransporterFee = parseFloat(editingFreight.transporterFee || "0");
        if (editingFreight.freightType === "jbs") {
          const totalValue = parseFloat(editingFreight.totalValue || "0");
          if (totalValue > 0) {
            // For JBS freights, convert R$ amount back to percentage for display
            const feeAmount = parseFloat(editingFreight.transporterFee || "0");
            displayTransporterFee = (feeAmount / totalValue) * 100;
            console.log(`📊 Convertendo taxa JBS aprovado para edição: R$ ${feeAmount} de R$ ${totalValue} = ${displayTransporterFee.toFixed(1)}%`);
          } else {
            // If totalValue is zero, set displayTransporterFee to 0 to avoid misinterpretation
            displayTransporterFee = 0;
            console.log(`⚠️ Total zero para frete JBS aprovado - definindo taxa como 0%`);
          }
        }
        
        form.reset({
          driverId: editingFreight.driverId || 0,
          vehicleId: editingFreight.vehicleId || 0,
          vehicleType: editingFreight.vehicleType || "",
          freightType: editingFreight.freightType || "jbs",
          kilometers: editingFreight.kilometers || 0,
          pricePerKm: parseFloat(editingFreight.pricePerKm || "0"),
          totalValue: parseFloat(editingFreight.totalValue || "0"),
          customerId: editingFreight.customerId || 0,
          transporterFee: displayTransporterFee,
          freightDate: editingFreight.freightDate || new Date().toISOString().split('T')[0],
          hasInvoice: editingFreight.hasInvoice ?? true,
          status: editingFreight.status || "pending",
          notes: editingFreight.notes || "",
          ...expenseData,
        });
        setShowEditDialog(false);
        setEditAdminPassword("");
        setShowCreateDialog(true);
      } catch (error) {
        console.error('Erro ao buscar despesas:', error);
        toast({
          title: "Erro",
          description: "Erro ao carregar dados do frete",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Erro",
        description: "Senha de administrador incorreta",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClick = (freightId: number) => {
    setFreightToDelete(freightId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    if (freightToDelete && adminPassword) {
      deleteFreightMutation.mutate({ id: freightToDelete, password: adminPassword });
    }
  };

  const handleApprovalClick = (freightId: number, action: 'approve' | 'reject') => {
    setFreightToApprove(freightId);
    setApprovalAction(action);
    setShowApprovalDialog(true);
  };

  const handleApprovalConfirm = () => {
    if (freightToApprove && adminPassword) {
      if (approvalAction === 'approve') {
        approveFreightMutation.mutate({ id: freightToApprove, password: adminPassword });
      } else {
        rejectFreightMutation.mutate({ id: freightToApprove, password: adminPassword });
      }
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pendente", className: "bg-yellow-100 text-yellow-800" },
      approved: { label: "Aprovado", className: "bg-green-100 text-green-800" },
      in_progress: { label: "Em Andamento", className: "bg-blue-100 text-blue-800" },
      completed: { label: "Concluído", className: "bg-emerald-100 text-emerald-800" },
      cancelled: { label: "Cancelado", className: "bg-red-100 text-red-800" },
      rejected: { label: "Rejeitado", className: "bg-red-100 text-red-800" },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    
    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  if (!isAuthenticated && !isLoading) {
    return null; // Will redirect in useEffect
  }

  const freights = freightsData?.freights || [];

  return (
    <div className="container mx-auto p-4 md:p-6">
      <Header
        title="Gestão de Fretes"
        subtitle="Controle diário de fretes com cálculo automático de preços"
        actions={
          <Button onClick={handleCreateNew}>
            <Plus className="h-4 w-4 mr-2" />
            Lançar Frete
          </Button>
        }
      />

      {/* Search and Filters */}
      <Card className="mb-4 md:mb-6">
        <CardContent className="pt-4 md:pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por motorista, origem, destino..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Freights Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Fretes Lançados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {freightsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : freights.length === 0 ? (
            <div className="text-center py-12">
              <Truck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">
                {searchQuery ? "Nenhum frete encontrado" : "Nenhum frete lançado"}
              </p>
              <p className="text-gray-400 text-sm mb-4">
                {searchQuery 
                  ? "Tente ajustar os termos de busca" 
                  : "Comece lançando o primeiro frete do dia"
                }
              </p>
              {!searchQuery && (
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Lançar Primeiro Frete
                </Button>
              )}
            </div>
          ) : (
            <div className="table-mobile-responsive">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden md:table-cell">Número</TableHead>
                    <TableHead>Motorista</TableHead>
                    <TableHead className="hidden sm:table-cell">Veículo</TableHead>
                    <TableHead className="hidden lg:table-cell">Tipo Veículo</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="hidden md:table-cell">Km</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Data</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {freights.map((freight: FreightWithRelations) => (
                  <TableRow key={freight.id}>
                    <TableCell className="font-medium hidden md:table-cell">
                      {freight.ladNumber || freight.freightNumber}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{freight.driver?.name || "-"}</div>
                      <div className="text-xs text-gray-500 md:hidden">
                        {freight.ladNumber || freight.freightNumber}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{freight.vehicle?.licensePlate || "-"}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {VEHICLE_TYPES.find(vt => vt.value === freight.vehicleType)?.label || freight.vehicleType}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {freight.customer?.name || "-"}
                        {freight.customer?.address && (
                          <span className="text-gray-600"> ({freight.customer.address})</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 sm:hidden">{freight.vehicle?.licensePlate}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{freight.kilometers} km</TableCell>
                    <TableCell className="font-medium">
                      {CURRENCY_FORMAT.format(parseFloat(freight.totalValue || '0'))}
                    </TableCell>
                    <TableCell>{getStatusBadge(freight.status)}</TableCell>
                    <TableCell>
                      {freight.freightDate ? DATE_FORMAT.format(new Date(freight.freightDate)) : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(freight)}
                          className="text-primary hover:text-primary/80"
                          title="Editar frete"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        {freight.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprovalClick(freight.id, 'approve')}
                              className="text-green-600 hover:text-green-800 hover:bg-green-50"
                              title="Aprovar frete"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprovalClick(freight.id, 'reject')}
                              className="text-red-600 hover:text-red-800 hover:bg-red-50"
                              title="Rejeitar frete"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClick(freight.id)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          title="Excluir frete"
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

      {/* Create Freight Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingFreight ? "Editar Frete" : "Lançar Novo Frete"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="driverId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Motorista</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o motorista" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {drivers?.map((driver: Driver) => (
                            <SelectItem key={driver.id} value={driver.id.toString()}>
                              {driver.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="vehicleId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Placa do Veículo</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o veículo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {vehicles?.map((vehicle: Vehicle) => (
                            <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                              {vehicle.licensePlate} - {vehicle.model}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="vehicleType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Veículo</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {VEHICLE_TYPES.map((type) => (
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
                  control={form.control}
                  name="freightType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Frete</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="jbs">JBS (Planilha)</SelectItem>
                          <SelectItem value="gado_magro">Gado Magro (Manual)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="kilometers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quilometragem</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="Ex: 150"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9]/g, '');
                            field.onChange(value ? parseInt(value) : 0);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Manual price fields for Gado Magro */}
                {watchedFreightType === "gado_magro" && (
                  <>
                    <FormField
                      control={form.control}
                      name="pricePerKm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preço por Km (Manual)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="Ex: 15.50"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const pricePerKm = parseFloat(e.target.value) || 0;
                                field.onChange(pricePerKm);
                                // Auto-calculate total when price per km changes
                                const km = form.getValues("kilometers");
                                if (km > 0) {
                                  form.setValue("totalValue", pricePerKm * km);
                                }
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="totalValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor Total (Manual)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="Ex: 2325.00"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const totalValue = parseFloat(e.target.value) || 0;
                                field.onChange(totalValue);
                                // Auto-calculate price per km when total changes
                                const km = form.getValues("kilometers");
                                if (km > 0) {
                                  form.setValue("pricePerKm", totalValue / km);
                                }
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}



                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o cliente" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {customers?.map((customer: any) => (
                            <SelectItem key={customer.id} value={customer.id.toString()}>
                              {customer.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="transporterFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Taxa da Transportadora {watchedFreightType === "jbs" ? "(%)" : "(R$)"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step={watchedFreightType === "jbs" ? "0.1" : "0.01"}
                          placeholder={watchedFreightType === "jbs" ? "Ex: 5.0" : "Ex: 100.00"}
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value) || 0;
                            field.onChange(value);
                            
                            // For JBS freights, auto-calculate fee based on percentage of total value
                            if (watchedFreightType === "jbs" && calculatedPrice?.totalValue) {
                              const totalValue = Number(calculatedPrice.totalValue);
                              const feeAmount = (totalValue * value) / 100;
                              // Store the calculated fee amount (this will be sent to backend)
                              console.log(`💰 Taxa calculada: ${value}% de ${totalValue} = R$ ${feeAmount.toFixed(2)}`);
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                      {watchedFreightType === "jbs" && calculatedPrice?.totalValue && field.value > 0 && (
                        <div className="text-sm text-green-600 mt-1">
                          Valor da taxa: {CURRENCY_FORMAT.format((Number(calculatedPrice.totalValue) * field.value) / 100)}
                        </div>
                      )}
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="freightDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data do Frete</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Price Calculation Display */}
              {calculatedPrice && (
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Calculator className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-800">Cálculo Automático</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Preço por Km:</span>
                        <div className="font-medium text-green-800">
                          {CURRENCY_FORMAT.format(Number(calculatedPrice.pricePerKm) || 0)}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">Valor Total:</span>
                        <div className="font-bold text-green-800 text-lg">
                          {CURRENCY_FORMAT.format(Number(calculatedPrice.totalValue) || 0)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <FormField
                control={form.control}
                name="hasInvoice"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-1"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Frete com Nota Fiscal
                      </FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Marque se o frete possui nota fiscal emitida
                      </p>
                    </div>
                  </FormItem>
                )}
              />

              {/* Expense Fields */}
              <div className="col-span-1 md:col-span-2">
                <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                  <Receipt className="h-5 w-5" />
                  Despesas da Viagem
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <FormField
                    control={form.control}
                    name="fuelExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Combustível</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="tollExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pedágio</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="mechanicExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mecânico</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="transportationExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Transporte</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tireShopExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Borracharia</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="carWashExpense"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lava Jato</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="otherExpenses"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Outras Despesas</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Observações adicionais sobre o frete..." 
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
                  onClick={() => {
                    setShowCreateDialog(false);
                    form.reset();
                    setCalculatedPrice(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createFreightMutation.isPending || updateFreightMutation.isPending}
                >
                  {editingFreight 
                    ? (updateFreightMutation.isPending ? "Atualizando..." : "Atualizar Frete")
                    : (createFreightMutation.isPending ? "Lançando..." : "Lançar Frete")
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Freight Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão de Frete</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Esta ação não pode ser desfeita. Para confirmar a exclusão, digite a senha de administrador:
            </p>
            <Input
              type="password"
              placeholder="Senha de administrador"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
            />
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteDialog(false);
                  setFreightToDelete(null);
                  setAdminPassword("");
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                disabled={!adminPassword || deleteFreightMutation.isPending}
                onClick={handleDeleteConfirm}
              >
                {deleteFreightMutation.isPending ? "Excluindo..." : "Confirmar Exclusão"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Approval/Rejection Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {approvalAction === 'approve' ? 'Aprovar Frete' : 'Rejeitar Frete'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {approvalAction === 'approve' 
                ? 'O frete será aprovado e entrará em trânsito automaticamente. Para confirmar, digite a senha de administrador:'
                : 'O frete será rejeitado e movido para a lixeira. Para confirmar, digite a senha de administrador:'
              }
            </p>
            <Input
              type="password"
              placeholder="Senha de administrador"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
            />
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowApprovalDialog(false);
                  setFreightToApprove(null);
                  setAdminPassword("");
                }}
              >
                Cancelar
              </Button>
              <Button
                variant={approvalAction === 'approve' ? "default" : "destructive"}
                disabled={!adminPassword || approveFreightMutation.isPending || rejectFreightMutation.isPending}
                onClick={handleApprovalConfirm}
              >
                {(approveFreightMutation.isPending || rejectFreightMutation.isPending) 
                  ? "Processando..." 
                  : approvalAction === 'approve' ? "Confirmar Aprovação" : "Confirmar Rejeição"
                }
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Approved Freight Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Frete Aprovado</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>
              Este frete já foi aprovado. Para editá-lo, é necessário fornecer a senha de administrador.
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Frete: <strong>{editingFreight?.freightNumber}</strong> - Cliente: <strong>{editingFreight?.customer?.name}</strong>
            </p>
            <div>
              <label htmlFor="editAdminPassword" className="block text-sm font-medium mb-2">
                Senha de Administrador:
              </label>
              <Input
                id="editAdminPassword"
                type="password"
                value={editAdminPassword}
                onChange={(e) => setEditAdminPassword(e.target.value)}
                placeholder="Digite a senha de administrador"
              />
            </div>
            <div className="flex justify-end space-x-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowEditDialog(false);
                  setEditingFreight(null);
                  setEditAdminPassword("");
                }}
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleEditWithPassword}
                disabled={!editAdminPassword}
              >
                Confirmar Edição
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}