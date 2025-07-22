import { Truck, Shield, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function NewLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="absolute top-0 right-0 p-6">
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          {/* Logo and Company Name */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-primary rounded-full mb-6">
              <Truck className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2">LAD TRANSPORTE</h1>
            <p className="text-slate-300 text-lg">Sistema de Gestão de Transportes</p>
          </div>

          {/* Login Card */}
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-semibold text-white mb-2">Acesso ao Sistema</h2>
                <p className="text-slate-300">Entre com sua conta para continuar</p>
              </div>

              <div className="space-y-4">
                <Button 
                  onClick={() => window.location.href = '/api/login'}
                  className="w-full bg-primary hover:bg-primary/90 text-white py-3 text-lg"
                  size="lg"
                >
                  Entrar no Sistema
                </Button>

                <div className="text-center">
                  <Button 
                    variant="link" 
                    onClick={() => window.location.href = '/admin-login'}
                    className="text-slate-300 hover:text-primary"
                  >
                    Área do Administrador
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Features */}
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            <div className="text-slate-300">
              <Truck className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-sm">Gestão de Fretes</p>
            </div>
            <div className="text-slate-300">
              <BarChart3 className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-sm">Relatórios</p>
            </div>
            <div className="text-slate-300">
              <Shield className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-sm">Segurança</p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-slate-400 text-sm">
            <p>&copy; 2025 LAD Transporte. Todos os direitos reservados.</p>
          </div>
        </div>
      </div>
    </div>
  );
}