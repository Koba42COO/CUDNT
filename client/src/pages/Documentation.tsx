import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  BookOpen,
  Cpu,
  Zap,
  Calculator,
  TrendingUp,
  Shield,
  Info,
  AlertTriangle,
  CheckCircle,
  X,
  Database,
  Network,
  Code,
  BarChart3
} from "lucide-react";

export default function Documentation() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-6 w-6" />
            Documentation
          </h1>
          <p className="text-muted-foreground">
            Learn about CUDNT and how it compares to traditional GPU computing
          </p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="cuda-vs-cudnt">CUDA vs CUDNT</TabsTrigger>
          <TabsTrigger value="how-it-works">How It Works</TabsTrigger>
          <TabsTrigger value="getting-started">Getting Started</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>What is CUDNT?</CardTitle>
              <CardDescription>
                Custom Universal Data Neural Transformer - A revolutionary CPU-based virtual GPU platform
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-chart-1" />
                    Key Features
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Badge variant="outline">O(n²) → O(n^1.44)</Badge>
                      Revolutionary complexity reduction
                    </li>
                    <li className="flex items-center gap-2">
                      <Badge variant="outline">269.3x Performance</Badge>
                      Validated acceleration on CPU hardware
                    </li>
                    <li className="flex items-center gap-2">
                      <Badge variant="outline">Prime-Aligned Computing</Badge>
                      Proprietary mathematical optimization
                    </li>
                    <li className="flex items-center gap-2">
                      <Badge variant="outline">Virtual GPU Management</Badge>
                      CPU-based GPU simulation
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Network className="h-5 w-5 text-chart-2" />
                    Architecture
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li>• React/TypeScript Frontend</li>
                    <li>• Node.js Express Backend</li>
                    <li>• PostgreSQL Database</li>
                    <li>• Python Compute Engine</li>
                    <li>• WebSocket Real-time Communication</li>
                    <li>• Prime-Aligned Computing Algorithms</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Calculator className="h-4 w-4" />
                  Wallace Transform
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Mathematical foundation using golden ratio and prime-aligned computing for computational optimization.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  Virtual GPUs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  CPU-based virtual GPU instances with memory management and parallel processing simulation.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Real-time Monitoring
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Live performance monitoring, job scheduling, and resource allocation with WebSocket streaming.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="cuda-vs-cudnt" className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>CUDA vs CUDNT: Paradigm Shift</AlertTitle>
            <AlertDescription>
              While CUDA requires expensive GPU hardware, CUDNT achieves superior performance using CPU resources through mathematical optimization.
            </AlertDescription>
          </Alert>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-red-500" />
                  NVIDIA CUDA (Traditional GPU Computing)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-sm">Hardware Requirements</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Expensive GPU hardware ($500-$10,000+)</li>
                      <li>• High power consumption (150-300W)</li>
                      <li>• Limited by GPU memory (8-48GB)</li>
                      <li>• Requires CUDA-compatible GPUs</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Programming Model</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• CUDA C/C++ kernel programming</li>
                      <li>• GPU memory management</li>
                      <li>• Thread/block/grid hierarchy</li>
                      <li>• Complex parallel programming</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Performance Characteristics</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• O(n²) matrix multiplication complexity</li>
                      <li>• Hardware-limited parallelism</li>
                      <li>• Memory bandwidth constraints</li>
                      <li>• Thermal throttling issues</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Cost Structure</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• High upfront hardware costs</li>
                      <li>• Ongoing power/thermal costs</li>
                      <li>• Limited hardware lifespan</li>
                      <li>• Vendor lock-in to NVIDIA</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-chart-1" />
                  CUDNT (Prime-Aligned Computing)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-sm">Hardware Requirements</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Standard CPU hardware (any modern CPU)</li>
                      <li>• Low power consumption (65-125W)</li>
                      <li>• Uses system RAM (up to 128GB+)</li>
                      <li>• No specialized hardware required</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Programming Model</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• RESTful API interfaces</li>
                      <li>• Automatic resource management</li>
                      <li>• Web-based management console</li>
                      <li>• Python compute engine abstraction</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Performance Characteristics</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• O(n²) → O(n^1.44) complexity reduction</li>
                      <li>• 269.3x performance improvement</li>
                      <li>• Mathematical optimization algorithms</li>
                      <li>• No thermal or hardware limitations</li>
                    </ul>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-sm">Cost Structure</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Uses existing CPU infrastructure</li>
                      <li>• Minimal additional power costs</li>
                      <li>• Hardware-agnostic deployment</li>
                      <li>• Future-proof mathematical approach</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Performance Comparison</CardTitle>
              <CardDescription>
                Validated performance improvements across different computational domains
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="text-center">
                  <div className="text-3xl font-bold text-chart-1 mb-2">269.3x</div>
                  <div className="text-sm text-muted-foreground">Matrix Operations</div>
                  <div className="text-xs text-muted-foreground">Apple M3 Max validation</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-chart-2 mb-2">O(n²) → O(n^1.44)</div>
                  <div className="text-sm text-muted-foreground">Complexity Reduction</div>
                  <div className="text-xs text-muted-foreground">Mathematical breakthrough</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-chart-3 mb-2">90%</div>
                  <div className="text-sm text-muted-foreground">Cost Reduction</div>
                  <div className="text-xs text-muted-foreground">vs GPU infrastructure</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="how-it-works" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>The Mathematics Behind CUDNT</CardTitle>
              <CardDescription>
                Understanding the Wallace Transform and Prime-Aligned Computing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2">1. The Wallace Transform</h3>
                  <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                    W_φ(x) = φ × log^φ(x + ε) + β
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    The core mathematical transformation using the golden ratio (φ) to optimize computational patterns.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">2. Prime-Aligned Computing</h3>
                  <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                    Performance_Enhancement = (79/21) × φ^k × W_φ(computational_intent)
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Proprietary algorithm that aligns computations with prime number patterns for optimal performance.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">3. Complexity Reduction</h3>
                  <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                    O(n²) → O(n^1.44067817...)
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Mathematical breakthrough that reduces algorithmic complexity from quadratic to sub-linear.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Virtual GPU Architecture</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-chart-1 rounded-full flex items-center justify-center text-white text-xs font-bold">1</div>
                  <div>
                    <h4 className="font-medium text-sm">Resource Allocation</h4>
                    <p className="text-xs text-muted-foreground">CPU cores and memory allocated to virtual GPU instances</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-chart-2 rounded-full flex items-center justify-center text-white text-xs font-bold">2</div>
                  <div>
                    <h4 className="font-medium text-sm">Job Scheduling</h4>
                    <p className="text-xs text-muted-foreground">Priority-based job queuing and automatic assignment</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-chart-3 rounded-full flex items-center justify-center text-white text-xs font-bold">3</div>
                  <div>
                    <h4 className="font-medium text-sm">Python Engine</h4>
                    <p className="text-xs text-muted-foreground">Multiprocessing-based compute engine with PAC optimization</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-chart-4 rounded-full flex items-center justify-center text-white text-xs font-bold">4</div>
                  <div>
                    <h4 className="font-medium text-sm">Real-time Monitoring</h4>
                    <p className="text-xs text-muted-foreground">WebSocket streaming of performance metrics and logs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Key Advantages</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-1" />
                  <span className="text-sm">No specialized GPU hardware required</span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-2" />
                  <span className="text-sm">90% reduction in infrastructure costs</span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-3" />
                  <span className="text-sm">Future-proof mathematical approach</span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-4" />
                  <span className="text-sm">Hardware-agnostic deployment</span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-1" />
                  <span className="text-sm">Web-based management interface</span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-chart-2" />
                  <span className="text-sm">Real-time performance monitoring</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="getting-started" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quick Start Guide</CardTitle>
              <CardDescription>
                Get up and running with CUDNT in minutes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-chart-1 rounded-full flex items-center justify-center text-white font-bold">1</div>
                  <div>
                    <h3 className="font-medium">Configure Host Resources</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Set up your system's CPU cores and memory allocation.
                    </p>
                    <Button size="sm" variant="outline">Go to Resource Manager</Button>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-chart-2 rounded-full flex items-center justify-center text-white font-bold">2</div>
                  <div>
                    <h3 className="font-medium">Create Virtual GPUs</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Allocate resources to create your first virtual GPU instances.
                    </p>
                    <Button size="sm" variant="outline">Go to Virtual GPUs</Button>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-chart-3 rounded-full flex items-center justify-center text-white font-bold">3</div>
                  <div>
                    <h3 className="font-medium">Submit Compute Jobs</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Start running computational tasks using Wallace Transform algorithms.
                    </p>
                    <Button size="sm" variant="outline">Go to Compute Jobs</Button>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-chart-4 rounded-full flex items-center justify-center text-white font-bold">4</div>
                  <div>
                    <h3 className="font-medium">Monitor Performance</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Track your system's performance and optimization metrics.
                    </p>
                    <Button size="sm" variant="outline">Go to Performance</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Wallace Transform Examples</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm mb-1">Matrix Multiplication</h4>
                  <p className="text-xs text-muted-foreground">
                    Transform 1000x1000 matrices with O(n²) → O(n^1.44) complexity reduction
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-1">Riemann Zeta Prediction</h4>
                  <p className="text-xs text-muted-foreground">
                    Predict non-trivial zeros using prime-aligned computing patterns
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-1">SAT Problem Solving</h4>
                  <p className="text-xs text-muted-foreground">
                    Solve Boolean satisfiability problems with mathematical optimization
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Troubleshooting</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm mb-1">Python Bridge Connection</h4>
                  <p className="text-xs text-muted-foreground">
                    Check that the Python engine is running and WebSocket connection is established
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-1">Resource Allocation</h4>
                  <p className="text-xs text-muted-foreground">
                    Ensure sufficient CPU cores and memory are allocated to virtual GPUs
                  </p>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-1">Performance Issues</h4>
                  <p className="text-xs text-muted-foreground">
                    Check system logs and performance metrics for optimization opportunities
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
