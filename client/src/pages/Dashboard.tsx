import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import SystemMetrics from "@/components/SystemMetrics";
import VirtualGPUCard from "@/components/VirtualGPUCard";
import ComputeJobCard from "@/components/ComputeJobCard";
import PerformanceChart from "@/components/PerformanceChart";
import ResourceAllocation from "@/components/ResourceAllocation";
import LogViewer from "@/components/LogViewer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertCircle, CheckCircle, Clock, Loader2 } from "lucide-react";
import type { VirtualGPUResponse, ComputeJobResponse, SystemStatus } from "@shared/schema";

// Helper function to format duration from seconds to a user-friendly format
function formatDuration(seconds: number): string {
  if (seconds === 0) return "00:00";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
}

// Helper function to format duration for display with live updates
function formatDurationDisplay(duration: number, status: string): string {
  if (status === "running") {
    return `⏱️ ${formatDuration(duration)}`;
  } else if (status === "paused") {
    return `⏸️ ${formatDuration(duration)}`;
  } else if (status === "queued") {
    return "⏳ Queued";
  } else if (status === "completed") {
    return `✅ ${formatDuration(duration)}`;
  } else if (status === "failed") {
    return `❌ ${formatDuration(duration)}`;
  }
  return formatDuration(duration);
}

