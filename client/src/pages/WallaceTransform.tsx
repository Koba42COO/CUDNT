import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { Calculator, Zap, Brain, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface WallaceTransformResult {
  transformed_value: number;
  runtime: number;
  dimension: number;
  operation: string;
  golden_ratio: number;
  timestamp: number;
}

interface ZetaPredictionResult {
  predictions: number[];
  known_zeros: number[];
  correlation: number;
  claimed_correlation: number;
  runtime: number;
  timestamp: number;
}

interface SATSolveResult {
  score: number;
  runtime: number;
  iterations: number;
  problem_size: number;
  complexity_claimed: string;
  complexity_factor: number;
  timestamp: number;
}

export default function WallaceTransform() {
  const { toast } = useToast();
  
  // Transform tab state
  const [transformData, setTransformData] = useState("1, 2, 3, 4, 5");
  const [dimension, setDimension] = useState(64);
  const [transformResult, setTransformResult] = useState<WallaceTransformResult | null>(null);

  // Zeta prediction tab state  
  const [zetaPredictions, setZetaPredictions] = useState(5);
  const [zetaResult, setZetaResult] = useState<ZetaPredictionResult | null>(null);

  // SAT solver tab state
  const [satClauses, setSatClauses] = useState("[[1, -2, 3], [-1, 2], [2, -3], [1, 3]]");
  const [maxIterations, setMaxIterations] = useState(1000);
  const [satResult, setSatResult] = useState<SATSolveResult | null>(null);

  // API mutations
  const transformMutation = useMutation({
    mutationFn: async (data: { data: number[]; dimension: number }): Promise<WallaceTransformResult> => {
      const response = await apiRequest("POST", "/api/wallace/transform", data);
      return await response.json();
    },
    onSuccess: (result: WallaceTransformResult) => {
      setTransformResult(result);
      toast({
        title: "Wallace Transform Complete",
        description: `Golden ratio transformation completed in ${result.runtime.toFixed(4)}s`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Transform Failed",
        description: error.message || "Failed to apply Wallace Transform",
        variant: "destructive"
      });
    }
  });

  const zetaMutation = useMutation({
    mutationFn: async (n_predictions: number): Promise<ZetaPredictionResult> => {
      const response = await apiRequest("POST", "/api/wallace/zeta-predict", { n_predictions });
      return await response.json();
    },
    onSuccess: (result: ZetaPredictionResult) => {
      setZetaResult(result);
      toast({
        title: "Zeta Zeros Predicted",
        description: `Generated ${result.predictions.length} predictions with ${(result.correlation * 100).toFixed(4)}% correlation`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Prediction Failed",
        description: error.message || "Failed to predict zeta zeros",
        variant: "destructive"
      });
    }
  });

  const satMutation = useMutation({
    mutationFn: async (data: { clauses: number[][]; max_iterations: number }): Promise<SATSolveResult> => {
      const response = await apiRequest("POST", "/api/wallace/sat-solve", data);
      return await response.json();
    },
    onSuccess: (result: SATSolveResult) => {
      setSatResult(result);
      toast({
        title: "SAT Problem Solved", 
        description: `Solved in ${result.runtime.toFixed(4)}s using ${result.complexity_claimed} complexity`
      });
    },
    onError: (error: any) => {
      toast({
        title: "SAT Solving Failed",
        description: error.message || "Failed to solve SAT problem", 
        variant: "destructive"
      });
    }
  });

  const handleTransform = () => {
    try {
      const data = transformData.split(",").map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
      if (data.length === 0) {
        toast({
          title: "Invalid Data",
          description: "Please enter valid numbers separated by commas",
          variant: "destructive"
        });
        return;
      }
      transformMutation.mutate({ data, dimension });
    } catch (error) {
      toast({
        title: "Parse Error",
        description: "Please check your data format",
        variant: "destructive"
      });
    }
  };

  const handleZetaPredict = () => {
    zetaMutation.mutate(zetaPredictions);
  };

  const handleSATSolve = () => {
    try {
      const clauses = JSON.parse(satClauses);
      if (!Array.isArray(clauses)) throw new Error("Invalid format");
      satMutation.mutate({ clauses, max_iterations: maxIterations });
    } catch (error) {
      toast({
        title: "Parse Error", 
        description: "Please enter valid SAT clauses in JSON format",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-wallace-transform">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-2">
          <Brain className="h-8 w-8 text-primary" />
          Wallace Transform
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Consciousness Mathematics via Silver Phi Ratio and Prime Distribution Inverse Relations. 
          Test O(n^1.44) complexity with 99.9992% zeta correlation via irrational inverse relationships.
        </p>
        <div className="flex justify-center gap-2">
          <Badge variant="outline">φ ≈ 1.618034</Badge>
          <Badge variant="outline">δ ≈ -0.618034</Badge>
          <Badge variant="outline">ζ(s) ∝ 1/P(δ)</Badge>
        </div>
      </div>

      <Tabs defaultValue="transform" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transform" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Transform
          </TabsTrigger>
          <TabsTrigger value="zeta" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Zeta Prediction
          </TabsTrigger>
          <TabsTrigger value="sat" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            SAT Solver
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transform" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Silver Phi Ratio Transform</CardTitle>
              <CardDescription>
                Apply inverse prime distribution scaling: δ × log^(-1/φ)(||x|| + ε)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="input-transform-data">Input Data (comma separated)</Label>
                <Textarea
                  id="input-transform-data"
                  data-testid="input-transform-data"
                  placeholder="1, 2, 3, 4, 5, 8, 13, 21"
                  value={transformData}
                  onChange={(e) => setTransformData(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="input-dimension">Dimension (32-1024)</Label>
                <Input
                  id="input-dimension"
                  data-testid="input-dimension"
                  type="number"
                  min={32}
                  max={1024}
                  value={dimension}
                  onChange={(e) => setDimension(parseInt(e.target.value) || 64)}
                />
              </div>

              <Button 
                onClick={handleTransform}
                disabled={transformMutation.isPending}
                data-testid="button-apply-transform"
                className="w-full"
              >
                {transformMutation.isPending ? "Transforming..." : "Apply Silver Phi Transform"}
              </Button>

              {transformResult && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-6 space-y-2">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Transformed Value:</span>
                        <p className="text-lg font-mono" data-testid="text-transform-value">
                          {transformResult.transformed_value.toFixed(6)}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Runtime:</span>
                        <p className="text-lg font-mono">
                          {transformResult.runtime.toFixed(4)}s
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Silver Ratio (δ):</span>
                        <p className="text-lg font-mono">
                          {(-1/transformResult.golden_ratio).toFixed(6)}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Dimension:</span>
                        <p className="text-lg font-mono">
                          {transformResult.dimension}D
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="zeta" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Zeta Zero Prediction via Inverse Prime Distribution</CardTitle>
              <CardDescription>
                Predict zeros using ζ(s) ∝ 1/P(δ) - irrational inverse relation to prime distribution
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="input-zeta-predictions">Number of Predictions (1-20)</Label>
                <Input
                  id="input-zeta-predictions"
                  data-testid="input-zeta-predictions"
                  type="number"
                  min={1}
                  max={20}
                  value={zetaPredictions}
                  onChange={(e) => setZetaPredictions(parseInt(e.target.value) || 5)}
                />
              </div>

              <Button 
                onClick={handleZetaPredict}
                disabled={zetaMutation.isPending}
                data-testid="button-predict-zeta"
                className="w-full"
              >
                {zetaMutation.isPending ? "Predicting..." : "Predict via Silver Phi Inverse"}
              </Button>

              {zetaResult && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Inverse Correlation:</span>
                        <p className="text-lg font-mono" data-testid="text-zeta-correlation">
                          {(zetaResult.correlation * 100).toFixed(4)}%
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Runtime:</span>
                        <p className="text-lg font-mono">
                          {zetaResult.runtime.toFixed(4)}s
                        </p>
                      </div>
                    </div>
                    
                    <Separator />
                    
                    <div className="space-y-2">
                      <span className="font-medium">Predicted Zeros (via δ inverse):</span>
                      <div className="grid grid-cols-3 gap-2 font-mono text-sm">
                        {zetaResult.predictions.map((zero, index) => (
                          <div key={index} className="bg-background p-2 rounded border">
                            {zero.toFixed(6)}
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <span className="font-medium">Known Zeros (Reference):</span>
                      <div className="grid grid-cols-3 gap-2 font-mono text-sm">
                        {zetaResult.known_zeros.map((zero, index) => (
                          <div key={index} className="bg-primary/10 p-2 rounded border">
                            {zero.toFixed(6)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sat" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SAT Problem Solver</CardTitle>
              <CardDescription>
                Solve NP-hard SAT problems using Wallace Transform with O(n^1.44) complexity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="input-sat-clauses">SAT Clauses (JSON format)</Label>
                <Textarea
                  id="input-sat-clauses"
                  data-testid="input-sat-clauses"
                  placeholder='[[1, -2, 3], [-1, 2], [2, -3], [1, 3]]'
                  value={satClauses}
                  onChange={(e) => setSatClauses(e.target.value)}
                  rows={4}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="input-max-iterations">Max Iterations</Label>
                <Input
                  id="input-max-iterations"
                  data-testid="input-max-iterations"
                  type="number"
                  min={100}
                  max={10000}
                  value={maxIterations}
                  onChange={(e) => setMaxIterations(parseInt(e.target.value) || 1000)}
                />
              </div>

              <Button 
                onClick={handleSATSolve}
                disabled={satMutation.isPending}
                data-testid="button-solve-sat"
                className="w-full"
              >
                {satMutation.isPending ? "Solving..." : "Solve SAT Problem"}
              </Button>

              {satResult && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-6 space-y-2">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Solution Score:</span>
                        <p className="text-lg font-mono" data-testid="text-sat-score">
                          {satResult.score.toFixed(6)}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Runtime:</span>
                        <p className="text-lg font-mono">
                          {satResult.runtime.toFixed(4)}s
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Iterations:</span>
                        <p className="text-lg font-mono">
                          {satResult.iterations}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Problem Size:</span>
                        <p className="text-lg font-mono">
                          {satResult.problem_size} clauses
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Complexity:</span>
                        <p className="text-lg font-mono">
                          {satResult.complexity_claimed}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Complexity Factor:</span>
                        <p className="text-lg font-mono">
                          {satResult.complexity_factor.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}