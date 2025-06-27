import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Truck, BarChart3, MapPin, Shield, Users, FileText } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-primary rounded-lg w-10 h-10 flex items-center justify-center">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl text-gray-900">LAD TRANSPORTE</h1>
                <p className="text-xs text-gray-500">Sistema de Gestão de Transporte</p>
              </div>
            </div>
            <Button onClick={handleLogin} className="lad-button-primary">
              Entrar no Sistema
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary/10 to-primary/20 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Sistema de Gestão de
              <span className="text-primary block">Transporte</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Gerencie sua transportadora com eficiência. Controle pedidos, otimize rotas,
              acompanhe entregas em tempo real e maximize seus resultados.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={handleLogin} size="lg" className="lad-button-primary text-lg px-8 py-4">
                Acessar Sistema
              </Button>
              <Button variant="outline" size="lg" className="text-lg px-8 py-4">
                Saiba Mais
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Funcionalidades Completas
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Todas as ferramentas que você precisa para gerenciar sua transportadora
              de forma eficiente e profissional.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <BarChart3 className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Dashboard Inteligente
                </h3>
                <p className="text-gray-600">
                  Visualize KPIs em tempo real, acompanhe performance e tome decisões
                  baseadas em dados.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <MapPin className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Rastreamento em Tempo Real
                </h3>
                <p className="text-gray-600">
                  Acompanhe suas entregas em tempo real e mantenha seus clientes
                  sempre informados.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <FileText className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Gestão de Pedidos
                </h3>
                <p className="text-gray-600">
                  Controle completo dos pedidos, desde a criação até a entrega final
                  ao cliente.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Gestão de Equipe
                </h3>
                <p className="text-gray-600">
                  Gerencie motoristas, veículos e clientes em um só lugar, com controle
                  total de informações.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Segurança e Controle
                </h3>
                <p className="text-gray-600">
                  Sistema seguro com controle de acesso por usuário e backup automático
                  de dados.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-8">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <FileText className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Importação de Dados
                </h3>
                <p className="text-gray-600">
                  Importe dados de planilhas Excel/CSV e exporte relatórios
                  personalizados.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pronto para otimizar sua transportadora?
          </h2>
          <p className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
            Comece a usar o sistema LAD TRANSPORTE hoje mesmo e transforme
            a gestão da sua empresa.
          </p>
          <Button 
            onClick={handleLogin} 
            size="lg" 
            variant="secondary"
            className="text-lg px-8 py-4"
          >
            Entrar no Sistema
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="bg-primary rounded-lg w-10 h-10 flex items-center justify-center">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-white">LAD TRANSPORTE</h3>
                <p className="text-sm text-gray-400">Sistema de Gestão de Transporte</p>
              </div>
            </div>
            <p className="text-gray-400">
              © 2024 LAD TRANSPORTE. Sistema desenvolvido para otimizar a gestão de transportadoras.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
