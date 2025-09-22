import { 
  type HostResources,
  type InsertHostResources,
  type VirtualGPU, 
  type InsertVirtualGPU, 
  type UpdateVirtualGPU,
  type VirtualGPUResponse,
  type ComputeJob,
  type InsertComputeJob,
  type UpdateComputeJob,
  type ComputeJobResponse,
  type PerformanceMetric,
  type InsertPerformanceMetric,
  type PerformanceMetricResponse,
  type SystemLog,
  type InsertSystemLog,
  type SystemStatus,
  type JobTransition
} from "@shared/schema";
import { randomUUID } from "crypto";

// Bridge client type
interface BridgeClient {
  sendJob(jobData: any): Promise<void>;
  createVGPU(vgpuId: string, config: any): Promise<void>;
  startVGPU(vgpuId: string): Promise<void>;
}

export interface IStorage {
  // Host Resource Management
  getHostResources(): Promise<HostResources | undefined>;
  updateHostResources(resources: InsertHostResources): Promise<HostResources>;
  
  // Virtual GPU Management
  getVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined>;
  getAllVirtualGPUs(status?: string, priority?: string): Promise<VirtualGPUResponse[]>;
  createVirtualGPU(vgpu: InsertVirtualGPU): Promise<VirtualGPUResponse>;
  updateVirtualGPU(id: string, updates: UpdateVirtualGPU): Promise<VirtualGPUResponse | undefined>;
  deleteVirtualGPU(id: string): Promise<boolean>;
  startVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined>;
  stopVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined>;
  validateVirtualGPUCapacity(cores: number, memory: number, excludeId?: string): Promise<boolean>;
  
  // Compute Job Management
  getComputeJob(id: string): Promise<ComputeJobResponse | undefined>;
  getAllComputeJobs(): Promise<ComputeJobResponse[]>;
  getComputeJobsByVGPU(vgpuId: string): Promise<ComputeJobResponse[]>;
  getComputeJobsByStatus(status: string): Promise<ComputeJobResponse[]>;
  createComputeJob(job: InsertComputeJob): Promise<ComputeJobResponse>;
  updateComputeJob(id: string, updates: UpdateComputeJob): Promise<ComputeJobResponse | undefined>;
  deleteComputeJob(id: string): Promise<boolean>;
  
  // Atomic Job Scheduling Operations
  scheduleNextJob(): Promise<ComputeJobResponse | undefined>;
  reserveNextJobByPriority(): Promise<ComputeJobResponse | undefined>;
  assignJobToVGPU(jobId: string, vgpuId: string): Promise<boolean>;
  startJob(jobId: string): Promise<ComputeJobResponse | undefined>;
  pauseJob(jobId: string): Promise<ComputeJobResponse | undefined>;
  resumeJob(jobId: string): Promise<ComputeJobResponse | undefined>;
  cancelJob(jobId: string): Promise<ComputeJobResponse | undefined>;
  completeJob(jobId: string): Promise<ComputeJobResponse | undefined>;
  
  // Performance Metrics
  addPerformanceMetric(metric: InsertPerformanceMetric): Promise<PerformanceMetricResponse>;
  getRecentPerformanceMetrics(limit?: number): Promise<PerformanceMetricResponse[]>;
  getVGPUPerformanceMetrics(vgpuId: string, limit?: number): Promise<PerformanceMetricResponse[]>;
  
  // System Logs
  addSystemLog(log: InsertSystemLog, vgpuId?: string, jobId?: string): Promise<SystemLog>;
  getSystemLogs(level?: string, source?: string, limit?: number): Promise<SystemLog[]>;
  
  // System Status
  getSystemStatus(): Promise<SystemStatus>;
}

export class MemStorage implements IStorage {
  private hostResources: HostResources;
  private virtualGPUs: Map<string, VirtualGPU>;
  private computeJobs: Map<string, ComputeJob>;
  private performanceMetrics: PerformanceMetric[];
  private systemLogs: SystemLog[];
  private schedulingLock: Set<string>; // Track VGPUs being scheduled

  // Helper method to check if VGPU has running jobs
  private hasRunningJobs(vgpuId: string): boolean {
    return Array.from(this.computeJobs.values())
      .some(job => job.vgpuId === vgpuId && job.status === "running");
  }

