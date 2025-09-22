import { useQuery } from "@tanstack/react-query";
import SystemMetrics from "@/components/SystemMetrics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, Cpu, HardDrive, Zap, Server, Loader2 } from "lucide-react";
import type { SystemStatus } from "@shared/schema";

export default function SystemStatus() {
  // Fetch System Status from API
  const {
    data: systemStatus,
    isLoading: systemLoading,
    error: systemError
  } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
    refetchInterval: 2000, // Refresh every 2 seconds for status
  });

  if (systemLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin mr-2" />
        <span>Loading System Status...</span>
      </div>
    );
  }

  if (systemError) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 text-red-500 mr-2" />
        <span className="text-red-500">Error loading System Status</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Server className="h-6 w-6" />
            System Status
          </h1>
          <p className="text-muted-foreground">
            Real-time system health and performance overview
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
        >
          Refresh Status
        </Button>
      </div>

      {/* Primary Status Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Load</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.systemLoad || 0}%</div>
            <p className="text-xs text-muted-foreground">Overall system utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Utilization</CardTitle>
            <Cpu className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{systemStatus?.cpuUtilization || 0}%</div>
            <p className="text-xs text-muted-foreground">Processor usage</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <HardDrive className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{systemStatus?.memoryUtilization || 0}%</div>
            <p className="text-xs text-muted-foreground">RAM utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Throughput</CardTitle>
            <Zap className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-3">{systemStatus?.throughput || 0}</div>
            <p className="text-xs text-muted-foreground">Operations per second</p>
          </CardContent>
        </Card>
      </div>

      {/* VGPU and Job Status */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total VGPUs</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.totalVGPUs || 0}</div>
            <p className="text-xs text-muted-foreground">Configured virtual GPUs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active VGPUs</CardTitle>
            <Server className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{systemStatus?.activeVGPUs || 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running Jobs</CardTitle>
            <Zap className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{systemStatus?.runningJobs || 0}</div>
            <p className="text-xs text-muted-foreground">Active compute jobs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Queued Jobs</CardTitle>
            <Activity className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-3">{systemStatus?.queuedJobs || 0}</div>
            <p className="text-xs text-muted-foreground">Waiting to execute</p>
          </CardContent>
        </Card>
      </div>

      {/* Host Capacity */}
      <Card>
        <CardHeader>
          <CardTitle>Host System Capacity</CardTitle>
          <p className="text-sm text-muted-foreground">
            Physical system resources and current allocation
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">CPU Cores</span>
                <div className="text-right">
                  <div className="text-lg font-bold">
                    {systemStatus?.hostCapacity?.availableCores || 0} / {systemStatus?.hostCapacity?.totalCores || 0}
                  </div>
                  <div className="text-xs text-muted-foreground">Available / Total</div>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Memory</span>
                <div className="text-right">
                  <div className="text-lg font-bold">
                    {systemStatus?.hostCapacity?.availableMemory || 0}GB / {systemStatus?.hostCapacity?.totalMemory || 0}GB
                  </div>
                  <div className="text-xs text-muted-foreground">Available / Total</div>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">CPU Allocation</span>
                <span className="text-sm font-mono">
                  {((systemStatus?.hostCapacity?.totalCores || 0) - (systemStatus?.hostCapacity?.availableCores || 0)) || 0} cores used
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Memory Allocation</span>
                <span className="text-sm font-mono">
                  {((systemStatus?.hostCapacity?.totalMemory || 0) - (systemStatus?.hostCapacity?.availableMemory || 0)) || 0}GB used
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed System Metrics</CardTitle>
          <p className="text-sm text-muted-foreground">
            Comprehensive system performance and resource utilization
          </p>
        </CardHeader>
        <CardContent>
          <SystemMetrics
            totalCores={systemStatus?.hostCapacity?.totalCores || 0}
            activeCores={(systemStatus?.hostCapacity?.totalCores || 0) - (systemStatus?.hostCapacity?.availableCores || 0)}
            totalMemory={systemStatus?.hostCapacity?.totalMemory || 0}
            usedMemory={(systemStatus?.hostCapacity?.totalMemory || 0) - (systemStatus?.hostCapacity?.availableMemory || 0)}
            activeVGPUs={systemStatus?.activeVGPUs || 0}
            totalVGPUs={systemStatus?.totalVGPUs || 0}
            runningJobs={systemStatus?.runningJobs || 0}
            queuedJobs={systemStatus?.queuedJobs || 0}
            throughput={systemStatus?.throughput || 0}
            systemLoad={systemStatus?.systemLoad || 0}
          />
        </CardContent>
      </Card>

      {/* Status Summary */}
      <Card>
        <CardHeader>
          <CardTitle>System Health Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            <Badge variant="outline" className="px-3 py-1">
              System Load: {systemStatus?.systemLoad || 0 < 50 ? "Optimal" : systemStatus?.systemLoad || 0 < 80 ? "Moderate" : "High"}
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              CPU: {systemStatus?.cpuUtilization || 0 < 70 ? "Healthy" : systemStatus?.cpuUtilization || 0 < 90 ? "Busy" : "Overloaded"}
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              Memory: {systemStatus?.memoryUtilization || 0 < 80 ? "Good" : "Critical"}
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              VGPUs: {systemStatus?.activeVGPUs || 0}/{systemStatus?.totalVGPUs || 0} Active
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              Jobs: {systemStatus?.runningJobs || 0} Running, {systemStatus?.queuedJobs || 0} Queued
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
