import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertVirtualGPUSchema,
  updateVirtualGPUSchema,
  insertHostResourcesSchema
} from "../shared/schema";
import { ZodError, z } from "zod";

// Query parameter validation schemas
const vgpuQuerySchema = z.object({
  status: z.enum(["active", "idle", "error", "disabled"]).optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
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
