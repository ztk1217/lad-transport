import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Users, Settings, Shield, UserPlus, UserMinus, Key, LogOut, Home, CheckCircle, XCircle, AlertTriangle } from "lucide-react";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
  updated_at: string;
  last_login?: string;
  status: 'active' | 'inactive';
}

interface SystemSettings {
  key: string;
  value: string;
  description: string;
  updated_by: string;
  updated_at: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // State management
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [masterPasswordVisible, setMasterPasswordVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState("viewer");
  const [adminPasswordForAction, setAdminPasswordForAction] = useState("");

  // Check if user has admin privileges  
  const userRole = (user as any)?.role;
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';
  const isSuperAdmin = userRole === 'super_admin';

  // Queries
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: isAdmin
  });

  const { data: systemSettings = [], isLoading: settingsLoading } = useQuery<SystemSettings[]>({
    queryKey: ['/api/settings'],
    enabled: isAdmin
  });

  // Mutations
  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const response = await apiRequest('PUT', '/api/settings/master-password', data);
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { message: text };
      }
    },
    onSuccess: () => {
      toast({
        title: "✅ Senha Alterada",
        description: "Senha master alterada com sucesso!"
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Erro",
        description: error.message || "Erro ao alterar senha",
        variant: "destructive"
      });
    }
  });

  const changeRoleMutation = useMutation({
    mutationFn: async (data: { userId: string; newRole: string; adminPassword: string }) => {
      const response = await apiRequest('PUT', '/api/users/role', data);
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { message: text };
      }
    },
    onSuccess: () => {
      toast({
        title: "✅ Permissão Alterada",
        description: "Nível de permissão do usuário alterado com sucesso!"
      });
      setAdminPasswordForAction("");
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Erro",
        description: error.message || "Erro ao alterar permissão",
        variant: "destructive"
      });
      setAdminPasswordForAction("");
    }
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { email: string; name: string; role: string; adminPassword: string }) => {
      const response = await apiRequest('POST', '/api/users', data);
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { message: text };
      }
    },
    onSuccess: () => {
      toast({
        title: "✅ Usuário Criado",
        description: "Novo usuário criado com sucesso!"
      });
      setNewUserEmail("");
      setNewUserName("");
      setNewUserRole("viewer");
      setAdminPasswordForAction("");
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Erro",
        description: error.message || "Erro ao criar usuário",
        variant: "destructive"
      });
      setAdminPasswordForAction("");
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (data: { userId: string; adminPassword: string }) => {
      const response = await apiRequest('DELETE', `/api/users/${data.userId}`, { adminPassword: data.adminPassword });
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { message: text };
      }
    },
    onSuccess: () => {
      toast({
        title: "✅ Usuário Removido",
        description: "Usuário removido com sucesso!"
      });
      setAdminPasswordForAction("");
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Erro",
        description: error.message || "Erro ao remover usuário",
        variant: "destructive"
      });
      setAdminPasswordForAction("");
    }
  });

  // Helper functions
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'super_admin': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'admin': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'operator': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'viewer': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getRoleDescription = (role: string) => {
    switch (role) {
      case 'super_admin': return 'Controle total do sistema + gerenciar usuários';
      case 'admin': return 'Todas as operações + relatórios';
      case 'operator': return 'Criar e editar registros';
      case 'viewer': return 'Apenas visualizar dados';
      default: return 'Sem permissões definidas';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'inactive': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePasswordChange = () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "❌ Erro",
        description: "Senhas não conferem",
        variant: "destructive"
      });
      return;
    }
    if (newPassword.length < 6) {
      toast({
        title: "❌ Erro",
        description: "Nova senha deve ter pelo menos 6 caracteres",
        variant: "destructive"
      });
      return;
    }
    changePasswordMutation.mutate({
      currentPassword,
      newPassword
    });
  };

  const handleRoleChange = (userId: string, newRole: string) => {
    changeRoleMutation.mutate({
      userId,
      newRole,
      adminPassword: adminPasswordForAction
    });
  };

  const handleCreateUser = () => {
    if (!newUserEmail || !newUserName) {
      toast({
        title: "❌ Erro",
        description: "Email e nome são obrigatórios",
        variant: "destructive"
      });
      return;
    }
    createUserMutation.mutate({
      email: newUserEmail,
      name: newUserName,
      role: newUserRole,
      adminPassword: adminPasswordForAction
    });
  };

  const handleDeleteUser = (userId: string) => {
    deleteUserMutation.mutate({
      userId,
      adminPassword: adminPasswordForAction
    });
  };

  // Redirect if not admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <CardTitle className="text-red-600 dark:text-red-400">Acesso Negado</CardTitle>
            <CardDescription>
              Você não tem permissão para acessar o painel administrativo.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Este painel é restrito a administradores do sistema.
            </p>
            <Button 
              onClick={() => window.location.href = '/'}
              className="w-full"
              data-testid="button-go-home"
            >
              <Home className="h-4 w-4 mr-2" />
              Ir para Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Painel Administrativo
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  LAD Transporte - Gerenciamento de Sistema
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className={getRoleBadgeColor(userRole || '')}>
                {userRole === 'super_admin' ? 'Super Admin' : 
                 userRole === 'admin' ? 'Admin' : 
                 userRole}
              </Badge>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {(user as any)?.name || (user as any)?.email}
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = '/'}
                data-testid="button-dashboard"
              >
                <Home className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users" data-testid="tab-users">
              <Users className="h-4 w-4 mr-2" />
              Gerenciar Usuários
            </TabsTrigger>
            <TabsTrigger value="security" data-testid="tab-security">
              <Shield className="h-4 w-4 mr-2" />
              Segurança
            </TabsTrigger>
            <TabsTrigger value="system" data-testid="tab-system">
              <Settings className="h-4 w-4 mr-2" />
              Sistema
            </TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Gerenciamento de Usuários
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Controle os acessos e permissões dos funcionários
                </p>
              </div>
              {isSuperAdmin && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button data-testid="button-create-user">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Novo Usuário
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Criar Novo Usuário</DialogTitle>
                      <DialogDescription>
                        Adicione um novo funcionário ao sistema
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          placeholder="usuario@empresa.com"
                          data-testid="input-new-user-email"
                        />
                      </div>
                      <div>
                        <Label htmlFor="name">Nome Completo</Label>
                        <Input
                          id="name"
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          placeholder="Nome do funcionário"
                          data-testid="input-new-user-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="role">Nível de Permissão</Label>
                        <Select value={newUserRole} onValueChange={setNewUserRole}>
                          <SelectTrigger data-testid="select-new-user-role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="viewer">Visualizador</SelectItem>
                            <SelectItem value="operator">Operador</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            {isSuperAdmin && (
                              <SelectItem value="super_admin">Super Admin</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="admin-password">Senha Master</Label>
                        <Input
                          id="admin-password"
                          type="password"
                          value={adminPasswordForAction}
                          onChange={(e) => setAdminPasswordForAction(e.target.value)}
                          placeholder="Digite a senha master"
                          data-testid="input-admin-password-create"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        onClick={handleCreateUser}
                        disabled={createUserMutation.isPending}
                        data-testid="button-confirm-create-user"
                      >
                        {createUserMutation.isPending ? "Criando..." : "Criar Usuário"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {/* Users List */}
            <div className="grid gap-4">
              {usersLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto"></div>
                  <p className="text-gray-600 dark:text-gray-400 mt-2">Carregando usuários...</p>
                </div>
              ) : (
                Array.isArray(users) && users.map((userItem: User) => (
                  <Card key={userItem.id} data-testid={`user-card-${userItem.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                            <span className="text-orange-600 dark:text-orange-400 font-semibold">
                              {userItem.name?.charAt(0).toUpperCase() || userItem.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {userItem.name || userItem.email}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {userItem.email}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge className={getRoleBadgeColor(userItem.role)}>
                                {userItem.role === 'super_admin' ? 'Super Admin' :
                                 userItem.role === 'admin' ? 'Admin' :
                                 userItem.role === 'operator' ? 'Operador' :
                                 userItem.role === 'viewer' ? 'Visualizador' : userItem.role}
                              </Badge>
                              {getStatusIcon(userItem.status || 'active')}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="text-right text-sm text-gray-600 dark:text-gray-400">
                            <p>Criado: {formatDate(userItem.created_at)}</p>
                            {userItem.last_login && (
                              <p>Último acesso: {formatDate(userItem.last_login)}</p>
                            )}
                          </div>
                          {(isSuperAdmin || (userRole === 'admin' && userItem.role !== 'super_admin')) && userItem.id !== (user as any)?.id && (
                            <div className="flex space-x-2">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => setSelectedUser(userItem)}
                                    data-testid={`button-edit-user-${userItem.id}`}
                                  >
                                    <Settings className="h-4 w-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                  <DialogHeader>
                                    <DialogTitle>Alterar Permissão</DialogTitle>
                                    <DialogDescription>
                                      Modificar nível de acesso de {userItem.name || userItem.email}
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div>
                                      <Label>Permissão Atual</Label>
                                      <div className="mt-1">
                                        <Badge className={getRoleBadgeColor(userItem.role)}>
                                          {getRoleDescription(userItem.role)}
                                        </Badge>
                                      </div>
                                    </div>
                                    <div>
                                      <Label htmlFor="new-role">Nova Permissão</Label>
                                      <Select onValueChange={(value) => setSelectedUser({...userItem, role: value})}>
                                        <SelectTrigger data-testid="select-user-role">
                                          <SelectValue placeholder="Selecione nova permissão" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="viewer">Visualizador</SelectItem>
                                          <SelectItem value="operator">Operador</SelectItem>
                                          <SelectItem value="admin">Admin</SelectItem>
                                          {isSuperAdmin && (
                                            <SelectItem value="super_admin">Super Admin</SelectItem>
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div>
                                      <Label htmlFor="admin-password-role">Senha Master</Label>
                                      <Input
                                        id="admin-password-role"
                                        type="password"
                                        value={adminPasswordForAction}
                                        onChange={(e) => setAdminPasswordForAction(e.target.value)}
                                        placeholder="Digite a senha master"
                                        data-testid="input-admin-password-role"
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button
                                      onClick={() => selectedUser && handleRoleChange(selectedUser.id, selectedUser.role)}
                                      disabled={changeRoleMutation.isPending}
                                      data-testid="button-confirm-role-change"
                                    >
                                      {changeRoleMutation.isPending ? "Alterando..." : "Alterar Permissão"}
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                              {isSuperAdmin && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      className="text-red-600 hover:text-red-700"
                                      onClick={() => setSelectedUser(userItem)}
                                      data-testid={`button-delete-user-${userItem.id}`}
                                    >
                                      <UserMinus className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Remover Usuário</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Tem certeza que deseja remover {userItem.name || userItem.email}? Esta ação não pode ser desfeita.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <div className="my-4">
                                      <Label htmlFor="admin-password-delete">Senha Master</Label>
                                      <Input
                                        id="admin-password-delete"
                                        type="password"
                                        value={adminPasswordForAction}
                                        onChange={(e) => setAdminPasswordForAction(e.target.value)}
                                        placeholder="Digite a senha master"
                                        data-testid="input-admin-password-delete"
                                      />
                                    </div>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel onClick={() => setAdminPasswordForAction("")}>
                                        Cancelar
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeleteUser(userItem.id)}
                                        className="bg-red-600 hover:bg-red-700"
                                        data-testid="button-confirm-delete-user"
                                      >
                                        Remover
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Configurações de Segurança
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Gerencie a senha master e configurações de segurança do sistema
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Key className="h-5 w-5" />
                  <span>Alterar Senha Master</span>
                </CardTitle>
                <CardDescription>
                  A senha master é necessária para operações administrativas críticas
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Senha Atual</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={masterPasswordVisible ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Digite a senha master atual"
                      data-testid="input-current-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setMasterPasswordVisible(!masterPasswordVisible)}
                    >
                      {masterPasswordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="new-password">Nova Senha</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite a nova senha"
                    data-testid="input-new-password"
                  />
                </div>
                <div>
                  <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirme a nova senha"
                    data-testid="input-confirm-password"
                  />
                </div>
                <Button
                  onClick={handlePasswordChange}
                  disabled={changePasswordMutation.isPending}
                  data-testid="button-change-password"
                >
                  {changePasswordMutation.isPending ? "Alterando..." : "Alterar Senha"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* System Tab */}
          <TabsContent value="system" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Informações do Sistema
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Status e configurações gerais do sistema
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Status do Sistema</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      Operacional
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Usuários Ativos:</span>
                    <span>{Array.isArray(users) ? users.filter((u: User) => (u.status || 'active') === 'active').length : 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Última Atualização:</span>
                    <span>{formatDate(new Date().toISOString())}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Configurações</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {settingsLoading ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto"></div>
                    </div>
                  ) : (
                    Array.isArray(systemSettings) && systemSettings.map((setting: SystemSettings) => (
                      <div key={setting.key} className="space-y-2">
                        <div className="flex justify-between">
                          <span className="font-medium">{setting.description}</span>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          Alterado por: {setting.updated_by} em {formatDate(setting.updated_at)}
                        </div>
                        <Separator />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}