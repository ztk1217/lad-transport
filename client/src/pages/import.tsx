import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/header";
import ImportModal from "@/components/import/import-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FolderInput, Download, Upload, FileSpreadsheet, Database, CheckCircle, AlertCircle } from "lucide-react";
import { IMPORT_TYPES, IMPORT_TYPE_LABELS } from "@/lib/constants";

interface ImportType {
  type: string;
  label: string;
  description: string;
  icon: React.ComponentType<any>;
  fields: string[];
}

const importTypes: ImportType[] = [
  {
    type: IMPORT_TYPES.CUSTOMERS,
    label: IMPORT_TYPE_LABELS[IMPORT_TYPES.CUSTOMERS],
    description: "Importe dados de clientes com informações de contato e endereço",
    icon: Database,
    fields: ["Nome", "Documento", "Email", "Telefone", "Endereço", "Cidade", "Estado", "CEP"]
  },
  {
    type: IMPORT_TYPES.DRIVERS,
    label: IMPORT_TYPE_LABELS[IMPORT_TYPES.DRIVERS],
    description: "Importe dados de motoristas com informações da CNH",
    icon: Database,
    fields: ["Nome", "CPF", "CNH", "Categoria", "Telefone", "Email", "Endereço", "Cidade", "Estado"]
  },
  {
    type: IMPORT_TYPES.VEHICLES,
    label: IMPORT_TYPE_LABELS[IMPORT_TYPES.VEHICLES],
    description: "Importe dados da frota de veículos",
    icon: Database,
    fields: ["Placa", "Modelo", "Marca", "Ano", "Capacidade", "Combustível"]
  },
  {
    type: IMPORT_TYPES.ORDERS,
    label: IMPORT_TYPE_LABELS[IMPORT_TYPES.ORDERS],
    description: "Importe pedidos de transporte",
    icon: Database,
    fields: ["Cliente ID", "Motorista ID", "Veículo ID", "Origem", "Destino", "Valor", "Status"]
  }
];

export default function Import() {
  const [selectedType, setSelectedType] = useState<string>("");
  const [showImportModal, setShowImportModal] = useState(false);
  const [importHistory, setImportHistory] = useState<any[]>([]);
  
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const handleImport = (type: string) => {
    setSelectedType(type);
    setShowImportModal(true);
  };

  const handleDownloadTemplate = async (type: string) => {
    try {
      const response = await fetch(`/api/templates/${type}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Falha ao baixar modelo');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `modelo_${type}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Sucesso",
        description: "Modelo baixado com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao baixar modelo. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleImportSuccess = (result: any) => {
    // Add to import history
    const historyEntry = {
      id: Date.now(),
      type: selectedType,
      timestamp: new Date(),
      imported: result.imported,
      status: 'success'
    };
    setImportHistory(prev => [historyEntry, ...prev.slice(0, 9)]); // Keep last 10 entries
    
    setShowImportModal(false);
    setSelectedType("");
    
    toast({
      title: "Importação Concluída",
      description: `${result.imported} registros importados com sucesso!`,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Importar Dados" 
        subtitle="Importe dados de planilhas Excel ou CSV"
      />

      <div className="p-4 md:p-6 space-y-6 md:space-y-8">
        {/* Import Types Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {importTypes.map((importType) => {
            const Icon = importType.icon;
            return (
              <Card key={importType.type} className="lad-card hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary/10 rounded-lg p-3">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {importType.label}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        {importType.description}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Campos suportados:</h4>
                    <div className="flex flex-wrap gap-1">
                      {importType.fields.map((field) => (
                        <Badge key={field} variant="secondary" className="text-xs">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      onClick={() => handleImport(importType.type)}
                      className="lad-button-primary flex-1"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Importar
                    </Button>
                    <Button 
                      onClick={() => handleDownloadTemplate(importType.type)}
                      variant="outline"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Modelo
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Instructions Card */}
        <Card className="lad-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
              <FileSpreadsheet className="mr-2 h-5 w-5" />
              Como Importar Dados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Download className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">1. Baixe o Modelo</h3>
                <p className="text-sm text-gray-600">
                  Clique em "Modelo" para baixar a planilha com o formato correto para cada tipo de dados.
                </p>
              </div>
              
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <FileSpreadsheet className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">2. Preencha os Dados</h3>
                <p className="text-sm text-gray-600">
                  Complete a planilha com seus dados seguindo exatamente o formato do modelo baixado.
                </p>
              </div>
              
              <div className="text-center">
                <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Upload className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-2">3. Importe o Arquivo</h3>
                <p className="text-sm text-gray-600">
                  Clique em "Importar" e selecione seu arquivo preenchido para carregar os dados.
                </p>
              </div>
            </div>

            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Dicas Importantes</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Certifique-se de que os dados estão no formato correto</li>
                    <li>• Remova linhas vazias antes de importar</li>
                    <li>• Use apenas os formatos .xlsx ou .csv</li>
                    <li>• Verifique se não há caracteres especiais nos dados</li>
                    <li>• O arquivo deve ter no máximo 10MB</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Import History */}
        {importHistory.length > 0 && (
          <Card className="lad-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Histórico de Importações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {importHistory.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {IMPORT_TYPE_LABELS[entry.type as keyof typeof IMPORT_TYPE_LABELS]}
                        </p>
                        <p className="text-xs text-gray-600">
                          {entry.timestamp.toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <Badge className="lad-status-delivered">
                      {entry.imported} registros
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Import Modal */}
      <ImportModal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setSelectedType("");
        }}
        importType={selectedType}
        onSuccess={handleImportSuccess}
      />
    </div>
  );
}