  constructor() {
    // Initialize host capacity (64 cores, 128GB RAM typical server)
    this.hostResources = {
      id: "host-001",
      totalCores: 64,
      totalMemory: 128,
      availableCores: 36, // Some already allocated
      availableMemory: 72,
      updatedAt: new Date(),
    };
    
    this.virtualGPUs = new Map();
    this.computeJobs = new Map();
    this.performanceMetrics = [];
    this.systemLogs = [];
    this.schedulingLock = new Set();
    
    // Initialize with some sample data for development
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample Virtual GPUs
    const vgpu1: VirtualGPU = {
      id: "vgpu-001",
      name: "VGPU-Compute-01",
      cores: 8,
      memory: 16,
      status: "active",
      priority: "high",
      utilization: 78,
      memoryUsed: 12,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    const vgpu2: VirtualGPU = {
      id: "vgpu-002",
      name: "VGPU-ML-02",
      cores: 16,
      memory: 32,
      status: "idle",
      priority: "medium",
      utilization: 34,
      memoryUsed: 6,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    const vgpu3: VirtualGPU = {
      id: "vgpu-003",
      name: "VGPU-Render-03",
      cores: 4,
      memory: 8,
      status: "idle",
      priority: "low",
      utilization: 0,
      memoryUsed: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.virtualGPUs.set(vgpu1.id, vgpu1);
    this.virtualGPUs.set(vgpu2.id, vgpu2);
    this.virtualGPUs.set(vgpu3.id, vgpu3);
    
    // Update host available resources based on allocated VGPUs
    const allocatedCores = vgpu1.cores + vgpu2.cores + vgpu3.cores;
    const allocatedMemory = vgpu1.memory + vgpu2.memory + vgpu3.memory;
    this.hostResources.availableCores = this.hostResources.totalCores - allocatedCores;
    this.hostResources.availableMemory = this.hostResources.totalMemory - allocatedMemory;
    
    // Sample Compute Jobs
    const job1: ComputeJob = {
      id: "job-001",
      name: "Matrix Multiplication Task",
      status: "running",
      progress: 67,
      priority: "high",
      vgpuId: "vgpu-001",
      jobType: "matrix_mult",
      startTime: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
      endTime: null,
      duration: 323, // 5:23 in seconds
      estimatedDuration: 600, // 10 minutes estimated
      parameters: { matrixSize: [1000, 1000], precision: "float64" },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    const job2: ComputeJob = {
      id: "job-002",
      name: "Neural Network Training",
      status: "queued",
      progress: 0,
      priority: "medium",
      vgpuId: "vgpu-002",
      jobType: "neural_net",
      startTime: null,
      endTime: null,
      duration: 0,
      estimatedDuration: 1800, // 30 minutes estimated
      parameters: { epochs: 100, batchSize: 32 },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.computeJobs.set(job1.id, job1);
    this.computeJobs.set(job2.id, job2);
    
    // Add some sample logs
    this.addSystemLog({
      level: "info",
      source: "VGPU-Core", 
      message: "Virtual GPU VGPU-Compute-01 initialized successfully with 8 cores",
    }, "vgpu-001");
    
    this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: "Compute job 'Matrix Multiplication Task' started on VGPU-Compute-01",
    }, "vgpu-001", "job-001");
  }

  // Host Resource Management
  async getHostResources(): Promise<HostResources | undefined> {
    return this.hostResources;
  }

  async updateHostResources(resources: InsertHostResources): Promise<HostResources> {
    // Validate that available resources don't go negative
    const updated = {
      ...this.hostResources,
      ...resources,
      updatedAt: new Date(),
    };
    
    if (updated.availableCores < 0 || updated.availableMemory < 0) {
      throw new Error(`Invalid host resources: availableCores=${updated.availableCores}, availableMemory=${updated.availableMemory}`);
    }
    
    if (updated.availableCores > updated.totalCores || updated.availableMemory > updated.totalMemory) {
      throw new Error(`Available resources cannot exceed total: cores ${updated.availableCores}/${updated.totalCores}, memory ${updated.availableMemory}/${updated.totalMemory}`);
    }
    
    this.hostResources = updated;
    return this.hostResources;
  }

  // Virtual GPU Management
  private toVirtualGPUResponse(vgpu: VirtualGPU): VirtualGPUResponse {
    return {
      ...vgpu,
      utilization: vgpu.utilization || 0,
    };
  }

  async getVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined> {
    const vgpu = this.virtualGPUs.get(id);
    return vgpu ? this.toVirtualGPUResponse(vgpu) : undefined;
  }

  async getAllVirtualGPUs(status?: string, priority?: string): Promise<VirtualGPUResponse[]> {
    let vgpus = Array.from(this.virtualGPUs.values());
    
    // Filter by status if provided
    if (status) {
      vgpus = vgpus.filter(vgpu => vgpu.status === status);
    }
    
    // Filter by priority if provided
    if (priority) {
      vgpus = vgpus.filter(vgpu => vgpu.priority === priority);
    }
    
    return vgpus.map(vgpu => this.toVirtualGPUResponse(vgpu));
  }

  async validateVirtualGPUCapacity(cores: number, memory: number, excludeId?: string): Promise<boolean> {
    // Check if requested resources exceed available capacity
    let adjustedAvailableCores = this.hostResources.availableCores;
    let adjustedAvailableMemory = this.hostResources.availableMemory;
    
    // If updating existing VGPU, add back its current allocation
    if (excludeId) {
      const existing = this.virtualGPUs.get(excludeId);
      if (existing) {
        adjustedAvailableCores += existing.cores;
        adjustedAvailableMemory += existing.memory;
      }
    }
    
    return cores <= adjustedAvailableCores && memory <= adjustedAvailableMemory;
  }

  async createVirtualGPU(vgpu: InsertVirtualGPU): Promise<VirtualGPUResponse> {
    // Validate capacity
    const hasCapacity = await this.validateVirtualGPUCapacity(vgpu.cores, vgpu.memory);
    if (!hasCapacity) {
      throw new Error(`Insufficient host resources: requested ${vgpu.cores} cores, ${vgpu.memory}GB memory`);
    }
    
    const id = randomUUID();
    const newVGPU: VirtualGPU = {
      ...vgpu,
      id,
      status: vgpu.status || "idle",
      priority: vgpu.priority || "medium",
      utilization: 0,
      memoryUsed: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    // Update host available resources
    this.hostResources.availableCores -= vgpu.cores;
    this.hostResources.availableMemory -= vgpu.memory;
    this.hostResources.updatedAt = new Date();
    
    this.virtualGPUs.set(id, newVGPU);
    
    // Log the creation
    await this.addSystemLog({
      level: "info",
      source: "VGPU-Core",
      message: `Virtual GPU ${vgpu.name} created with ${vgpu.cores} cores and ${vgpu.memory}GB memory`,
    }, id);
    
    return this.toVirtualGPUResponse(newVGPU);
  }

  async updateVirtualGPU(id: string, updates: UpdateVirtualGPU): Promise<VirtualGPUResponse | undefined> {
    const existing = this.virtualGPUs.get(id);
    if (!existing) return undefined;
    
    // If cores or memory are being updated, validate capacity
    if (updates.cores !== undefined || updates.memory !== undefined) {
      const newCores = updates.cores ?? existing.cores;
      const newMemory = updates.memory ?? existing.memory;
      
      const hasCapacity = await this.validateVirtualGPUCapacity(newCores, newMemory, id);
      if (!hasCapacity) {
        throw new Error(`Insufficient host resources for update: requested ${newCores} cores, ${newMemory}GB memory`);
      }
      
      // Update host available resources
      this.hostResources.availableCores += (existing.cores - newCores);
      this.hostResources.availableMemory += (existing.memory - newMemory);
      this.hostResources.updatedAt = new Date();
    }
    
    const updated: VirtualGPU = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.virtualGPUs.set(id, updated);
    
    return this.toVirtualGPUResponse(updated);
  }

  async deleteVirtualGPU(id: string): Promise<boolean> {
    const existing = this.virtualGPUs.get(id);
    if (!existing) return false;
    
    // Return resources to host
    this.hostResources.availableCores += existing.cores;
    this.hostResources.availableMemory += existing.memory;
    this.hostResources.updatedAt = new Date();
    
    // Cancel any running jobs on this VGPU
    const vgpuJobs = Array.from(this.computeJobs.values()).filter(job => 
      job.vgpuId === id && (job.status === "running" || job.status === "queued")
    );
    
    for (const job of vgpuJobs) {
      await this.cancelJob(job.id);
    }
    
    const deleted = this.virtualGPUs.delete(id);
    
    if (deleted) {
      await this.addSystemLog({
        level: "info",
        source: "VGPU-Core",
        message: `Virtual GPU ${existing.name} deleted and resources returned`,
      }, id);
    }
    
    return deleted;
  }

  // Compute Job Management
  private toComputeJobResponse(job: ComputeJob): ComputeJobResponse {
    let duration = job.duration || 0;

    // Calculate current running duration for active jobs
    if (job.status === "running" && job.startTime) {
      const currentSegmentDuration = Math.floor((Date.now() - job.startTime.getTime()) / 1000);
      duration = (job.duration || 0) + currentSegmentDuration;
    }

    // Simulate progress for running jobs
    let progress = job.progress || 0;
    if (job.status === "running" && job.startTime) {
      const elapsedSeconds = Math.floor((Date.now() - job.startTime.getTime()) / 1000);
      const estimatedTotalSeconds = job.estimatedDuration || 300; // Default 5 minutes
      progress = Math.min(95, Math.floor((elapsedSeconds / estimatedTotalSeconds) * 100));

      // Auto-complete jobs that have been running too long
      if (elapsedSeconds > estimatedTotalSeconds * 1.5) {
        setTimeout(() => this.completeJob(job.id), 100);
      }
    }

    return {
      ...job,
      duration,
      progress,
    };
  }

  async getComputeJob(id: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(id);
    return job ? this.toComputeJobResponse(job) : undefined;
  }

  async getAllComputeJobs(): Promise<ComputeJobResponse[]> {
    return Array.from(this.computeJobs.values()).map(job => this.toComputeJobResponse(job));
  }

  async getComputeJobsByVGPU(vgpuId: string): Promise<ComputeJobResponse[]> {
    return Array.from(this.computeJobs.values())
      .filter(job => job.vgpuId === vgpuId)
      .map(job => this.toComputeJobResponse(job));
  }

  async getComputeJobsByStatus(status: string): Promise<ComputeJobResponse[]> {
    return Array.from(this.computeJobs.values())
      .filter(job => job.status === status)
      .map(job => this.toComputeJobResponse(job));
  }

  async createComputeJob(job: InsertComputeJob): Promise<ComputeJobResponse> {
    const id = randomUUID();
    const newJob: ComputeJob = {
      ...job,
      id,
      status: "queued",
      priority: job.priority || "medium",
      vgpuId: job.vgpuId || null,
      progress: 0,
      startTime: null,
      endTime: null,
      duration: 0,
      estimatedDuration: job.estimatedDuration || 300, // Default 5 minutes
      parameters: job.parameters || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.computeJobs.set(id, newJob);

    // Auto-assign job to an available VGPU if none specified
    if (!newJob.vgpuId) {
      const assignedVGPU = await this.assignNextAvailableVGPU(id);
      if (assignedVGPU) {
        newJob.vgpuId = assignedVGPU.id;
        this.computeJobs.set(id, newJob);
      }
    }

    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Compute job '${job.name}' queued for execution${newJob.vgpuId ? ` on VGPU '${this.virtualGPUs.get(newJob.vgpuId)?.name}'` : ''}`,
    }, newJob.vgpuId || undefined, id);

    return this.toComputeJobResponse(newJob);
  }

  async updateComputeJob(id: string, updates: UpdateComputeJob): Promise<ComputeJobResponse | undefined> {
    const existing = this.computeJobs.get(id);
    if (!existing) return undefined;
    
    const updated: ComputeJob = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.computeJobs.set(id, updated);
    return this.toComputeJobResponse(updated);
  }

  async deleteComputeJob(id: string): Promise<boolean> {
    const existing = this.computeJobs.get(id);
    if (!existing) return false;
    
    const deleted = this.computeJobs.delete(id);
    
    if (deleted) {
      await this.addSystemLog({
        level: "info",
        source: "JobScheduler",
        message: `Compute job '${existing.name}' deleted`,
      }, existing.vgpuId || undefined, id);
    }
    
    return deleted;
  }

  // Atomic Job Scheduling Operations
  async scheduleNextJob(): Promise<ComputeJobResponse | undefined> {
    // Find next job by priority and FIFO
    const queuedJobs = Array.from(this.computeJobs.values())
      .filter(job => job.status === "queued")
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const priorityDiff = (priorityOrder[b.priority as keyof typeof priorityOrder] || 1) - 
                            (priorityOrder[a.priority as keyof typeof priorityOrder] || 1);
        
        if (priorityDiff !== 0) return priorityDiff;
        return a.createdAt!.getTime() - b.createdAt!.getTime();
      });
    
    if (queuedJobs.length === 0) return undefined;
    
    // Find available VGPU
    const availableVGPUs = Array.from(this.virtualGPUs.values())
      .filter(vgpu => vgpu.status === "idle" && !this.schedulingLock.has(vgpu.id))
      .sort((a, b) => {
        // Prefer higher priority VGPUs, then by cores (more powerful first)
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const priorityDiff = (priorityOrder[b.priority as keyof typeof priorityOrder] || 1) - 
                            (priorityOrder[a.priority as keyof typeof priorityOrder] || 1);
        if (priorityDiff !== 0) return priorityDiff;
        return b.cores - a.cores;
      });
    
    if (availableVGPUs.length === 0) return undefined;
    
    // Atomic assignment and start
    const job = queuedJobs[0];
    const vgpu = availableVGPUs[0];
    
    // Lock the VGPU during scheduling
    this.schedulingLock.add(vgpu.id);
    
    try {
      // Assign job to VGPU
      job.vgpuId = vgpu.id;
      job.status = "running";
      job.startTime = new Date();
      job.progress = 0;
      job.updatedAt = new Date();
      this.computeJobs.set(job.id, job);
      
      // Update VGPU status
      vgpu.status = "active";
      vgpu.updatedAt = new Date();
      this.virtualGPUs.set(vgpu.id, vgpu);
      
      await this.addSystemLog({
        level: "info",
        source: "JobScheduler",
        message: `Job '${job.name}' assigned to VGPU '${vgpu.name}' and started`,
      }, vgpu.id, job.id);
      
      return this.toComputeJobResponse(job);
    } finally {
      // Always release the lock
      this.schedulingLock.delete(vgpu.id);
    }
  }

  async reserveNextJobByPriority(): Promise<ComputeJobResponse | undefined> {
    const queuedJobs = Array.from(this.computeJobs.values())
      .filter(job => job.status === "queued")
      .sort((a, b) => {
        // Sort by priority (high > medium > low) then by creation time (FIFO)
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const priorityDiff = (priorityOrder[b.priority as keyof typeof priorityOrder] || 1) - 
                            (priorityOrder[a.priority as keyof typeof priorityOrder] || 1);
        
        if (priorityDiff !== 0) return priorityDiff;
        return a.createdAt!.getTime() - b.createdAt!.getTime();
      });
    
    return queuedJobs.length > 0 ? this.toComputeJobResponse(queuedJobs[0]) : undefined;
  }

  async autoStartQueuedJobs(vgpuId: string): Promise<void> {
    // Find queued jobs assigned to this VGPU and start them
    const queuedJobs = Array.from(this.computeJobs.values())
      .filter(job => job.vgpuId === vgpuId && job.status === "queued")
      .sort((a, b) => {
        // Sort by priority (high > medium > low) then by creation time
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const priorityDiff = (priorityOrder[b.priority as keyof typeof priorityOrder] || 1) -
                            (priorityOrder[a.priority as keyof typeof priorityOrder] || 1);

        if (priorityDiff !== 0) return priorityDiff;
        return a.createdAt!.getTime() - b.createdAt!.getTime();
      });

    // Start jobs one by one (since only one job per VGPU allowed)
    if (queuedJobs.length > 0) {
      const jobToStart = queuedJobs[0];
      await this.startJob(jobToStart.id);
    }
  }

  async assignNextAvailableVGPU(jobId: string): Promise<VirtualGPU | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || job.status !== "queued") return undefined;

    // Find an idle VGPU that doesn't have running jobs
    const availableVGPU = Array.from(this.virtualGPUs.values())
      .find(vgpu => vgpu.status === "idle" && !this.hasRunningJobs(vgpu.id));

    if (!availableVGPU) {
      await this.addSystemLog({
        level: "warn",
        source: "JobScheduler",
        message: `No available VGPU found for job '${job.name}'`,
      }, undefined, jobId);
      return undefined;
    }

    // Assign the job to the VGPU
    job.vgpuId = availableVGPU.id;
    job.updatedAt = new Date();
    this.computeJobs.set(jobId, job);

    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' auto-assigned to VGPU '${availableVGPU.name}'`,
    }, availableVGPU.id, jobId);

    return availableVGPU;
  }

  async assignJobToVGPU(jobId: string, vgpuId: string): Promise<boolean> {
    const job = this.computeJobs.get(jobId);
    const vgpu = this.virtualGPUs.get(vgpuId);
    
    if (!job || !vgpu) return false;
    if (job.status !== "queued") return false;
    if (vgpu.status !== "idle" && vgpu.status !== "active") return false;
    
    // CRITICAL: Prevent multiple jobs per VGPU
    if (this.hasRunningJobs(vgpuId)) {
      await this.addSystemLog({
        level: "warn",
        source: "JobScheduler",
        message: `Assignment failed: VGPU '${vgpu.name}' already has running jobs`,
      }, vgpuId, jobId);
      return false;
    }
    
    // Check if VGPU is locked for scheduling
    if (this.schedulingLock.has(vgpuId)) {
      await this.addSystemLog({
        level: "warn",
        source: "JobScheduler",
        message: `Assignment failed: VGPU '${vgpu.name}' is currently being scheduled`,
      }, vgpuId, jobId);
      return false;
    }
    
    // Update job assignment
    job.vgpuId = vgpuId;
    job.updatedAt = new Date();
    this.computeJobs.set(jobId, job);
    
    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' assigned to VGPU '${vgpu.name}'`,
    }, vgpuId, jobId);
    
    return true;
  }

  async startJob(jobId: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || (!job.vgpuId) || (job.status !== "queued" && job.status !== "paused")) return undefined;
    
    const vgpu = this.virtualGPUs.get(job.vgpuId);
    if (!vgpu) return undefined;
    
    // CRITICAL: Enforce single-job-per-VGPU
    if (this.hasRunningJobs(job.vgpuId)) {
      await this.addSystemLog({
        level: "error",
        source: "JobScheduler",
        message: `Start failed: VGPU '${vgpu.name}' already has running jobs`,
      }, job.vgpuId, jobId);
      return undefined;
    }
    
    // Check if VGPU is locked for scheduling
    if (this.schedulingLock.has(job.vgpuId)) {
      await this.addSystemLog({
        level: "error",
        source: "JobScheduler",
        message: `Start failed: VGPU '${vgpu.name}' is currently being scheduled`,
      }, job.vgpuId, jobId);
      return undefined;
    }
    
    const wasPaused = job.status === "paused";
    job.status = "running";

    // Send job to Python bridge for real computation (only for fresh starts, not resumes)
    if (bridgeClientInstance && !wasPaused) {
      try {
        const jobData = {
          id: job.id,
          name: job.name,
          vgpu_id: job.vgpuId,
          operation_type: job.name.toLowerCase().includes("matrix") ? "matrix_multiply" :
                         job.name.toLowerCase().includes("neural") ? "convolution" :
                         job.name.toLowerCase().includes("vector") ? "vector_add" : "parallel_workload",
          data: this.generateJobData(job.name),
          priority: job.priority,
          estimated_duration: job.estimatedDuration || 1800
        };

        await this.bridgeClient.sendJob(jobData);
        console.log(`Sent job ${job.id} to Python bridge for real computation`);
      } catch (error) {
        console.error(`Failed to send job ${job.id} to bridge:`, error);
        // Continue with simulated job if bridge fails
      }
    }

    // Only reset startTime and progress if this is a fresh start, not a resume
    if (!wasPaused) {
      job.startTime = new Date();
      job.progress = 0;
    } else {
      // For resumed jobs, set startTime to now for duration tracking
      job.startTime = new Date();
    }

    job.updatedAt = new Date();
    this.computeJobs.set(jobId, job);
    
    // Update VGPU status
    vgpu.status = "active";
    vgpu.updatedAt = new Date();
    this.virtualGPUs.set(job.vgpuId, vgpu);
    
    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' started on VGPU '${vgpu.name}'`,
    }, job.vgpuId, jobId);
    
    return this.toComputeJobResponse(job);
  }

  async pauseJob(jobId: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || job.status !== "running") return undefined;
    
    job.status = "paused";
    job.updatedAt = new Date();
    
    // CRITICAL: Accumulate duration for current running segment
    if (job.startTime) {
      const currentSegmentDuration = Math.floor((Date.now() - job.startTime.getTime()) / 1000);
      job.duration = (job.duration || 0) + currentSegmentDuration;
    }
    
    this.computeJobs.set(jobId, job);
    
    // CRITICAL: Set VGPU to idle when job is paused so other jobs can use it
    if (job.vgpuId) {
      const vgpu = this.virtualGPUs.get(job.vgpuId);
      if (vgpu) {
        // Check if there are other running jobs on this VGPU
        const otherRunningJobs = Array.from(this.computeJobs.values())
          .filter(j => j.vgpuId === job.vgpuId && j.status === "running" && j.id !== jobId);
        
        if (otherRunningJobs.length === 0) {
          vgpu.status = "idle";
          vgpu.utilization = 0;
          vgpu.updatedAt = new Date();
          this.virtualGPUs.set(job.vgpuId, vgpu);
        }
      }
    }
    
    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' paused`,
    }, job.vgpuId || undefined, jobId);
    
    return this.toComputeJobResponse(job);
  }

  async resumeJob(jobId: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || job.status !== "paused" || !job.vgpuId) return undefined;
    
    const vgpu = this.virtualGPUs.get(job.vgpuId);
    if (!vgpu || vgpu.status !== "idle") return undefined;
    
    job.status = "running";
    // CRITICAL: Reset startTime for new segment to track duration correctly
    job.startTime = new Date();
    job.updatedAt = new Date();
    this.computeJobs.set(jobId, job);
    
    // Update VGPU status
    vgpu.status = "active";
    vgpu.updatedAt = new Date();
    this.virtualGPUs.set(job.vgpuId, vgpu);
    
    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' resumed`,
    }, job.vgpuId, jobId);
    
    return this.toComputeJobResponse(job);
  }

  private generateJobData(jobName: string): any {
    // Generate real computational data based on job type
    if (jobName.toLowerCase().includes("matrix")) {
      // Matrix multiplication: A * B = C
      const size = 512; // 512x512 matrices
      return {
        a: Array.from({length: size}, () => Array.from({length: size}, () => Math.random())),
        b: Array.from({length: size}, () => Array.from({length: size}, () => Math.random()))
      };
    } else if (jobName.toLowerCase().includes("neural")) {
      // Neural network convolution
      return {
        input: Array.from({length: 64}, () => Array.from({length: 64}, () => Math.random())),
        kernel: Array.from({length: 3}, () => Array.from({length: 3}, () => Math.random()))
      };
    } else if (jobName.toLowerCase().includes("vector")) {
      // Vector addition
      return {
        a: Array.from({length: 1000000}, () => Math.random()),
        b: Array.from({length: 1000000}, () => Math.random())
      };
    } else {
      // Generic parallel workload
      return {
        workload_type: "parallel_computation",
        data_size: 1000000,
        iterations: 1000,
        complexity: "medium"
      };
    }
  }

  async cancelJob(jobId: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || (job.status !== "running" && job.status !== "queued" && job.status !== "paused")) return undefined;
    
    const previousStatus = job.status;
    job.status = "cancelled";
    job.endTime = new Date();
    job.updatedAt = new Date();
    
    // Update duration if job was running
    if (job.startTime && previousStatus === "running") {
      job.duration = Math.floor((Date.now() - job.startTime.getTime()) / 1000);
    }
    
    this.computeJobs.set(jobId, job);
    
    // Check if VGPU can go back to idle
    if (job.vgpuId) {
      const vgpu = this.virtualGPUs.get(job.vgpuId);
      const otherRunningJobs = Array.from(this.computeJobs.values())
        .filter(j => j.vgpuId === job.vgpuId && j.status === "running" && j.id !== jobId);
      
      if (vgpu && otherRunningJobs.length === 0) {
        vgpu.status = "idle";
        vgpu.utilization = 0;
        vgpu.updatedAt = new Date();
        this.virtualGPUs.set(job.vgpuId, vgpu);
      }
    }
    
    await this.addSystemLog({
      level: "warn",
      source: "JobScheduler",
      message: `Job '${job.name}' cancelled`,
    }, job.vgpuId || undefined, jobId);
    
    return this.toComputeJobResponse(job);
  }

  async completeJob(jobId: string): Promise<ComputeJobResponse | undefined> {
    const job = this.computeJobs.get(jobId);
    if (!job || job.status !== "running") return undefined;
    
    job.status = "completed";
    job.progress = 100;
    job.endTime = new Date();
    job.updatedAt = new Date();
    
    // CRITICAL: Accumulate duration properly for pause/resume cycles
    if (job.startTime) {
      const currentSegmentDuration = Math.floor((Date.now() - job.startTime.getTime()) / 1000);
      job.duration = (job.duration || 0) + currentSegmentDuration;
    }
    
    this.computeJobs.set(jobId, job);
    
    // Check if VGPU can go back to idle
    if (job.vgpuId) {
      const vgpu = this.virtualGPUs.get(job.vgpuId);
      const otherRunningJobs = Array.from(this.computeJobs.values())
        .filter(j => j.vgpuId === job.vgpuId && j.status === "running" && j.id !== jobId);
      
      if (vgpu && otherRunningJobs.length === 0) {
        vgpu.status = "idle";
        vgpu.utilization = 0;
        vgpu.updatedAt = new Date();
        this.virtualGPUs.set(job.vgpuId, vgpu);
      }
    }
    
    await this.addSystemLog({
      level: "info",
      source: "JobScheduler",
      message: `Job '${job.name}' completed successfully`,
    }, job.vgpuId || undefined, jobId);
    
    return this.toComputeJobResponse(job);
  }

  // Performance Metrics
  private toPerformanceMetricResponse(metric: PerformanceMetric): PerformanceMetricResponse {
    return {
      id: metric.id,
      timestamp: metric.timestamp!,
      vgpuId: metric.vgpuId,
      cpuUtilization: metric.cpuUtilization,
      memoryUsage: metric.memoryUsage,
      throughput: metric.throughput,
      activeJobs: metric.activeJobs,
      activeVGPUs: metric.activeVGPUs,
      systemLoad: metric.systemLoad,
    };
  }

  async addPerformanceMetric(metric: InsertPerformanceMetric): Promise<PerformanceMetricResponse> {
    const id = randomUUID();
    const newMetric: PerformanceMetric = {
      ...metric,
      id,
      timestamp: new Date(),
      vgpuId: (metric as any).vgpuId || null,
    };
    this.performanceMetrics.push(newMetric);
    
    // CRITICAL: Per-VGPU and system metrics retention for production safety
    const MAX_TOTAL_METRICS = 5000;
    const MAX_PER_VGPU_METRICS = 1000; // Allow up to 1000 metrics per VGPU
    
    if (this.performanceMetrics.length > MAX_TOTAL_METRICS) {
      // Sort by timestamp
      this.performanceMetrics.sort((a, b) => 
        (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0)
      );
      
      // Group by VGPU and apply per-VGPU limits
      const vgpuGroups = new Map<string | null, PerformanceMetric[]>();
      
      for (const metric of this.performanceMetrics) {
        const key = metric.vgpuId || 'system';
        if (!vgpuGroups.has(key)) vgpuGroups.set(key, []);
        vgpuGroups.get(key)!.push(metric);
      }
      
      // Keep last N metrics per VGPU/system
      const trimmedMetrics: PerformanceMetric[] = [];
      Array.from(vgpuGroups.entries()).forEach(([key, metrics]) => {
        const limit = key === 'system' ? MAX_PER_VGPU_METRICS : MAX_PER_VGPU_METRICS;
        trimmedMetrics.push(...metrics.slice(-limit));
      });
      
      // Final global limit as backstop
      trimmedMetrics.sort((a, b) => 
        (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0)
      );
      this.performanceMetrics = trimmedMetrics.slice(-MAX_TOTAL_METRICS);
    }
    
    return this.toPerformanceMetricResponse(newMetric);
  }

  async getRecentPerformanceMetrics(limit: number = 50): Promise<PerformanceMetricResponse[]> {
    // CRITICAL: Enforce hard cap to prevent pathological requests
    const safeLimit = Math.min(Math.max(limit, 1), 1000); // Min 1, Max 1000
    return this.performanceMetrics
      .filter(metric => metric.vgpuId === null) // System-wide metrics only
      .slice(-safeLimit)
      .reverse()
      .map(metric => this.toPerformanceMetricResponse(metric));
  }

  async getVGPUPerformanceMetrics(vgpuId: string, limit: number = 50): Promise<PerformanceMetricResponse[]> {
    // CRITICAL: Enforce hard cap to prevent pathological requests
    const safeLimit = Math.min(Math.max(limit, 1), 1000); // Min 1, Max 1000
    return this.performanceMetrics
      .filter(metric => metric.vgpuId === vgpuId)
      .slice(-safeLimit)
      .reverse()
      .map(metric => this.toPerformanceMetricResponse(metric));
  }

  // System Logs
  async addSystemLog(log: InsertSystemLog, vgpuId?: string, jobId?: string): Promise<SystemLog> {
    const id = randomUUID();
    const newLog: SystemLog = {
      ...log,
      id,
      timestamp: new Date(),
      vgpuId: vgpuId || null,
      jobId: jobId || null,
      metadata: log.metadata || {},
    };
    this.systemLogs.push(newLog);
    
    // Keep only the last 5000 logs for memory management
    if (this.systemLogs.length > 5000) {
      this.systemLogs = this.systemLogs.slice(-5000);
    }
    
    return newLog;
  }

  async getSystemLogs(level?: string, source?: string, limit: number = 100): Promise<SystemLog[]> {
    // CRITICAL: Enforce hard cap to prevent pathological requests
    const safeLimit = Math.min(Math.max(limit, 1), 1000); // Min 1, Max 1000
    
    let filtered = this.systemLogs;
    
    if (level && level !== "all") {
      filtered = filtered.filter(log => log.level === level);
    }
    
    if (source && source !== "all") {
      filtered = filtered.filter(log => log.source === source);
    }
    
    return filtered.slice(-safeLimit).reverse();
  }

  // System Status
  async getSystemStatus(): Promise<SystemStatus> {
    const vgpus = Array.from(this.virtualGPUs.values());
    const jobs = Array.from(this.computeJobs.values());
    
    const totalVGPUs = vgpus.length;
    const activeVGPUs = vgpus.filter(vgpu => vgpu.status === "active").length;
    const runningJobs = jobs.filter(job => job.status === "running").length;
    const queuedJobs = jobs.filter(job => job.status === "queued").length;
    
    // Calculate utilization based on host capacity
    const allocatedCores = this.hostResources.totalCores - this.hostResources.availableCores;
    const allocatedMemory = this.hostResources.totalMemory - this.hostResources.availableMemory;
    
    const cpuUtilization = (allocatedCores / this.hostResources.totalCores) * 100;
    const memoryUtilization = (allocatedMemory / this.hostResources.totalMemory) * 100;
    
    // Get recent throughput from performance metrics - REAL DATA ONLY
    const recentMetrics = this.performanceMetrics
      .filter(m => m.vgpuId === null) // System-wide metrics only
      .slice(-10); // Last 10 system metrics
    const avgThroughput = recentMetrics.length > 0 
      ? recentMetrics.reduce((sum, m) => sum + m.throughput, 0) / recentMetrics.length
      : 0; // No fallback random data - show 0 if no metrics
    
    // Calculate system load from real resource utilization only - NO RANDOM DATA
    const systemLoad = Math.min(Math.max((cpuUtilization + memoryUtilization) / 2, 0), 100);
    
    return {
      totalVGPUs,
      activeVGPUs,
      runningJobs,
      queuedJobs,
      cpuUtilization,
      memoryUtilization,
      throughput: Math.round(avgThroughput),
      systemLoad,
      hostCapacity: {
        totalCores: this.hostResources.totalCores,
        availableCores: this.hostResources.availableCores,
        totalMemory: this.hostResources.totalMemory,
        availableMemory: this.hostResources.availableMemory,
      },
    };
  }
  
  // VGPU Lifecycle Methods
  async startVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined> {
    const vgpu = this.virtualGPUs.get(id);
    if (!vgpu) return undefined;
    
    // Validate VGPU is not already enabled (idle means enabled and ready)
    if (vgpu.status === "idle") {
      // Already enabled, no-op
      return this.toVirtualGPUResponse(vgpu);
    }
    
    if (vgpu.status !== "disabled") {
      throw new Error(`Virtual GPU '${vgpu.name}' cannot be started from status '${vgpu.status}'`);
    }
    
    // Check if there are any running jobs that would prevent starting
    const runningJobs = Array.from(this.computeJobs.values())
      .filter(job => job.vgpuId === id && job.status === "running");
    
    if (runningJobs.length > 0) {
      throw new Error(`Cannot start VGPU '${vgpu.name}': has running jobs`);
    }
    
    // Update VGPU status to idle (enabled and ready for jobs)
    vgpu.status = "idle";
    vgpu.updatedAt = new Date();
    this.virtualGPUs.set(id, vgpu);
    
    await this.addSystemLog({
      level: "info",
      source: "VGPULifecycle",
      message: `Virtual GPU '${vgpu.name}' enabled`,
    }, id);

    // Auto-start any queued jobs assigned to this VGPU
    await this.autoStartQueuedJobs(id);

    return this.toVirtualGPUResponse(vgpu);
  }
  
  async stopVirtualGPU(id: string): Promise<VirtualGPUResponse | undefined> {
    const vgpu = this.virtualGPUs.get(id);
    if (!vgpu) return undefined;
    
    // Validate VGPU is not already disabled
    if (vgpu.status === "disabled") {
      // Already disabled, no-op
      return this.toVirtualGPUResponse(vgpu);
    }
    
    if (vgpu.status !== "idle") {
      throw new Error(`Virtual GPU '${vgpu.name}' cannot be stopped from status '${vgpu.status}'`);
    }
    
    // Check if there are any running jobs that would prevent stopping
    const runningJobs = Array.from(this.computeJobs.values())
      .filter(job => job.vgpuId === id && job.status === "running");
    
    if (runningJobs.length > 0) {
      throw new Error(`Cannot stop VGPU '${vgpu.name}': has ${runningJobs.length} running jobs`);
    }
    
    // Update VGPU status to disabled
    vgpu.status = "disabled";
    vgpu.utilization = 0;
    vgpu.memoryUsed = 0; // Reset both utilization and memory for consistency
    vgpu.updatedAt = new Date();
    this.virtualGPUs.set(id, vgpu);
    
    await this.addSystemLog({
      level: "info",
      source: "VGPULifecycle",
      message: `Virtual GPU '${vgpu.name}' disabled`,
    }, id);
    
    return this.toVirtualGPUResponse(vgpu);
  }
}

// Bridge client will be set externally
let bridgeClientInstance: BridgeClient | undefined;
export const setBridgeClient = (client: BridgeClient) => {
  bridgeClientInstance = client;
};

export const storage = new MemStorage();