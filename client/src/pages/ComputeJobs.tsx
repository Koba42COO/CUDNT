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
import { Activity, Zap, Clock, Play, Loader2 } from "lucide-react";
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

export default function ComputeJobs() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  // Fetch primary entities from API
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    error: jobsError
  } = useQuery<ComputeJobResponse[]>({
    queryKey: ["/api/jobs"],
    refetchInterval: 2000, // Refresh interval in ms for job updates
  });

  // Fetch jobs/tasks from API
  const {
    data: vgpus = [],
    isLoading: vgpusLoading,
    error: vgpusError
  } = useQuery<VirtualGPUResponse[]>({
    queryKey: ["/api/vgpus"],
    refetchInterval: 5000, // Refresh interval in ms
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

  // Filter jobs based on selections
  const filteredJobs = jobs.filter(job => {
    const statusMatch = statusFilter === "all" || job.status === statusFilter;
    const priorityMatch = priorityFilter === "all" || job.priority === priorityFilter;
    return statusMatch && priorityMatch;
  });

  // Calculate job statistics
  const runningJobs = jobs.filter(job => job.status === "running").length;
  const queuedJobs = jobs.filter(job => job.status === "queued").length;
  const completedJobs = jobs.filter(job => job.status === "completed").length;
  const failedJobs = jobs.filter(job => job.status === "failed").length;

  // Show loading state
  if (jobsLoading || vgpusLoading || systemLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-jobs">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading Compute Jobs...</span>
      </div>
    );
  }

  // Show error state
  if (jobsError || vgpusError || systemError) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="error-jobs">
        <Activity className="h-8 w-8 text-red-500" />
        <span className="ml-2 text-red-500">
          Error loading Compute Jobs: {(jobsError as any)?.message || (vgpusError as any)?.message || (systemError as any)?.message}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="jobs-main">
      {/* System Status Header */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobs.length}</div>
            <p className="text-xs text-muted-foreground">All compute jobs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running</CardTitle>
            <Play className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{runningJobs}</div>
            <p className="text-xs text-muted-foreground">Currently executing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Queued</CardTitle>
            <Clock className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{queuedJobs}</div>
            <p className="text-xs text-muted-foreground">Waiting to execute</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Activity className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-3">{completedJobs}</div>
            <p className="text-xs text-muted-foreground">Successfully finished</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex gap-4 items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Status:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="queued">Queued</SelectItem>
              <SelectItem value="running">Running</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Priority:</span>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={async () => {
            try {
              await apiRequest('POST', '/api/scheduler/schedule');
              queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
            } catch (error) {
              console.error('Schedule job failed:', error);
            }
          }}
          className="ml-auto"
        >
          Schedule Next Job
        </Button>

        <Badge variant="outline">
          {filteredJobs.length} of {jobs.length} shown
        </Badge>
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

        {/* Compute Jobs */}
        <div className="md:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Compute Jobs</h2>
            <Badge variant="outline">{filteredJobs.length}</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredJobs.map((job) => (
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

        {/* Virtual GPUs */}
        <div className="md:col-span-2 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Available Virtual GPUs</h2>
            <Badge variant="outline">{vgpus.length}</Badge>
          </div>
          <div className="space-y-4">
            {vgpus.slice(0, 3).map((vgpu) => (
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
                onConfigure={(id) => {
                  console.log('Configure', id);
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
