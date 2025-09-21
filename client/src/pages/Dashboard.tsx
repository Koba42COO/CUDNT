import { useState } from "react";
import SystemMetrics from "@/components/SystemMetrics";
import VirtualGPUCard from "@/components/VirtualGPUCard";
import ComputeJobCard from "@/components/ComputeJobCard";
import PerformanceChart from "@/components/PerformanceChart";
import ResourceAllocation from "@/components/ResourceAllocation";
import LogViewer from "@/components/LogViewer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertCircle, CheckCircle, Clock } from "lucide-react";

export default function Dashboard() {
  // //todo: remove mock functionality - this would come from real API calls
  const [vgpus, setVgpus] = useState([
    {
      id: "vgpu-001",
      name: "VGPU-Compute-01",
      cores: 8,
      utilization: 78,
      status: "active" as const,
      memory: { used: 12, total: 16 }
    },
    {
      id: "vgpu-002", 
      name: "VGPU-ML-02",
      cores: 16,
      utilization: 34,
      status: "idle" as const,
      memory: { used: 6, total: 32 }
    },
    {
      id: "vgpu-003",
      name: "VGPU-Render-03", 
      cores: 4,
      utilization: 0,
      status: "error" as const,
      memory: { used: 0, total: 8 }
    }
  ]);

  const [jobs] = useState([
    {
      id: "job-001",
      name: "Matrix Multiplication Task",
      status: "running" as const,
      progress: 67,
      duration: "05:23",
      vgpuId: "VGPU-Compute-01",
      priority: "high" as const
    },
    {
      id: "job-002",
      name: "Neural Network Training",
      status: "queued" as const,
      progress: 0,
      duration: "00:00", 
      vgpuId: "VGPU-ML-02",
      priority: "medium" as const
    },
    {
      id: "job-003",
      name: "Vector Operations Batch",
      status: "completed" as const,
      progress: 100,
      duration: "12:45",
      vgpuId: "VGPU-Compute-01", 
      priority: "low" as const
    }
  ]);

  const performanceData = [
    { time: "14:30", cpuUtilization: 67, memoryUsage: 72, throughput: 1550, activeJobs: 13 },
    { time: "14:35", cpuUtilization: 71, memoryUsage: 78, throughput: 1620, activeJobs: 14 },
    { time: "14:40", cpuUtilization: 69, memoryUsage: 76, throughput: 1590, activeJobs: 13 },
    { time: "14:45", cpuUtilization: 74, memoryUsage: 81, throughput: 1720, activeJobs: 16 },
  ];

  const logs = [
    {
      id: "1",
      timestamp: "14:32:15",
      level: "info" as const,
      source: "VGPU-Core",
      message: "Virtual GPU VGPU-Compute-01 initialized successfully with 8 cores"
    },
    {
      id: "2",
      timestamp: "14:32:22",
      level: "info" as const,
      source: "JobScheduler", 
      message: "Compute job 'Matrix Multiplication Task' queued for execution"
    },
    {
      id: "3",
      timestamp: "14:32:28",
      level: "warn" as const,
      source: "ResourceMgr",
      message: "Memory utilization approaching 85% threshold on VGPU-ML-02"
    }
  ];

  const handleToggleVGPU = (id: string) => {
    console.log(`Toggle VGPU ${id}`);
    setVgpus(prev => prev.map(vgpu => 
      vgpu.id === id 
        ? { ...vgpu, status: vgpu.status === "active" ? "idle" : "active" as const }
        : vgpu
    ));
  };

  const handleConfigureVGPU = (id: string) => {
    console.log(`Configure VGPU ${id}`);
  };

  const handleJobAction = (id: string, action: "start" | "pause" | "cancel") => {
    console.log(`${action} job ${id}`);
  };

  const handleCreateVGPU = (config: any) => {
    console.log('Creating VGPU with config:', config);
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
        totalCores={64}
        activeCores={47}
        totalMemory={128}
        usedMemory={89}
        activeVGPUs={activeVGPUs}
        totalVGPUs={vgpus.length}
        runningJobs={runningJobs}
        queuedJobs={queuedJobs}
        throughput={1847}
        systemLoad={73}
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
                  {...vgpu}
                  onToggle={handleToggleVGPU}
                  onConfigure={handleConfigureVGPU}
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
                  {...job}
                  onAction={handleJobAction}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <ResourceAllocation
            availableCores={17}
            availableMemory={39}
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
      </div>
    </div>
  );
}