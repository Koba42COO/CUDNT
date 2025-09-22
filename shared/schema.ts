import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Host Resource Capacity
export const hostResources = pgTable("host_resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  totalCores: integer("total_cores").notNull(),
  totalMemory: integer("total_memory").notNull(), // in GB
  availableCores: integer("available_cores").notNull(),
  availableMemory: integer("available_memory").notNull(), // in GB
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Virtual GPU Management
export const virtualGPUs = pgTable("virtual_gpus", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  cores: integer("cores").notNull(),
  memory: integer("memory").notNull(), // in GB
  status: text("status").notNull().default("idle"), // active, idle, error, disabled
  priority: text("priority").notNull().default("medium"), // high, medium, low
  utilization: integer("utilization").default(0), // CPU utilization % (0-100)
  memoryUsed: integer("memory_used").default(0), // in GB
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Compute Jobs
export const computeJobs = pgTable("compute_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  status: text("status").notNull().default("queued"), // running, queued, completed, failed, paused
  progress: integer("progress").default(0), // completion % (0-100)
  priority: text("priority").notNull().default("medium"), // high, medium, low
  vgpuId: varchar("vgpu_id").references(() => virtualGPUs.id),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  duration: integer("duration").default(0), // in seconds
  estimatedDuration: integer("estimated_duration").default(300), // estimated duration in seconds (5 minutes default)
  jobType: text("job_type").notNull(), // matrix_mult, neural_net, vector_ops, etc.
  parameters: json("parameters").default('{}'), // job-specific configuration
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Performance Metrics
export const performanceMetrics = pgTable("performance_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timestamp: timestamp("timestamp").defaultNow(),
  vgpuId: varchar("vgpu_id").references(() => virtualGPUs.id), // null for system-wide metrics
  cpuUtilization: integer("cpu_utilization").notNull(), // % (0-100)
  memoryUsage: integer("memory_usage").notNull(), // % (0-100)
  throughput: integer("throughput").notNull(), // operations per second
  activeJobs: integer("active_jobs").notNull(),
  activeVGPUs: integer("active_vgpus").notNull(),
  systemLoad: integer("system_load").notNull(), // % (0-100)
});

// System Logs
export const systemLogs = pgTable("system_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timestamp: timestamp("timestamp").defaultNow(),
  level: text("level").notNull(), // info, warn, error, debug
  source: text("source").notNull(), // VGPU-Core, JobScheduler, ResourceMgr, etc.
  message: text("message").notNull(),
  vgpuId: varchar("vgpu_id").references(() => virtualGPUs.id), // optional context
  jobId: varchar("job_id").references(() => computeJobs.id), // optional context
  metadata: json("metadata").default('{}'), // additional context data
});

// Zod schemas for validation
export const insertHostResourcesSchema = createInsertSchema(hostResources).omit({
  id: true,
  updatedAt: true,
});

export const insertVirtualGPUSchema = createInsertSchema(virtualGPUs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  utilization: true,
  memoryUsed: true,
});

export const updateVirtualGPUSchema = createInsertSchema(virtualGPUs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  utilization: true, // System-managed field
  memoryUsed: true,  // System-managed field
}).partial();

export const insertComputeJobSchema = createInsertSchema(computeJobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  startTime: true,
  endTime: true,
  duration: true,
  progress: true,
});

export const updateComputeJobSchema = createInsertSchema(computeJobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const insertPerformanceMetricSchema = createInsertSchema(performanceMetrics).omit({
  id: true,
  timestamp: true,
});

export const insertSystemLogSchema = createInsertSchema(systemLogs).omit({
  id: true,
  timestamp: true,
  vgpuId: true,
  jobId: true,
});

// TypeScript types
export type HostResources = typeof hostResources.$inferSelect;
export type InsertHostResources = z.infer<typeof insertHostResourcesSchema>;

export type VirtualGPU = typeof virtualGPUs.$inferSelect;
export type InsertVirtualGPU = z.infer<typeof insertVirtualGPUSchema>;
export type UpdateVirtualGPU = z.infer<typeof updateVirtualGPUSchema>;

export type ComputeJob = typeof computeJobs.$inferSelect;
export type InsertComputeJob = z.infer<typeof insertComputeJobSchema>;
export type UpdateComputeJob = z.infer<typeof updateComputeJobSchema>;

export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type InsertPerformanceMetric = z.infer<typeof insertPerformanceMetricSchema>;

export type SystemLog = typeof systemLogs.$inferSelect;
export type InsertSystemLog = z.infer<typeof insertSystemLogSchema>;

// API Response types with normalized numbers
export type VirtualGPUResponse = Omit<VirtualGPU, 'utilization'> & {
  utilization: number;
};

export type ComputeJobResponse = Omit<ComputeJob, 'progress'> & {
  progress: number;
};

export type PerformanceMetricResponse = {
  id: string;
  timestamp: Date;
  vgpuId: string | null;
  cpuUtilization: number;
  memoryUsage: number;
  throughput: number;
  activeJobs: number;
  activeVGPUs: number;
  systemLoad: number;
};

// System status and stats
export type VirtualGPUStats = {
  totalCores: number;
  activeCores: number;
  totalMemory: number;
  usedMemory: number;
  utilization: number;
};

export type SystemStatus = {
  totalVGPUs: number;
  activeVGPUs: number;
  runningJobs: number;
  queuedJobs: number;
  cpuUtilization: number;
  memoryUtilization: number;
  throughput: number;
  systemLoad: number;
  hostCapacity?: {
    totalCores: number;
    availableCores: number;
    totalMemory: number;
    availableMemory: number;
  };
};

// Job transition types
export type JobTransition = {
  jobId: string;
  fromStatus: string;
  toStatus: string;
  timestamp: Date;
  vgpuId?: string;
};