export default function Dashboard() {
  // Fetch Virtual GPUs from API
  const { 
    data: vgpus = [], 
    isLoading: vgpusLoading, 
    error: vgpusError 
  } = useQuery<VirtualGPUResponse[]>({
    queryKey: ["/api/vgpus"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Fetch Compute Jobs from API
  const { 
    data: jobs = [], 
    isLoading: jobsLoading, 
    error: jobsError 
  } = useQuery<ComputeJobResponse[]>({
    queryKey: ["/api/jobs"],
    refetchInterval: 2000, // Refresh every 2 seconds for job updates
  });

  // Fetch System Status from API
  const { 
    data: systemStatus, 
    isLoading: systemLoading, 
    error: systemError 
  } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Generate performance data from system status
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
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch user recommendations and insights
  const {
    data: userRecommendations,
    isLoading: recommendationsLoading
  } = useQuery<{
    favoriteVGPUs: string[];
    suggestedConfigs: Record<string, { cores: number; memory: number; priority: string }>;
    efficiencyTips: string[];
    usageInsights: {
      peakUsageHours: number[];
      mostUsedVGPU: string;
      averageUtilization: number;
    };
  }>({
    queryKey: ["/api/user-behavior/recommendations"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Show loading state
  if (vgpusLoading || jobsLoading || systemLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-dashboard">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading dashboard data...</span>
      </div>
    );
  }

  // Show error state  
  if (vgpusError || jobsError || systemError) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="error-dashboard">
        <AlertCircle className="h-8 w-8 text-red-500" />
        <span className="ml-2 text-red-500">
          Error loading dashboard data: {(vgpusError as any)?.message || (jobsError as any)?.message || (systemError as any)?.message}
        </span>
      </div>
    );
  }

  const handleToggleVGPU = async (id: string) => {
    const vgpu = vgpus.find(v => v.id === id);
    if (!vgpu) return;
    
    try {
      const action = vgpu.status === "active" ? "stop" : "start";
      const response = await apiRequest("POST", `/api/vgpus/${id}/${action}`);
      if (response.ok) {
        // Refetch data after successful operation
        queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
      }
    } catch (error) {
      console.error(`Failed to ${vgpu.status === "active" ? "stop" : "start"} VGPU:`, error);
    }
  };

  const handleConfigureVGPU = (id: string) => {
    console.log(`Configure VGPU ${id}`);
  };

  // Job handler functions
  const handlePauseJob = async (id: string) => {
    try {
      await apiRequest("POST", `/api/jobs/${id}/pause`);
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    } catch (error) {
      console.error(`Failed to pause job:`, error);
    }
  };

  const handleResumeJob = async (id: string) => {
    try {
      await apiRequest("POST", `/api/jobs/${id}/start`);
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    } catch (error) {
      console.error(`Failed to resume job:`, error);
    }
  };

  const handleCancelJob = async (id: string) => {
    try {
      await apiRequest("POST", `/api/jobs/${id}/cancel`);
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    } catch (error) {
      console.error(`Failed to cancel job:`, error);
    }
  };

  const handleJobAction = async (id: string, action: "start" | "pause" | "cancel") => {
    try {
      const response = await apiRequest("POST", `/api/jobs/${id}/${action}`);
      if (response.ok) {
        // Refetch data after successful operation
        queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      }
    } catch (error) {
      console.error(`Failed to ${action} job:`, error);
    }
  };

  const handleCreateVGPU = async (config: any) => {
    try {
      const response = await apiRequest("POST", "/api/vgpus", config);
      if (response.ok) {
        // Refetch data after successful operation
        queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
      }
    } catch (error) {
      console.error('Failed to create VGPU:', error);
    }
  };

  const handleExportLogs = () => {
    console.log('Exporting logs...');
  };

  const runningJobs = jobs.filter(job => job.status === "running").length;
  const queuedJobs = jobs.filter(job => job.status === "queued").length;
  const activeVGPUs = vgpus.filter(vgpu => vgpu.status === "active").length;

  return (
    <div className="p-6 space-y-6" data-testid="page-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">CUDNT Dashboard</h1>
          <p className="text-muted-foreground">
            Monitor virtual GPU performance and manage compute workloads
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-chart-1 border-0 text-white">
            <Activity className="h-3 w-3 mr-1" />
            System Online
          </Badge>
        </div>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <PerformanceChart data={performanceData} />
            </CardContent>
          </Card>

          <div>
            <h2 className="text-xl font-semibold mb-4">Virtual GPUs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  onToggle={handleToggleVGPU}
                  onConfigure={handleConfigureVGPU}
                  vgpu={vgpu}
                  userId="current-user"
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Active Compute Jobs</h2>
            <div className="space-y-4">
              {jobs.slice(0, 3).map((job) => (
                <ComputeJobCard
                  key={job.id}
                  id={job.id}
                  name={job.name}
                  status={(job.status as "running" | "queued" | "completed" | "failed" | "paused") || "queued"}
                  progress={job.progress || 0}
                  duration={formatDurationDisplay(job.duration || 0, job.status)}
                  vgpuId={job.vgpuId || "unassigned"}
                  priority={(job.priority as "high" | "medium" | "low") || "medium"}
                  onAction={handleJobAction}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <ResourceAllocation
            availableCores={systemStatus?.hostCapacity?.availableCores || 0}
            availableMemory={systemStatus?.hostCapacity?.availableMemory || 0}
            onCreateVGPU={handleCreateVGPU}
          />

          <LogViewer
            logs={logs}
            onExport={handleExportLogs}
          />

          <Card>
            <CardHeader>
              <CardTitle>System Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Python Bridge</span>
                <Badge className="bg-chart-1 border-0 text-white">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">CUDNT Core</span>
                <Badge className="bg-chart-1 border-0 text-white">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Running
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Resource Manager</span>
                <Badge className="bg-chart-2 border-0 text-white">
                  <Clock className="h-3 w-3 mr-1" />
                  Monitoring
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">API Server</span>
                <Badge className="bg-chart-1 border-0 text-white">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Healthy
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Personalized Insights Section */}
        {userRecommendations && !recommendationsLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Your Usage Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <div className="text-2xl font-bold text-chart-1">
                        {userRecommendations.usageInsights?.mostUsedVGPU || 'vgpu-002'}
                      </div>
                      <div className="text-sm text-muted-foreground">Most Used VGPU</div>
                    </div>
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <div className="text-2xl font-bold text-chart-2">
                        {userRecommendations.usageInsights?.averageUtilization || 65}%
                      </div>
                      <div className="text-sm text-muted-foreground">Avg Utilization</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Efficiency Tips</h4>
                    <ul className="space-y-1">
                      {userRecommendations.efficiencyTips?.map((tip: string, index: number) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                          <div className="w-1 h-1 bg-chart-1 rounded-full mt-2 flex-shrink-0" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="text-sm font-medium">Favorite VGPUs</div>
                  <div className="flex flex-wrap gap-2">
                    {userRecommendations.favoriteVGPUs?.map((vgpuId: string) => {
                      const vgpu = vgpus.find(v => v.id === vgpuId);
                      return vgpu ? (
                        <Badge
                          key={vgpuId}
                          variant="outline"
                          className="cursor-pointer hover:bg-muted"
                          onClick={() => handleToggleVGPU(vgpuId)}
                        >
                          {vgpu.name}
                        </Badge>
                      ) : null;
                    })}
                  </div>

                  <div className="pt-2 border-t">
                    <div className="text-sm font-medium mb-2">Peak Usage Hours</div>
                    <div className="text-sm text-muted-foreground">
                      {userRecommendations.usageInsights?.peakUsageHours?.map((hour: number) =>
                        `${hour % 12 || 12}${hour >= 12 ? 'PM' : 'AM'}`
                      ).join(', ') || '2PM, 3PM, 4PM'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Virtual GPUs Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Virtual GPUs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  onToggle={handleToggleVGPU}
                  onConfigure={handleConfigureVGPU}
                  vgpu={vgpu}
                  userId="current-user"
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Compute Jobs</h2>
            <div className="space-y-4">
              {jobs.map((job) => (
                <ComputeJobCard
                  key={job.id}
                  id={job.id}
                  name={job.name}
                  status={(job.status as "running" | "queued" | "completed" | "failed" | "paused") || "queued"}
                  progress={job.progress || 0}
                  priority={(job.priority as "high" | "medium" | "low") || "medium"}
                  duration={job.duration ? formatDuration(job.duration) : "00:00"}
                  vgpuId={job.vgpuId || "unassigned"}
                  onAction={handleJobAction}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}