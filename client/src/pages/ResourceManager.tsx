import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import SystemMetrics from "@/components/SystemMetrics";
import ResourceAllocation from "@/components/ResourceAllocation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, HardDrive, Cpu, Loader2, Activity } from "lucide-react";
import type { SystemStatus } from "@shared/schema";

export default function ResourceManager() {
  const [hostCores, setHostCores] = useState<number>(64);
  const [hostMemory, setHostMemory] = useState<number>(128);

  // Fetch System Status from API
  const {
    data: systemStatus,
    isLoading: systemLoading,
    error: systemError
  } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
    refetchInterval: 5000,
  });

  // Fetch Host Resources
  const {
    data: hostResources,
    isLoading: hostLoading
  } = useQuery({
    queryKey: ["/api/host-resources"],
    refetchInterval: 10000,
  });

  const handleUpdateHostResources = async () => {
    try {
      await apiRequest('PUT', '/api/host-resources', {
        totalCores: hostCores,
        totalMemory: hostMemory,
        availableCores: hostCores - (systemStatus?.hostCapacity?.totalCores ? systemStatus.hostCapacity.totalCores - systemStatus.hostCapacity.availableCores : 0),
        availableMemory: hostMemory - (systemStatus?.hostCapacity?.totalMemory ? systemStatus.hostCapacity.totalMemory - systemStatus.hostCapacity.availableMemory : 0),
        updatedAt: new Date(),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/host-resources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
    } catch (error) {
      console.error('Update host resources failed:', error);
    }
  };

  if (systemLoading || hostLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin mr-2" />
        <span>Loading Resource Manager...</span>
      </div>
    );
  }

  if (systemError) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 text-red-500 mr-2" />
        <span className="text-red-500">Error loading Resource Manager</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Resource Manager
          </h1>
          <p className="text-muted-foreground">
            Configure and monitor system resources
          </p>
        </div>
      </div>

      {/* Resource Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total CPU Cores</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.hostCapacity?.totalCores || 0}</div>
            <p className="text-xs text-muted-foreground">Available cores</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Used CPU Cores</CardTitle>
            <Cpu className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">
              {(systemStatus?.hostCapacity?.totalCores || 0) - (systemStatus?.hostCapacity?.availableCores || 0)}
            </div>
            <p className="text-xs text-muted-foreground">Allocated to VGPUs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Memory</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.hostCapacity?.totalMemory || 0}GB</div>
            <p className="text-xs text-muted-foreground">Available RAM</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Used Memory</CardTitle>
            <HardDrive className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">
              {(systemStatus?.hostCapacity?.totalMemory || 0) - (systemStatus?.hostCapacity?.availableMemory || 0)}GB
            </div>
            <p className="text-xs text-muted-foreground">Allocated to VGPUs</p>
          </CardContent>
        </Card>
      </div>

      {/* Host Resource Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Host Resource Configuration</CardTitle>
          <p className="text-sm text-muted-foreground">
            Configure the total system resources available for virtual GPU allocation
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="host-cores">Total CPU Cores</Label>
              <Input
                id="host-cores"
                type="number"
                value={hostCores}
                onChange={(e) => setHostCores(Number(e.target.value))}
                min="1"
                max="256"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="host-memory">Total Memory (GB)</Label>
              <Input
                id="host-memory"
                type="number"
                value={hostMemory}
                onChange={(e) => setHostMemory(Number(e.target.value))}
                min="1"
                max="2048"
              />
            </div>
          </div>
          <Button onClick={handleUpdateHostResources} className="w-full md:w-auto">
            Update Host Resources
          </Button>
        </CardContent>
      </Card>

      {/* Resource Allocation */}
      <Card>
        <CardHeader>
          <CardTitle>Create Virtual GPU</CardTitle>
          <p className="text-sm text-muted-foreground">
            Allocate resources to create a new virtual GPU instance
          </p>
        </CardHeader>
        <CardContent>
          <ResourceAllocation
            availableCores={systemStatus?.hostCapacity?.availableCores || 0}
            availableMemory={systemStatus?.hostCapacity?.availableMemory || 0}
            onCreateVGPU={async (config) => {
              try {
                await apiRequest('POST', '/api/vgpus', config);
                queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
                queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
              } catch (error) {
                console.error('Create VGPU failed:', error);
              }
            }}
          />
        </CardContent>
      </Card>

      {/* System Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>System Overview</CardTitle>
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
    </div>
  );
}
