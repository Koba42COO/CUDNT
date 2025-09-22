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
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, TrendingUp, Cpu, Zap, Loader2 } from "lucide-react";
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

export default function Performance() {
  const [timeRange, setTimeRange] = useState<string>("1h");

  // Fetch primary entities from API
  const {
    data: systemStatus,
    isLoading: systemLoading,
    error: systemError
  } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
    refetchInterval: 2000, // Refresh interval in ms for performance data
  });

  // Fetch jobs/tasks from API
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    error: jobsError
  } = useQuery<ComputeJobResponse[]>({
    queryKey: ["/api/jobs"],
    refetchInterval: 5000, // Refresh interval in ms
  });

  // Fetch Virtual GPUs
  const {
    data: vgpus = [],
    isLoading: vgpusLoading,
    error: vgpusError
  } = useQuery<VirtualGPUResponse[]>({
    queryKey: ["/api/vgpus"],
    refetchInterval: 5000,
  });

  // Fetch System Logs from API
  const {
    data: logs = [],
    isLoading: logsLoading,
    error: logsError
  } = useQuery<any[]>({
    queryKey: ["/api/logs"],
    refetchInterval: 10000, // Refresh interval in ms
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

  // Show loading state
  if (systemLoading || jobsLoading || vgpusLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-performance">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading Performance Data...</span>
      </div>
    );
  }

  // Show error state
  if (systemError || jobsError || vgpusError) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="error-performance">
        <Activity className="h-8 w-8 text-red-500" />
        <span className="ml-2 text-red-500">
          Error loading Performance: {(systemError as any)?.message || (jobsError as any)?.message || (vgpusError as any)?.message}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="performance-main">
      {/* Performance Header */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Utilization</CardTitle>
            <Cpu className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{systemStatus?.cpuUtilization || 0}%</div>
            <p className="text-xs text-muted-foreground">Current processor usage</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Activity className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{systemStatus?.memoryUtilization || 0}%</div>
            <p className="text-xs text-muted-foreground">RAM utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Throughput</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-3">{systemStatus?.throughput || 0}</div>
            <p className="text-xs text-muted-foreground">Operations per second</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
            <Zap className="h-4 w-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-4">{systemStatus?.runningJobs || 0}</div>
            <p className="text-xs text-muted-foreground">Currently executing</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex gap-4 items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Time Range:</span>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5m">Last 5 minutes</SelectItem>
              <SelectItem value="15m">Last 15 minutes</SelectItem>
              <SelectItem value="1h">Last hour</SelectItem>
              <SelectItem value="6h">Last 6 hours</SelectItem>
              <SelectItem value="24h">Last 24 hours</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          onClick={() => {
            // Refresh all data
            queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
            queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
            queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
          }}
          className="ml-auto"
        >
          Refresh Data
        </Button>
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

        {/* VGPU Performance */}
        <div className="md:col-span-2 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Virtual GPU Performance</h2>
            <Badge variant="outline">{vgpus.length} VGPUs</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {vgpus.map((vgpu) => (
              <Card key={vgpu.id} className="hover-elevate">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{vgpu.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>CPU Utilization</span>
                      <span className="font-mono">{vgpu.utilization || 0}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Memory</span>
                      <span className="font-mono">{vgpu.memoryUsed || 0}GB / {vgpu.memory}GB</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Status</span>
                      <Badge variant="outline" className={
                        vgpu.status === "active" ? "bg-chart-1 text-white" :
                        vgpu.status === "idle" ? "bg-muted" :
                        vgpu.status === "error" ? "bg-destructive text-white" : "bg-muted"
                      }>
                        {vgpu.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Active Jobs Performance */}
        <div className="md:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Active Job Performance</h2>
            <Badge variant="outline">{jobs.filter(j => j.status === "running").length}</Badge>
          </div>
          <div className="space-y-4">
            {jobs.filter(job => job.status === "running").slice(0, 3).map((job) => (
              <Card key={job.id} className="hover-elevate">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{job.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span className="font-mono">{job.progress || 0}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Duration</span>
                      <span className="font-mono">{formatDuration(job.duration || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>VGPU</span>
                      <span className="font-mono">{job.vgpuId || "unassigned"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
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
