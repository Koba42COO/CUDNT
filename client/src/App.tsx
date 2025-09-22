import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import Dashboard from "@/pages/Dashboard";
import VirtualGPUs from "@/pages/VirtualGPUs";
import ComputeJobs from "@/pages/ComputeJobs";
import Performance from "@/pages/Performance";
import ResourceManager from "@/pages/ResourceManager";
import SystemLogs from "@/pages/SystemLogs";
import SystemStatus from "@/pages/SystemStatus";
import PythonBridge from "@/pages/PythonBridge";
import UserSettings from "@/pages/UserSettings";
import Documentation from "@/pages/Documentation";
import WallaceTransform from "@/pages/WallaceTransform";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/vgpus" component={VirtualGPUs} />
      <Route path="/jobs" component={ComputeJobs} />
      <Route path="/performance" component={Performance} />
      <Route path="/resources" component={ResourceManager} />
      <Route path="/logs" component={SystemLogs} />
      <Route path="/status" component={SystemStatus} />
      <Route path="/bridge" component={PythonBridge} />
      <Route path="/docs" component={Documentation} />
      <Route path="/settings" component={UserSettings} />
      <Route path="/wallace" component={WallaceTransform} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="cudnt-theme">
        <TooltipProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar />
              <div className="flex flex-col flex-1">
                <header className="flex items-center justify-between p-4 border-b bg-background">
                  <div className="flex items-center gap-4">
                    <SidebarTrigger data-testid="button-sidebar-toggle" />
                    <div className="text-sm text-muted-foreground">
                      O(n²) → O(n^1.44) Complexity Reduction Active
                    </div>
                  </div>
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-auto">
                  <Router />
                </main>
              </div>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}