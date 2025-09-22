import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { Calculator, Zap, Brain, Database, Loader2, Activity, CheckCircle, AlertCircle } from "lucide-react";

interface WallaceResult {
  transformed_value: number;
  runtime: number;
  dimension: number;
  operation: string;
  golden_ratio: number;
  timestamp: number;
}

interface ZetaResult {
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

export default function PythonBridge() {
  const [transformData, setTransformData] = useState("1, 2, 3, 4, 5");
  const [dimension, setDimension] = useState(64);
  const [nPredictions, setNPredictions] = useState(5);
  const [satClauses, setSatClauses] = useState('[[1, -2], [-1, 2], [1, 2]]');
  const [maxIterations, setMaxIterations] = useState(1000);

  const [transformResult, setTransformResult] = useState<WallaceResult | null>(null);
  const [zetaResult, setZetaResult] = useState<ZetaResult | null>(null);
  const [satResult, setSatResult] = useState<SATSolveResult | null>(null);

  const [transformLoading, setTransformLoading] = useState(false);
  const [zetaLoading, setZetaLoading] = useState(false);
  const [satLoading, setSatLoading] = useState(false);

  // Check bridge connectivity (mock for now)
  const { data: bridgeStatus } = useQuery({
    queryKey: ["/api/system/status"],
    refetchInterval: 5000,
  });

  const handleWallaceTransform = async () => {
    setTransformLoading(true);
    try {
      const response = await apiRequest('POST', '/api/wallace/transform', {
        data: transformData.split(',').map(x => parseFloat(x.trim())),
        operation: "basic",
        dimension: dimension
      });
      const result = await response.json();
      setTransformResult(result);
    } catch (error) {
      console.error('Wallace transform failed:', error);
    } finally {
      setTransformLoading(false);
    }
  };

  const handleZetaPrediction = async () => {
    setZetaLoading(true);
    try {
      const response = await apiRequest('POST', '/api/wallace/zeta-predict', {
        n_predictions: nPredictions
      });
      const result = await response.json();
      setZetaResult(result);
    } catch (error) {
      console.error('Zeta prediction failed:', error);
    } finally {
      setZetaLoading(false);
    }
  };

  const handleSATSolve = async () => {
    setSatLoading(true);
    try {
      const response = await apiRequest('POST', '/api/wallace/sat-solve', {
        clauses: JSON.parse(satClauses),
        max_iterations: maxIterations
      });
      const result = await response.json();
      setSatResult(result);
    } catch (error) {
      console.error('SAT solving failed:', error);
    } finally {
      setSatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Database className="h-6 w-6" />
            Python Bridge
          </h1>
          <p className="text-muted-foreground">
            Interface with Python computational engines and Wallace Transform algorithms
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={bridgeStatus ? "default" : "destructive"} className="flex items-center gap-1">
            {bridgeStatus ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
            {bridgeStatus ? "Connected" : "Disconnected"}
          </Badge>
        </div>
      </div>

      {/* Bridge Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Bridge Status
          </CardTitle>
          <CardDescription>
            Connection status and system information for the Python computational engine
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${bridgeStatus ? 'bg-chart-1' : 'bg-destructive'}`} />
              <span className="text-sm">WebSocket Connection</span>
            </div>
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-chart-2" />
              <span className="text-sm">Wallace Engine Active</span>
            </div>
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-chart-3" />
              <span className="text-sm">SAT Solver Ready</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Python Operations Tabs */}
      <Tabs defaultValue="wallace" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="wallace" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Wallace Transform
          </TabsTrigger>
          <TabsTrigger value="zeta" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Zeta Prediction
          </TabsTrigger>
          <TabsTrigger value="sat" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            SAT Solving
          </TabsTrigger>
        </TabsList>

        {/* Wallace Transform Tab */}
        <TabsContent value="wallace" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Wallace Transform</CardTitle>
              <CardDescription>
                Apply the revolutionary Wallace Transform for O(n²) → O(n^1.44) complexity reduction
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="transform-data">Input Data (comma-separated)</Label>
                  <Textarea
                    id="transform-data"
                    value={transformData}
                    onChange={(e) => setTransformData(e.target.value)}
                    placeholder="1, 2, 3, 4, 5"
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dimension">Dimension</Label>
                  <Input
                    id="dimension"
                    type="number"
                    value={dimension}
                    onChange={(e) => setDimension(Number(e.target.value))}
                    min="1"
                    max="1024"
                  />
                </div>
              </div>
              <Button
                onClick={handleWallaceTransform}
                disabled={transformLoading}
                className="w-full"
              >
                {transformLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Brain className="h-4 w-4 mr-2" />
                )}
                Apply Wallace Transform
              </Button>

              {transformResult && (
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle className="text-lg">Transform Result</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid gap-2 md:grid-cols-2">
                      <div>
                        <span className="text-sm font-medium">Transformed Value:</span>
                        <div className="font-mono text-lg">{transformResult.transformed_value.toFixed(6)}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Golden Ratio:</span>
                        <div className="font-mono text-lg">{transformResult.golden_ratio.toFixed(6)}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Runtime:</span>
                        <div className="font-mono">{transformResult.runtime.toFixed(4)}s</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Dimension:</span>
                        <div className="font-mono">{transformResult.dimension}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Zeta Prediction Tab */}
        <TabsContent value="zeta" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Riemann Zeta Zero Prediction</CardTitle>
              <CardDescription>
                Predict non-trivial zeros of the Riemann zeta function using Wallace Transform algorithms
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="n-predictions">Number of Predictions</Label>
                <Input
                  id="n-predictions"
                  type="number"
                  value={nPredictions}
                  onChange={(e) => setNPredictions(Number(e.target.value))}
                  min="1"
                  max="20"
                />
              </div>
              <Button
                onClick={handleZetaPrediction}
                disabled={zetaLoading}
                className="w-full"
              >
                {zetaLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Calculator className="h-4 w-4 mr-2" />
                )}
                Predict Zeta Zeros
              </Button>

              {zetaResult && (
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle className="text-lg">Prediction Results</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <span className="text-sm font-medium">Correlation:</span>
                        <div className="font-mono text-lg text-chart-1">
                          {(zetaResult.correlation * 100).toFixed(3)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Claimed: {(zetaResult.claimed_correlation * 100).toFixed(3)}%
                        </div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Runtime:</span>
                        <div className="font-mono">{zetaResult.runtime.toFixed(4)}s</div>
                      </div>
                    </div>

                    <div>
                      <span className="text-sm font-medium">Known Zeros:</span>
                      <div className="font-mono text-sm mt-1">
                        [{zetaResult.known_zeros.map(z => z.toFixed(6)).join(', ')}]
                      </div>
                    </div>

                    <div>
                      <span className="text-sm font-medium">Predictions:</span>
                      <div className="font-mono text-sm mt-1">
                        [{zetaResult.predictions.map(p => p.toFixed(6)).join(', ')}]
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* SAT Solving Tab */}
        <TabsContent value="sat" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SAT Problem Solving</CardTitle>
              <CardDescription>
                Solve Boolean satisfiability problems using Wallace Transform algorithms (O(n^1.44) complexity)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="sat-clauses">SAT Clauses (JSON array)</Label>
                  <Textarea
                    id="sat-clauses"
                    value={satClauses}
                    onChange={(e) => setSatClauses(e.target.value)}
                    placeholder='[[1, -2], [-1, 2], [1, 2]]'
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-iterations">Max Iterations</Label>
                  <Input
                    id="max-iterations"
                    type="number"
                    value={maxIterations}
                    onChange={(e) => setMaxIterations(Number(e.target.value))}
                    min="1"
                    max="10000"
                  />
                </div>
              </div>
              <Button
                onClick={handleSATSolve}
                disabled={satLoading}
                className="w-full"
              >
                {satLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                Solve SAT Problem
              </Button>

              {satResult && (
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle className="text-lg">SAT Solving Result</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <span className="text-sm font-medium">Score:</span>
                        <div className="font-mono text-lg text-chart-1">{satResult.score.toFixed(2)}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Runtime:</span>
                        <div className="font-mono">{satResult.runtime.toFixed(4)}s</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Iterations:</span>
                        <div className="font-mono">{satResult.iterations}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium">Problem Size:</span>
                        <div className="font-mono">{satResult.problem_size}</div>
                      </div>
                    </div>

                    <div>
                      <span className="text-sm font-medium">Complexity:</span>
                      <div className="font-mono text-sm mt-1">
                        {satResult.complexity_claimed} (factor: {satResult.complexity_factor.toFixed(2)})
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
