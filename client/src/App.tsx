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
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/layout/sidebar";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  // Check if accessing admin routes
  const currentPath = window.location.pathname;
  if (currentPath === "/admin-login") {
    return <AdminLogin />;
  }
  if (currentPath === "/admin") {
    return <AdminPanel />;
  }

  if (isLoading || !isAuthenticated) {
    return (
      <Switch>
        <Route path="/" component={NewLanding} />
        <Route path="/admin-login" component={AdminLogin} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 md:ml-64">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/tracking" component={Tracking} />
          <Route path="/vehicles" component={Vehicles} />
          <Route path="/drivers" component={Drivers} />
          <Route path="/customers" component={Customers} />
          <Route path="/freights" component={Freights} />
          <Route path="/freight-prices" component={FreightPrices} />
          <Route path="/freight-reports" component={FreightReports} />
          <Route path="/expenses" component={Expenses} />
          <Route path="/import" component={Import} />
          <Route path="/reports" component={Reports} />
          <Route path="/settings" component={Settings} />
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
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
