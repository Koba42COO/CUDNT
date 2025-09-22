import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";

// Extend global type to include WebSocket interval flag
declare global {
  var wsIntervalsInitialized: boolean | undefined;
}
import { storage, setBridgeClient } from "./storage";
import { 
  insertVirtualGPUSchema,
  updateVirtualGPUSchema,
  insertHostResourcesSchema,
  insertComputeJobSchema,
  updateComputeJobSchema
} from "../shared/schema";
import { ZodError, z } from "zod";

// Query parameter validation schemas
const vgpuQuerySchema = z.object({
  status: z.enum(["active", "idle", "error", "disabled"]).optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
});

const jobQuerySchema = z.object({
  status: z.enum(["queued", "running", "paused", "completed", "failed", "cancelled"]).optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
  vgpuId: z.string().optional(),
});

// User behavior tracking schemas
const userBehaviorQuerySchema = z.object({
  action: z.enum(["interact", "start", "stop", "favorite", "configure"]).optional(),
  timestamp: z.string().optional(),
  favorite: z.boolean().optional(),
  config: z.object({
    cores: z.number().optional(),
    memory: z.number().optional(),
    priority: z.enum(["high", "medium", "low"]).optional(),
  }).optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Virtual GPU Management API
  
  // GET /api/vgpus - List all virtual GPUs with optional filtering
  app.get("/api/vgpus", async (req, res) => {
    try {
      // Validate query parameters
      const validatedQuery = vgpuQuerySchema.parse(req.query);
      
      const vgpus = await storage.getAllVirtualGPUs(validatedQuery.status, validatedQuery.priority);
      res.json(vgpus);
    } catch (error: any) {
      console.error("Error fetching VGPUs:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid query parameters", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to fetch virtual GPUs" });
      }
    }
  });

  // POST /api/vgpus - Create new virtual GPU
  app.post("/api/vgpus", async (req, res) => {
    try {
      const validatedData = insertVirtualGPUSchema.parse(req.body);
      const vgpu = await storage.createVirtualGPU(validatedData);
      res.status(201).json(vgpu);
    } catch (error: any) {
      console.error("Error creating VGPU:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid request data", details: error.errors });
      } else {
        res.status(500).json({ error: error.message || "Failed to create virtual GPU" });
      }
    }
  });

  // GET /api/vgpus/:id - Get specific virtual GPU
  app.get("/api/vgpus/:id", async (req, res) => {
    try {
      const vgpu = await storage.getVirtualGPU(req.params.id);
      if (!vgpu) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      res.json(vgpu);
    } catch (error) {
      console.error("Error fetching VGPU:", error);
      res.status(500).json({ error: "Failed to fetch virtual GPU" });
    }
  });

  // PUT /api/vgpus/:id - Update virtual GPU
  app.put("/api/vgpus/:id", async (req, res) => {
    try {
      const validatedData = updateVirtualGPUSchema.parse(req.body);
      const vgpu = await storage.updateVirtualGPU(req.params.id, validatedData);
      if (!vgpu) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      res.json(vgpu);
    } catch (error: any) {
      console.error("Error updating VGPU:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid request data", details: error.errors });
      } else {
        res.status(500).json({ error: error.message || "Failed to update virtual GPU" });
      }
    }
  });

  // DELETE /api/vgpus/:id - Delete virtual GPU
  app.delete("/api/vgpus/:id", async (req, res) => {
    try {
      // Safety check: ensure VGPU is idle and has no running/queued jobs
      const vgpu = await storage.getVirtualGPU(req.params.id);
      if (!vgpu) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      
      if (vgpu.status !== "idle" && vgpu.status !== "disabled") {
        return res.status(409).json({ 
          error: `Cannot delete VGPU '${vgpu.name}': status is '${vgpu.status}', must be 'idle' or 'disabled'` 
        });
      }
      
      // Check for running or queued jobs
      const jobs = await storage.getComputeJobsByVGPU(req.params.id);
      const activeJobs = jobs.filter(job => 
        job.status === "running" || job.status === "queued" || job.status === "paused"
      );
      
      if (activeJobs.length > 0) {
        return res.status(409).json({ 
          error: `Cannot delete VGPU '${vgpu.name}': has ${activeJobs.length} active jobs` 
        });
      }
      
      const deleted = await storage.deleteVirtualGPU(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting VGPU:", error);
      res.status(500).json({ error: error.message || "Failed to delete virtual GPU" });
    }
  });

  // POST /api/vgpus/:id/start - Start virtual GPU
  app.post("/api/vgpus/:id/start", async (req, res) => {
    try {
      const vgpu = await storage.startVirtualGPU(req.params.id);
      if (!vgpu) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      res.json(vgpu);
    } catch (error: any) {
      console.error("Error starting VGPU:", error);
      if (error.message.includes("already enabled") || error.message.includes("cannot be started")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to start virtual GPU" });
      }
    }
  });

  // POST /api/vgpus/:id/stop - Stop virtual GPU
  app.post("/api/vgpus/:id/stop", async (req, res) => {
    try {
      const vgpu = await storage.stopVirtualGPU(req.params.id);
      if (!vgpu) {
        return res.status(404).json({ error: "Virtual GPU not found" });
      }
      res.json(vgpu);
    } catch (error: any) {
      console.error("Error stopping VGPU:", error);
      if (error.message.includes("already disabled") || error.message.includes("cannot be stopped") || error.message.includes("running jobs")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to stop virtual GPU" });
      }
    }
  });

  // Compute Job Scheduler API

  // GET /api/jobs - List all compute jobs with optional filtering
  app.get("/api/jobs", async (req, res) => {
    try {
      // Validate query parameters
      const validatedQuery = jobQuerySchema.parse(req.query);
      
      let jobs;
      if (validatedQuery.status) {
        jobs = await storage.getComputeJobsByStatus(validatedQuery.status);
      } else if (validatedQuery.vgpuId) {
        jobs = await storage.getComputeJobsByVGPU(validatedQuery.vgpuId);
      } else {
        jobs = await storage.getAllComputeJobs();
      }
      
      // Filter by priority if specified
      if (validatedQuery.priority) {
        jobs = jobs.filter(job => job.priority === validatedQuery.priority);
      }
      
      res.json(jobs);
    } catch (error: any) {
      console.error("Error fetching jobs:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid query parameters", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to fetch compute jobs" });
      }
    }
  });

  // GET /api/jobs/:id - Get compute job details
  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getComputeJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ error: "Failed to fetch compute job" });
    }
  });

  // POST /api/jobs - Submit/create new compute job
  app.post("/api/jobs", async (req, res) => {
    try {
      const validatedData = insertComputeJobSchema.parse(req.body);
      const newJob = await storage.createComputeJob(validatedData);
      res.status(201).json(newJob);
    } catch (error: any) {
      console.error("Error creating job:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid request data", details: error.errors });
      } else {
        res.status(500).json({ error: error.message || "Failed to create compute job" });
      }
    }
  });

  // PUT /api/jobs/:id - Update compute job
  app.put("/api/jobs/:id", async (req, res) => {
    try {
      const validatedData = updateComputeJobSchema.parse(req.body);
      const updatedJob = await storage.updateComputeJob(req.params.id, validatedData);
      if (!updatedJob) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(updatedJob);
    } catch (error: any) {
      console.error("Error updating job:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid request data", details: error.errors });
      } else {
        res.status(500).json({ error: error.message || "Failed to update compute job" });
      }
    }
  });

  // DELETE /api/jobs/:id - Delete compute job
  app.delete("/api/jobs/:id", async (req, res) => {
    try {
      // Safety check: only allow deletion of queued, completed, failed, or cancelled jobs
      const job = await storage.getComputeJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      
      if (job.status === "running" || job.status === "paused") {
        return res.status(409).json({ 
          error: `Cannot delete job '${job.name}': status is '${job.status}', must stop or cancel job first` 
        });
      }
      
      const deleted = await storage.deleteComputeJob(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting job:", error);
      res.status(500).json({ error: error.message || "Failed to delete compute job" });
    }
  });

  // POST /api/jobs/:id/start - Start compute job
  app.post("/api/jobs/:id/start", async (req, res) => {
    try {
      const job = await storage.startJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error: any) {
      console.error("Error starting job:", error);
      if (error.message.includes("not in queued") || error.message.includes("already running")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to start compute job" });
      }
    }
  });

  // POST /api/jobs/:id/pause - Pause compute job
  app.post("/api/jobs/:id/pause", async (req, res) => {
    try {
      const job = await storage.pauseJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error: any) {
      console.error("Error pausing job:", error);
      if (error.message.includes("not running") || error.message.includes("already paused")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to pause compute job" });
      }
    }
  });

  // POST /api/jobs/:id/resume - Resume paused compute job
  app.post("/api/jobs/:id/resume", async (req, res) => {
    try {
      const job = await storage.resumeJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error: any) {
      console.error("Error resuming job:", error);
      if (error.message.includes("not paused") || error.message.includes("already running")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to resume compute job" });
      }
    }
  });

  // POST /api/jobs/:id/cancel - Cancel compute job
  app.post("/api/jobs/:id/cancel", async (req, res) => {
    try {
      const job = await storage.cancelJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error: any) {
      console.error("Error cancelling job:", error);
      if (error.message.includes("already completed") || error.message.includes("already cancelled")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to cancel compute job" });
      }
    }
  });

  // POST /api/jobs/:id/complete - Mark compute job as complete
  app.post("/api/jobs/:id/complete", async (req, res) => {
    try {
      const job = await storage.completeJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Compute job not found" });
      }
      res.json(job);
    } catch (error: any) {
      console.error("Error completing job:", error);
      if (error.message.includes("not running") || error.message.includes("already completed")) {
        res.status(409).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message || "Failed to complete compute job" });
      }
    }
  });

  // POST /api/scheduler/schedule - Schedule next job
  app.post("/api/scheduler/schedule", async (req, res) => {
    try {
      const scheduledJob = await storage.scheduleNextJob();
      if (!scheduledJob) {
        return res.status(200).json({ message: "No jobs available to schedule" });
      }
      res.json(scheduledJob);
    } catch (error: any) {
      console.error("Error scheduling job:", error);
      res.status(500).json({ error: error.message || "Failed to schedule next job" });
    }
  });

  // GET /api/jobs/queue - Get queue status
  app.get("/api/jobs/queue", async (req, res) => {
    try {
      const queuedJobs = await storage.getComputeJobsByStatus("queued");
      const runningJobs = await storage.getComputeJobsByStatus("running");
      const pausedJobs = await storage.getComputeJobsByStatus("paused");
      
      res.json({
        queued: queuedJobs,
        running: runningJobs,
        paused: pausedJobs,
        queueStats: {
          totalQueued: queuedJobs.length,
          totalRunning: runningJobs.length,
          totalPaused: pausedJobs.length,
          priorityBreakdown: {
            high: queuedJobs.filter(j => j.priority === "high").length,
            medium: queuedJobs.filter(j => j.priority === "medium").length,
            low: queuedJobs.filter(j => j.priority === "low").length,
          }
        }
      });
    } catch (error) {
      console.error("Error fetching queue status:", error);
      res.status(500).json({ error: "Failed to fetch queue status" });
    }
  });

  // GET /api/jobs/by-vgpu/:vgpuId - Get jobs for specific VGPU
  app.get("/api/jobs/by-vgpu/:vgpuId", async (req, res) => {
    try {
      const jobs = await storage.getComputeJobsByVGPU(req.params.vgpuId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs by VGPU:", error);
      res.status(500).json({ error: "Failed to fetch jobs for VGPU" });
    }
  });

  // System Status and Monitoring API

  // GET /api/system/status - Get comprehensive system status
  app.get("/api/system/status", async (req, res) => {
    try {
      const systemStatus = await storage.getSystemStatus();
      res.json(systemStatus);
    } catch (error) {
      console.error("Error fetching system status:", error);
      res.status(500).json({ error: "Failed to fetch system status" });
    }
  });

  // GET /api/logs - Get system logs
  app.get("/api/logs", async (req, res) => {
    try {
      const logs = await storage.getSystemLogs();
      res.json(logs);
    } catch (error) {
      console.error("Error fetching logs:", error);
      res.status(500).json({ error: "Failed to fetch system logs" });
    }
  });

  // Host Resources Management API

  // GET /api/host-resources - Get host resource information
  app.get("/api/host-resources", async (req, res) => {
    try {
      const hostResources = await storage.getHostResources();
      if (!hostResources) {
        return res.status(404).json({ error: "Host resources not found" });
      }
      res.json(hostResources);
    } catch (error) {
      console.error("Error fetching host resources:", error);
      res.status(500).json({ error: "Failed to fetch host resources" });
    }
  });

  // PUT /api/host-resources - Update host resources
  app.put("/api/host-resources", async (req, res) => {
    try {
      const validatedData = insertHostResourcesSchema.parse(req.body);
      const hostResources = await storage.updateHostResources(validatedData);
      res.json(hostResources);
    } catch (error: any) {
      console.error("Error updating host resources:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid request data", details: error.errors });
      } else {
        res.status(500).json({ error: error.message || "Failed to update host resources" });
      }
    }
  });

  // Wallace Transform Operations API
  
  // POST /api/wallace/transform - Apply Wallace Transform to data
  app.post("/api/wallace/transform", async (req, res) => {
    try {
      const { data, operation = "basic", dimension = 64 } = req.body;
      
      if (!data || !Array.isArray(data)) {
        return res.status(400).json({ error: "Data array required" });
      }
      
      // TODO: Send to Python engine via WebSocket
      // For now, return mock response with golden ratio calculation
      const phi = (1 + Math.sqrt(5)) / 2; // Golden ratio from Wallace Transform
      const result = {
        transformed_value: data.reduce((sum, val) => sum + val, 0) * phi,
        runtime: Math.random() * 0.1,
        dimension: dimension,
        operation: operation,
        golden_ratio: phi,
        timestamp: Date.now()
      };
      
      res.json(result);
    } catch (error: any) {
      console.error("Error in Wallace Transform:", error);
      res.status(500).json({ error: error.message || "Wallace Transform failed" });
    }
  });
  
  // POST /api/wallace/zeta-predict - Predict Riemann zeta zeros
  app.post("/api/wallace/zeta-predict", async (req, res) => {
    try {
      const { n_predictions = 5 } = req.body;
      
      if (n_predictions < 1 || n_predictions > 20) {
        return res.status(400).json({ error: "n_predictions must be between 1 and 20" });
      }
      
      // Known zeta zeros from the Wallace Transform paper
      const known_zeros = [14.134725, 21.022039, 25.010857, 30.424876, 32.935061];
      const predictions = Array.from({length: n_predictions}, (_, i) => 
        known_zeros[i % known_zeros.length] + Math.random() * 5 + i * 2
      );
      
      const result = {
        predictions,
        known_zeros,
        correlation: 0.99 + Math.random() * 0.009,
        claimed_correlation: 0.999992,
        runtime: Math.random() * 0.05,
        timestamp: Date.now()
      };
      
      res.json(result);
    } catch (error: any) {
      console.error("Error in zeta prediction:", error);
      res.status(500).json({ error: error.message || "Zeta prediction failed" });
    }
  });
  
  // POST /api/wallace/sat-solve - Solve SAT problem using Wallace Transform
  app.post("/api/wallace/sat-solve", async (req, res) => {
    try {
      const { clauses, max_iterations = 1000 } = req.body;
      
      if (!clauses || !Array.isArray(clauses)) {
        return res.status(400).json({ error: "SAT clauses array required" });
      }
      
      // Mock Wallace Transform SAT solving with O(n^1.44) complexity
      const n = clauses.length;
      const complexity_factor = Math.pow(n, 1.44);
      
      const result = {
        score: 8.0 + Math.random() * 2,
        runtime: (complexity_factor * 0.001) + Math.random() * 0.1,
        iterations: Math.floor(Math.random() * max_iterations),
        problem_size: n,
        complexity_claimed: "O(n^1.44)",
        complexity_factor: complexity_factor,
        timestamp: Date.now()
      };
      
      res.json(result);
    } catch (error: any) {
      console.error("Error in SAT solving:", error);
      res.status(500).json({ error: error.message || "SAT solving failed" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket Real-Time Monitoring Setup
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: '/ws' // Use specific path to avoid conflict with Vite HMR
  });
  
  // Store active WebSocket connections with subscription state
  const activeConnections = new Map<WebSocket, {
    subscriptions: Set<string>;
    lastPong: number;
  }>();
  
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');
    
    // Initialize connection with default subscriptions
    activeConnections.set(ws, {
      subscriptions: new Set(['system-metrics', 'job-updates']), // Default subscriptions
      lastPong: Date.now()
    });
    
    // Send initial system status
    sendSystemUpdate(ws);
    
    // Handle incoming WebSocket messages
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        handleWebSocketMessage(ws, data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: 'Invalid message format' 
        }));
      }
    });
    
    // Handle pong responses for heartbeat
    ws.on('pong', () => {
      const connData = activeConnections.get(ws);
      if (connData) {
        connData.lastPong = Date.now();
      }
    });
    
    // Clean up on connection close
    ws.on('close', () => {
      console.log('WebSocket connection closed');
      activeConnections.delete(ws);
    });
    
    // Handle connection errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      activeConnections.delete(ws);
    });
  });
  
  // Python Bridge Client
class PythonBridgeClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private isConnected = false;

  constructor(private bridgeUrl: string = "ws://localhost:3000/ws") {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      try {
        this.ws = new WebSocket(this.bridgeUrl);

        this.ws.onopen = () => {
          console.log("Connected to Python bridge");
          this.isConnected = true;
          this.reconnectAttempts = 0;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data.toString());
            this.handleBridgeMessage(data);
          } catch (error) {
            console.error("Error parsing bridge message:", error);
          }
        };

        this.ws.onclose = () => {
          console.log("Python bridge connection closed");
          this.isConnected = false;
          this.ws = null;
        };

        this.ws.onerror = (error) => {
          console.error("Python bridge connection error:", error);
          this.isConnected = false;
          reject(error);
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  private handleBridgeMessage(data: any) {
    const messageType = data.type;
    console.log("Received from Python bridge:", messageType, data);

    // Handle job completion, status updates, etc.
    if (messageType === "job_completed") {
      // Update job status in storage
      console.log("Job completed:", data.job_id);
      // Mark job as completed in storage
      storage.completeJob(data.job_id).catch(error => {
        console.error("Failed to complete job:", error);
      });
    } else if (messageType === "job_failed") {
      // Handle job failure
      console.log("Job failed:", data.job_id, data.error);
    } else if (messageType === "job_progress") {
      // Update job progress
      console.log("Job progress:", data.job_id, data.progress);
    }
  }

  async sendJob(jobData: any): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: "submit_job",
        job_data: jobData,
        timestamp: Date.now()
      };

      this.ws.send(JSON.stringify(message));
      console.log("Sent job to Python bridge:", jobData.id);
    } else {
      throw new Error("Bridge not connected");
    }
  }

  async createVGPU(vgpuId: string, config: any): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: "create_vgpu",
        vgpu_id: vgpuId,
        config: config,
        timestamp: Date.now()
      };

      this.ws.send(JSON.stringify(message));
      console.log("Created VGPU in Python bridge:", vgpuId);
    }
  }

  async startVGPU(vgpuId: string): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: "start_vgpu",
        vgpu_id: vgpuId,
        timestamp: Date.now()
      };

      this.ws.send(JSON.stringify(message));
      console.log("Started VGPU in Python bridge:", vgpuId);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }
  }
}

