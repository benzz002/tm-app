import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Redirect, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { SalesRepProvider, useSalesRep } from "./contexts/SalesRepContext";
import { Loader2 } from "lucide-react";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import TransactionForm from "./pages/TransactionForm";
import TransactionDetail from "./pages/TransactionDetail";
import Export from "./pages/Export";
import Analysis from "./pages/Analysis";
import SalesRepAnalytics from "./pages/SalesRepAnalytics";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { salesRep, isLoading } = useSalesRep();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!salesRep) {
    return <Redirect to={`/login?redirect=${encodeURIComponent(location)}`} />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/transactions">
        {() => <ProtectedRoute component={Transactions} />}
      </Route>
      <Route path="/transactions/new">
        {() => <ProtectedRoute component={TransactionForm} />}
      </Route>
      <Route path="/transactions/edit/:id">
        {() => <ProtectedRoute component={TransactionForm} />}
      </Route>
      <Route path="/transactions/:id">
        {() => <ProtectedRoute component={TransactionDetail} />}
      </Route>
      <Route path="/export">
        {() => <ProtectedRoute component={Export} />}
      </Route>
      <Route path="/analysis">
        {() => <ProtectedRoute component={Analysis} />}
      </Route>
      <Route path="/analytics">
        {() => <ProtectedRoute component={SalesRepAnalytics} />}
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable={true}>
        <TooltipProvider>
          <SalesRepProvider>
            <Toaster position="top-center" richColors />
            <Router />
          </SalesRepProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
