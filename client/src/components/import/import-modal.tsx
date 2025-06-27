import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  CloudUpload, 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle, 
  X, 
  Download,
  Upload
} from "lucide-react";
import { IMPORT_TYPE_LABELS } from "@/lib/constants";

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  importType: string;
  onSuccess: (result: any) => void;
}

export default function ImportModal({ isOpen, onClose, importType, onSuccess }: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importStatus, setImportStatus] = useState<'idle' | 'uploading' | 'processing' | 'success' | 'error'>('idle');
  const [importResult, setImportResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const { toast } = useToast();

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      setImportStatus('uploading');
      setUploadProgress(30);

      const response = await fetch(`/api/import/${importType}`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      setUploadProgress(70);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Falha na importação');
      }

      setUploadProgress(100);
      setImportStatus('processing');

      const result = await response.json();
      return result;
    },
    onSuccess: (result) => {
      setImportStatus('success');
      setImportResult(result);
      onSuccess(result);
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
      
      setImportStatus('error');
      setErrorMessage((error as Error).message);
      setUploadProgress(0);
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          title: "Arquivo muito grande",
          description: "O arquivo deve ter no máximo 10MB",
          variant: "destructive",
        });
        return;
      }

      const allowedTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
        'application/csv'
      ];

      if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.csv')) {
        toast({
          title: "Formato inválido",
          description: "Apenas arquivos .xlsx e .csv são permitidos",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
      setImportStatus('idle');
      setErrorMessage("");
      setUploadProgress(0);
    }
  };

  const handleImport = () => {
    if (selectedFile) {
      importMutation.mutate(selectedFile);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch(`/api/templates/${importType}`, {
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
      a.download = `modelo_${importType}.xlsx`;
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

  const handleClose = () => {
    setSelectedFile(null);
    setImportStatus('idle');
    setImportResult(null);
    setErrorMessage("");
    setUploadProgress(0);
    onClose();
  };

  const isProcessing = importStatus === 'uploading' || importStatus === 'processing';

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Importar {IMPORT_TYPE_LABELS[importType as keyof typeof IMPORT_TYPE_LABELS]}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* File Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selecionar Arquivo
              </label>
              <div 
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  selectedFile 
                    ? 'border-green-300 bg-green-50' 
                    : 'border-gray-300 hover:border-primary/50 hover:bg-gray-50'
                }`}
              >
                {selectedFile ? (
                  <div className="space-y-3">
                    <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
                    <div>
                      <p className="font-medium text-gray-900">{selectedFile.name}</p>
                      <p className="text-sm text-gray-600">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedFile(null)}
                      disabled={isProcessing}
                    >
                      Remover Arquivo
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <CloudUpload className="h-12 w-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-700 mb-2">
                        Arraste e solte o arquivo aqui
                      </p>
                      <p className="text-sm text-gray-500 mb-4">
                        ou clique para selecionar
                      </p>
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                        disabled={isProcessing}
                      />
                      <Button
                        variant="outline"
                        onClick={() => document.getElementById('file-upload')?.click()}
                        disabled={isProcessing}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Selecionar Arquivo
                      </Button>
                    </div>
                    <p className="text-xs text-gray-500">
                      Formatos suportados: .xlsx, .csv (máx. 10MB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Download Template */}
            <Alert>
              <FileSpreadsheet className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  Não tem um arquivo? Baixe o modelo de importação para {IMPORT_TYPE_LABELS[importType as keyof typeof IMPORT_TYPE_LABELS]}.
                </span>
                <Button
                  variant="link"
                  size="sm"
                  onClick={handleDownloadTemplate}
                  className="text-primary hover:underline p-0 h-auto"
                >
                  <Download className="mr-1 h-3 w-3" />
                  Baixar Modelo
                </Button>
              </AlertDescription>
            </Alert>
          </div>

          {/* Progress Bar */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {importStatus === 'uploading' ? 'Enviando arquivo...' : 'Processando dados...'}
                </span>
                <span className="text-gray-900">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="w-full" />
            </div>
          )}

          {/* Status Messages */}
          {importStatus === 'success' && importResult && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                <div className="flex items-center justify-between">
                  <span>
                    Importação concluída com sucesso! {importResult.imported} registros foram importados.
                  </span>
                  <Badge className="lad-status-delivered">
                    {importResult.imported} importados
                  </Badge>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {importStatus === 'error' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {errorMessage || "Ocorreu um erro durante a importação. Verifique o formato do arquivo e tente novamente."}
              </AlertDescription>
            </Alert>
          )}

          {/* Format Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-blue-900 mb-1">Instruções de Formato</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Use o modelo fornecido para garantir o formato correto</li>
                  <li>• Certifique-se de que todas as colunas obrigatórias estão preenchidas</li>
                  <li>• Remova linhas vazias antes da importação</li>
                  <li>• Verifique se os dados estão no formato adequado (datas, números, etc.)</li>
                  <li>• Para relacionamentos, use IDs válidos existentes no sistema</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4">
            <Button 
              variant="outline" 
              onClick={handleClose}
              disabled={isProcessing}
            >
              {importStatus === 'success' ? 'Fechar' : 'Cancelar'}
            </Button>
            {importStatus !== 'success' && (
              <Button 
                onClick={handleImport}
                disabled={!selectedFile || isProcessing}
                className="lad-button-primary"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {importStatus === 'uploading' ? 'Enviando...' : 'Processando...'}
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Importar Dados
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
