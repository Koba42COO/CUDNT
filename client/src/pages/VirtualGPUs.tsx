import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
// Import your domain-specific components
import SystemMetrics from "@/components/SystemMetrics";
import VirtualGPUCard from "@/components/VirtualGPUCard";
import ComputeJobCard from "@/components/ComputeJobCard";
import PerformanceChart from "@/components/PerformanceChart";
import ResourceAllocation from "@/components/ResourceAllocation";
import LogViewer from "@/components/LogViewer";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Cpu, Zap, CheckCircle, Loader2 } from "lucide-react";
import type { VirtualGPUResponse, ComputeJobResponse, SystemStatus } from "@shared/schema";

// Helper function to format duration - customize for your domain
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
}

export default function VirtualGPUs() {
  // Fetch primary entities from API
  const {
    data: vgpus = [],
    isLoading: vgpusLoading,
    error: vgpusError
  } = useQuery<VirtualGPUResponse[]>({
    queryKey: ["/api/vgpus"],
    refetchInterval: 5000, // Refresh interval in ms
  });

  // Fetch jobs/tasks from API
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    error: jobsError
  } = useQuery<ComputeJobResponse[]>({
    queryKey: ["/api/jobs"],
    refetchInterval: 2000, // Refresh interval in ms for job updates
  });

  // Fetch System Status from API
  const {
    data: systemStatus,
    isLoading: systemLoading,
    error: systemError
  } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
    refetchInterval: 5000, // Refresh interval in ms
  });

  // Generate performance data from system status - customize metrics
  const performanceData = systemStatus ? [
    {
      time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      cpuUtilization: systemStatus.cpuUtilization,
      memoryUsage: systemStatus.memoryUtilization,
      throughput: systemStatus.throughput,
      activeJobs: systemStatus.runningJobs
    }
  ] : [];

  // Fetch System Logs from API
  const {
    data: logs = [],
    isLoading: logsLoading,
    error: logsError
  } = useQuery<any[]>({
    queryKey: ["/api/logs"],
    refetchInterval: 10000, // Refresh interval in ms
  });

  // Show loading state
  if (vgpusLoading || jobsLoading || systemLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-vgpus">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading Virtual GPUs...</span>
      </div>
    );
  }

  // Show error state
  if (vgpusError || jobsError || systemError) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="error-vgpus">
        <Activity className="h-8 w-8 text-red-500" />
        <span className="ml-2 text-red-500">
          Error loading Virtual GPUs: {(vgpusError as any)?.message || (jobsError as any)?.message || (systemError as any)?.message}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="vgpus-main">
      {/* System Status Header */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total VGPUs</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.totalVGPUs || 0}</div>
            <p className="text-xs text-muted-foreground">Configured virtual GPUs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active VGPUs</CardTitle>
            <CheckCircle className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{systemStatus?.activeVGPUs || 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running Jobs</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.runningJobs || 0}</div>
            <p className="text-xs text-muted-foreground">Active compute jobs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Load</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStatus?.cpuUtilization || 0}%</div>
            <p className="text-xs text-muted-foreground">System utilization</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* System Metrics */}
        <div className="md:col-span-2 lg:col-span-2">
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
        </div>

        {/* Performance Chart */}
        <div className="md:col-span-2 lg:col-span-1">
          <PerformanceChart
            data={performanceData}
          />
        </div>

        {/* Virtual GPUs */}
        <div className="md:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Virtual GPU Instances</h2>
            <Badge variant="outline">{vgpus.length}</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {vgpus.map((vgpu) => (
              <VirtualGPUCard
                key={vgpu.id}
                id={vgpu.id}
                name={vgpu.name}
                cores={vgpu.cores}
                utilization={vgpu.utilization || 0}
                status={(vgpu.status as "active" | "idle" | "error" | "disabled") || "idle"}
                memory={{
                  used: vgpu.memoryUsed || 0,
                  total: vgpu.memory || 0
                }}
                onToggle={async (id) => {
                  // Handle toggle action - check current status and call appropriate endpoint
                  const vgpu = vgpus.find(v => v.id === id);
                  if (!vgpu) return;

                  const action = vgpu.status === "active" ? "stop" : "start";
                  try {
                    await apiRequest('POST', `/api/vgpus/${id}/${action}`);
                    queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
                  } catch (error) {
                    console.error(`${action} VGPU failed:`, error);
                  }
                }}
                vgpu={vgpu}
                onConfigure={(id) => {
                  // Configuration handled by VGPUConfigDialog
                }}
              />
            ))}
          </div>
        </div>

        {/* Active Jobs */}
        <div className="md:col-span-2 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Active Compute Jobs</h2>
            <Badge variant="outline">{jobs.length}</Badge>
          </div>
          <div className="space-y-4">
            {jobs.slice(0, 5).map((job) => (
              <ComputeJobCard
                key={job.id}
                id={job.id}
                name={job.name}
                status={(job.status as "running" | "queued" | "completed" | "failed" | "paused") || "queued"}
                progress={job.progress || 0}
                duration={formatDuration(job.duration || 0)}
                vgpuId={job.vgpuId || "unassigned"}
                priority={(job.priority as "high" | "medium" | "low") || "medium"}
                onAction={async (id, action) => {
                  // Handle job action
                  try {
                    await apiRequest('POST', `/api/jobs/${id}/${action}`);
                    queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
                  } catch (error) {
                    console.error(`${action} job failed:`, error);
                  }
                }}
              />
            ))}
          </div>
        </div>

        {/* Resource Allocation */}
        <div className="md:col-span-2 lg:col-span-1">
          <ResourceAllocation
            availableCores={systemStatus?.hostCapacity?.availableCores || 0}
            availableMemory={systemStatus?.hostCapacity?.availableMemory || 0}
            onCreateVGPU={async (config) => {
              try {
                await apiRequest('POST', '/api/vgpus', config);
                queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
              } catch (error) {
                console.error('Create VGPU failed:', error);
              }
            }}
          />
        </div>

        {/* System Logs */}
        <div className="md:col-span-2 lg:col-span-3">
          <LogViewer
            logs={logs}
            onExport={() => console.log('Export logs')}
          />
        </div>
      </div>
    </div>
  );
}