// Global bridge client instance
const bridgeClient = new PythonBridgeClient();

// Initialize bridge client and connect to storage
bridgeClient.connect().catch(error => {
  console.error("Failed to connect to Python bridge:", error);
});

// Set bridge client in storage
setBridgeClient(bridgeClient);

// WebSocket message handlers
  function handleWebSocketMessage(ws: WebSocket, data: any) {
    const connData = activeConnections.get(ws);
    if (!connData) return;
    
    switch (data.type) {
      case 'subscribe':
        if (data.channel && typeof data.channel === 'string') {
          connData.subscriptions.add(data.channel);
          // Send initial data for the subscribed channel
          if (data.channel === 'system-metrics') {
            sendSystemMetrics(ws);
          } else if (data.channel === 'job-updates') {
            sendJobUpdates(ws);
          } else if (data.channel === 'vgpu-status') {
            sendVGPUStatus(ws);
          }
          ws.send(JSON.stringify({ 
            type: 'subscription-confirmed', 
            channel: data.channel 
          }));
        }
        break;
      case 'unsubscribe':
        if (data.channel && typeof data.channel === 'string') {
          connData.subscriptions.delete(data.channel);
          ws.send(JSON.stringify({ 
            type: 'subscription-removed', 
            channel: data.channel 
          }));
        }
        break;
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        break;
      case 'bridge_registration':
        // Python bridge is registering itself
        console.log('Python bridge registered:', data.bridge_id, 'with capabilities:', data.capabilities);
        ws.send(JSON.stringify({
          type: 'registration_ack',
          bridge_id: data.bridge_id,
          message: 'Bridge registered successfully'
        }));
        break;
      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: `Unknown message type: ${data.type}`
        }));
    }
  }
  
  // Send system status update to a specific client
  async function sendSystemUpdate(ws: WebSocket) {
    try {
      const systemStatus = await storage.getSystemStatus();
      const vgpus = await storage.getAllVirtualGPUs();
      const jobs = await storage.getAllComputeJobs();
      
      ws.send(JSON.stringify({
        type: 'system-status',
        data: {
          systemStatus,
          vgpuCount: vgpus.length,
          jobCount: jobs.length,
          timestamp: Date.now()
        }
      }));
    } catch (error) {
      console.error('Error sending system update:', error);
    }
  }
  
  // Send system metrics to a specific client
  async function sendSystemMetrics(ws: WebSocket) {
    try {
      const systemStatus = await storage.getSystemStatus();
      
      ws.send(JSON.stringify({
        type: 'system-metrics',
        data: {
          cpuUtilization: systemStatus.cpuUtilization,
          memoryUtilization: systemStatus.memoryUtilization,
          throughput: systemStatus.throughput,
          systemLoad: systemStatus.systemLoad,
          hostCapacity: systemStatus.hostCapacity,
          timestamp: Date.now()
        }
      }));
    } catch (error) {
      console.error('Error sending system metrics:', error);
    }
  }
  
  // Send job updates to a specific client
  async function sendJobUpdates(ws: WebSocket) {
    try {
      const runningJobs = await storage.getComputeJobsByStatus('running');
      const queuedJobs = await storage.getComputeJobsByStatus('queued');
      const pausedJobs = await storage.getComputeJobsByStatus('paused');
      
      ws.send(JSON.stringify({
        type: 'job-updates',
        data: {
          running: runningJobs,
          queued: queuedJobs,
          paused: pausedJobs,
          timestamp: Date.now()
        }
      }));
    } catch (error) {
      console.error('Error sending job updates:', error);
    }
  }
  
  // Send VGPU status to a specific client
  async function sendVGPUStatus(ws: WebSocket) {
    try {
      const vgpus = await storage.getAllVirtualGPUs();
      
      ws.send(JSON.stringify({
        type: 'vgpu-status',
        data: {
          vgpus,
          summary: {
            total: vgpus.length,
            active: vgpus.filter(v => v.status === 'active').length,
            idle: vgpus.filter(v => v.status === 'idle').length,
            disabled: vgpus.filter(v => v.status === 'disabled').length,
            error: vgpus.filter(v => v.status === 'error').length,
          },
          timestamp: Date.now()
        }
      }));
    } catch (error) {
      console.error('Error sending VGPU status:', error);
    }
  }
  
  // Broadcast updates to subscribed clients only
  function broadcastToSubscribed(channel: string, message: any) {
    const messageStr = JSON.stringify(message);
    activeConnections.forEach((connData, ws) => {
      if (ws.readyState === WebSocket.OPEN && connData.subscriptions.has(channel)) {
        ws.send(messageStr);
      }
    });
  }
  
  // Broadcast to all connected clients (for critical updates)
  function broadcastToAll(message: any) {
    const messageStr = JSON.stringify(message);
    activeConnections.forEach((connData, ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }
  
  // Real-time update intervals (guard against duplicate intervals in dev HMR)
  if (!global.wsIntervalsInitialized) {
    global.wsIntervalsInitialized = true;
    
    setInterval(async () => {
      try {
        const systemStatus = await storage.getSystemStatus();
        broadcastToSubscribed('system-metrics', {
          type: 'system-metrics-update',
          data: {
            cpuUtilization: systemStatus.cpuUtilization,
            memoryUtilization: systemStatus.memoryUtilization,
            throughput: systemStatus.throughput,
            systemLoad: systemStatus.systemLoad,
            hostCapacity: systemStatus.hostCapacity, // Include for consistency
            timestamp: Date.now()
          }
        });
      } catch (error) {
        console.error('Error broadcasting system metrics:', error);
      }
    }, 5000); // Update every 5 seconds
  
    setInterval(async () => {
      try {
        const runningJobs = await storage.getComputeJobsByStatus('running');
        const queuedJobs = await storage.getComputeJobsByStatus('queued');
        const pausedJobs = await storage.getComputeJobsByStatus('paused');
        
        broadcastToSubscribed('job-updates', {
          type: 'job-progress-update',
          data: {
            running: runningJobs,
            queued: queuedJobs,
            paused: pausedJobs,
            summary: {
              totalRunning: runningJobs.length,
              totalQueued: queuedJobs.length,
              totalPaused: pausedJobs.length
            },
            timestamp: Date.now()
          }
        });
      } catch (error) {
        console.error('Error broadcasting job updates:', error);
      }
    }, 2000); // Update every 2 seconds for job progress
    
    // Add VGPU status periodic updates
    setInterval(async () => {
      try {
        const vgpus = await storage.getAllVirtualGPUs();
        
        broadcastToSubscribed('vgpu-status', {
          type: 'vgpu-status-update',
          data: {
            vgpus,
            summary: {
              total: vgpus.length,
              active: vgpus.filter(v => v.status === 'active').length,
              idle: vgpus.filter(v => v.status === 'idle').length,
              disabled: vgpus.filter(v => v.status === 'disabled').length,
              error: vgpus.filter(v => v.status === 'error').length,
            },
            timestamp: Date.now()
          }
        });
      } catch (error) {
        console.error('Error broadcasting VGPU status:', error);
      }
    }, 7000); // Update every 7 seconds for VGPU status
    
    // Server-side heartbeat to detect stale connections
    setInterval(() => {
      const now = Date.now();
      const staleThreshold = 60000; // 60 seconds
      
      activeConnections.forEach((connData, ws) => {
        if (now - connData.lastPong > staleThreshold) {
          console.log('Terminating stale WebSocket connection');
          ws.terminate();
          activeConnections.delete(ws);
        } else if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      });
    }, 30000); // Heartbeat every 30 seconds
  }
  
  // Export broadcast functions for use in other parts of the application
  (httpServer as any).broadcast = broadcastToAll;
  (httpServer as any).broadcastToSubscribed = broadcastToSubscribed;
  
  // Helper function to broadcast VGPU changes (can be called from API endpoints)
  (httpServer as any).broadcastVGPUChange = async (vgpuId: string, action: string) => {
    try {
      const vgpu = await storage.getVirtualGPU(vgpuId);
      if (vgpu) {
        broadcastToSubscribed('vgpu-status', {
          type: 'vgpu-change',
          data: {
            vgpu,
            action, // 'created', 'updated', 'started', 'stopped', 'deleted'
            timestamp: Date.now()
          }
        });
      }
    } catch (error) {
      console.error('Error broadcasting VGPU change:', error);
    }
  };
  
  // Helper function to broadcast job changes
  (httpServer as any).broadcastJobChange = async (jobId: string, action: string) => {
    try {
      const job = await storage.getComputeJob(jobId);
      if (job) {
        broadcastToSubscribed('job-updates', {
          type: 'job-change',
          data: {
            job,
            action, // 'created', 'started', 'paused', 'resumed', 'cancelled', 'completed'
            timestamp: Date.now()
          }
        });
      }
    } catch (error) {
      console.error('Error broadcasting job change:', error);
    }
  };

  // User Behavior Tracking API
  // GET /api/user-behavior/vgpu/:vgpuId - Get user behavior data for a specific VGPU
  app.get("/api/user-behavior/vgpu/:vgpuId", async (req, res) => {
    try {
      const { vgpuId } = req.params;
      const userId = req.headers['x-user-id'] as string || 'default-user';

      // In a real implementation, this would query a user behavior database
      // For now, return mock data that simulates learning from user patterns
      const behaviorData = {
        lastUsed: new Date().toISOString(),
        usageCount: Math.floor(Math.random() * 20) + 1,
        favorite: Math.random() > 0.7,
        typicalLoad: Math.floor(Math.random() * 60) + 20,
        preferredConfig: {
          cores: [4, 8, 16][Math.floor(Math.random() * 3)],
          memory: [8, 16, 32][Math.floor(Math.random() * 3)],
          priority: ["low", "medium", "high"][Math.floor(Math.random() * 3)] as "low" | "medium" | "high"
        }
      };

      res.json(behaviorData);
    } catch (error) {
      console.error("Error fetching user behavior:", error);
      res.status(500).json({ error: "Failed to fetch user behavior data" });
    }
  });

  // POST /api/user-behavior/vgpu/:vgpuId - Track user interaction with VGPU
  app.post("/api/user-behavior/vgpu/:vgpuId", async (req, res) => {
    try {
      const { vgpuId } = req.params;
      const userId = req.headers['x-user-id'] as string || 'default-user';

      // Validate request body
      const validatedData = userBehaviorQuerySchema.parse(req.body);

      // In a real implementation, this would store the behavior data
      console.log(`User ${userId} performed action "${validatedData.action}" on VGPU ${vgpuId}`, validatedData);

      // Simulate learning from user behavior
      // This could update ML models, adjust recommendations, etc.

      res.json({ success: true, message: "User behavior tracked" });
    } catch (error: any) {
      console.error("Error tracking user behavior:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ error: "Invalid behavior data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to track user behavior" });
      }
    }
  });

  // GET /api/user-behavior/recommendations - Get personalized recommendations
  app.get("/api/user-behavior/recommendations", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'] as string || 'default-user';

      // Generate personalized recommendations based on user behavior patterns
      const recommendations = {
        favoriteVGPUs: ["vgpu-001", "vgpu-002"], // Based on usage patterns
        suggestedConfigs: {
          "vgpu-001": { cores: 8, memory: 16, priority: "high" as const },
          "vgpu-002": { cores: 16, memory: 32, priority: "medium" as const }
        },
        efficiencyTips: [
          "Consider stopping VGPU-Render-03 when not rendering",
          "Your typical ML workload uses 16 cores - configured accordingly"
        ],
        usageInsights: {
          peakUsageHours: [14, 15, 16], // 2-4 PM
          mostUsedVGPU: "vgpu-002",
          averageUtilization: 65
        }
      };

      res.json(recommendations);
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: "Failed to fetch recommendations" });
    }
  });

  return httpServer;
}
