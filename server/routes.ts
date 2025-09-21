import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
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

  const httpServer = createServer(app);

  return httpServer;
}
