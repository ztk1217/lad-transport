import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NewLanding from "@/pages/new-landing";
import AdminLogin from "@/pages/admin-login";
import AdminPanel from "@/pages/admin";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Tracking from "@/pages/tracking";
import Expenses from "@/pages/expenses";
import Vehicles from "@/pages/vehicles";
import Drivers from "@/pages/drivers";
import Customers from "@/pages/customers";
import Import from "@/pages/import";
import Reports from "@/pages/reports";
import Freights from "@/pages/freights";
import FreightPrices from "@/pages/freight-prices";
import FreightReports from "@/pages/freight-reports";
import Settings from "@/pages/settings";
import AdminDashboard from "@/pages/admin-dashboard";
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/layout/sidebar";

// Private route wrapper component
function PrivateRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    window.location.href = "/admin-login";
    return null;
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 md:ml-64">
        <Component />
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/login" component={AdminLogin} />
      <Route path="/admin" component={AdminPanel} />
      
      {/* Dedicated Admin Dashboard - separate from main menu */}
      <Route path="/admin-dashboard" component={AdminDashboard} />
      
      {/* Private routes */}
      <Route path="/" component={() => <PrivateRoute component={Dashboard} />} />
      <Route path="/tracking" component={() => <PrivateRoute component={Tracking} />} />
      <Route path="/vehicles" component={() => <PrivateRoute component={Vehicles} />} />
      <Route path="/drivers" component={() => <PrivateRoute component={Drivers} />} />
      <Route path="/customers" component={() => <PrivateRoute component={Customers} />} />
      <Route path="/freights" component={() => <PrivateRoute component={Freights} />} />
      <Route path="/freight-prices" component={() => <PrivateRoute component={FreightPrices} />} />
      <Route path="/freight-reports" component={() => <PrivateRoute component={FreightReports} />} />
      <Route path="/expenses" component={() => <PrivateRoute component={Expenses} />} />
      <Route path="/import" component={() => <PrivateRoute component={Import} />} />
      <Route path="/reports" component={() => <PrivateRoute component={Reports} />} />
      <Route path="/settings" component={() => <PrivateRoute component={Settings} />} />
      
      {/* Landing for unauthenticated users */}
      <Route component={NewLanding} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
