import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Cpu,
  Activity,
  Power,
  Settings,
  Star,
  TrendingUp,
  Clock,
  Zap,
  Target,
  Sparkles
} from "lucide-react";
import { VGPUConfigDialog } from "@/components/VGPUConfigDialog";
import { apiRequest } from "@/lib/queryClient";
import type { VirtualGPUResponse } from "@shared/schema";

// User behavior tracking interface
interface UserVGPUBehavior {
  lastUsed: string;
  usageCount: number;
  favorite: boolean;
  typicalLoad: number;
  preferredConfig: {
    cores?: number;
    memory?: number;
    priority?: "high" | "medium" | "low";
  };
}

interface VirtualGPUCardProps {
  id: string;
  name: string;
  cores: number;
  utilization: number;
  status: "active" | "idle" | "error" | "disabled";
  memory: {
    used: number;
    total: number;
  };
  onToggle: (id: string) => void;
  onConfigure: (id: string) => void;
  vgpu?: VirtualGPUResponse | null;
  userId?: string;
}

export default function VirtualGPUCard({
  id,
  name,
  cores,
  utilization,
  status,
  memory,
  onToggle,
  onConfigure,
  vgpu,
  userId = "default-user",
}: VirtualGPUCardProps) {
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [interactionCount, setInteractionCount] = useState(0);

  // Load user behavior data for this VGPU
  const { data: userBehavior } = useQuery<UserVGPUBehavior>({
    queryKey: ["vgpu-behavior", userId, id],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", `/api/user-behavior/vgpu/${id}`);
        return await res.json();
      } catch {
        return {
          lastUsed: new Date().toISOString(),
          usageCount: 0,
          favorite: false,
          typicalLoad: 0,
          preferredConfig: {}
        };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Track user interactions for adaptive behavior
  useEffect(() => {
    const handleInteraction = () => {
      setInteractionCount(prev => prev + 1);
      // Update user behavior data
      apiRequest(`user-behavior/vgpu/${id}`, "POST", {
        action: "interact",
        timestamp: new Date().toISOString(),
      }).catch(() => {}); // Silent fail for better UX
    };

    // Track clicks on the card
    const cardElement = document.querySelector(`[data-testid="card-virtual-gpu-${id}"]`);
    if (cardElement) {
      cardElement.addEventListener("click", handleInteraction);
      return () => cardElement.removeEventListener("click", handleInteraction);
    }
  }, [id]);

  // Memoized personalized insights
  const personalizedInsights = useMemo(() => {
    const behavior = userBehavior || { usageCount: 0, typicalLoad: 0, favorite: false };
    const insights = [];

    // Usage pattern insights
    if (behavior.usageCount > 10) {
      insights.push({
        type: "frequent",
        message: "Frequently used by you",
        icon: Clock,
        color: "text-blue-500"
      });
    }

    // Performance insights
    if (utilization > behavior.typicalLoad + 20) {
      insights.push({
        type: "high-load",
        message: "Higher than your typical usage",
        icon: TrendingUp,
        color: "text-orange-500"
      });
    } else if (utilization < behavior.typicalLoad - 20 && utilization > 0) {
      insights.push({
        type: "low-load",
        message: "Lower than your typical usage",
        icon: Target,
        color: "text-green-500"
      });
    }

    // Efficiency recommendations
    if (status === "active" && utilization < 10) {
      insights.push({
        type: "efficiency",
        message: "Consider stopping to save resources",
        icon: Zap,
        color: "text-yellow-500"
      });
    }

    return insights;
  }, [userBehavior, utilization, status]);

  // Smart suggestions based on user behavior
  const smartSuggestions = useMemo(() => {
    const suggestions = [];
    const behavior = userBehavior || { preferredConfig: {} };

    if (behavior.preferredConfig && 'cores' in behavior.preferredConfig && behavior.preferredConfig.cores && behavior.preferredConfig.cores !== cores) {
      suggestions.push({
        action: "optimize",
        message: `You typically use ${behavior.preferredConfig.cores} cores`,
        icon: Sparkles
      });
    }

    if (status === "idle" && 'usageCount' in behavior && behavior.usageCount > 5) {
      suggestions.push({
        action: "start",
        message: "Quick start - you use this often",
        icon: Power
      });
    }

    return suggestions;
  }, [userBehavior, cores, status]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-chart-1";
      case "idle": return "bg-muted";
      case "error": return "bg-destructive";
      case "disabled": return "bg-muted-foreground";
      default: return "bg-muted";
    }
  };

  const memoryPercent = memory.total > 0 ? (memory.used / memory.total) * 100 : 0;

  const handleToggle = (vgpuId: string) => {
    onToggle(vgpuId);
    // Track the action for personalization
    apiRequest(`user-behavior/vgpu/${id}`, "POST", {
      action: status === "active" ? "stop" : "start",
      timestamp: new Date().toISOString(),
      config: { cores, memory: memory.total }
    }).catch(() => {});
  };

  const handleFavoriteToggle = () => {
    const newFavorite = !isFavorite;
    setIsFavorite(newFavorite);
    apiRequest(`user-behavior/vgpu/${id}`, "POST", {
      action: "favorite",
      favorite: newFavorite,
      timestamp: new Date().toISOString()
    }).catch(() => {});
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Card className={`hover-elevate transition-all duration-200 ${
          isFavorite ? 'ring-2 ring-yellow-400/50 border-yellow-400/50' : ''
        } ${personalizedInsights.length > 0 ? 'border-l-4 border-l-blue-500' : ''}`} data-testid={`card-virtual-gpu-${id}`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              {name}
              {isFavorite && <Star className="h-3 w-3 text-yellow-500 fill-current" />}
            </CardTitle>
            <div className="flex items-center gap-2">
              {personalizedInsights.slice(0, 1).map((insight, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger>
                    <insight.icon className={`h-3 w-3 ${insight.color}`} />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{insight.message}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
              <Badge
                variant="outline"
                className={`${getStatusColor(status)} border-0 text-white`}
                data-testid={`status-${id}`}
              >
                {status}
              </Badge>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleFavoriteToggle}
                    className="h-6 w-6 p-0"
                  >
                    <Star className={`h-3 w-3 ${isFavorite ? 'text-yellow-500 fill-current' : 'text-muted-foreground'}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isFavorite ? 'Remove from favorites' : 'Add to favorites'}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Personalized Insights */}
              {personalizedInsights.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">Your Insights</div>
                  <div className="flex flex-wrap gap-1">
                    {personalizedInsights.map((insight, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        <insight.icon className={`h-3 w-3 mr-1 ${insight.color}`} />
                        {insight.message}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Smart Suggestions */}
              {smartSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">Smart Suggestions</div>
                  <div className="space-y-1">
                    {smartSuggestions.map((suggestion, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        className="w-full justify-start text-xs h-7"
                        onClick={() => {
                          if (suggestion.action === "start") handleToggle(id);
                          if (suggestion.action === "optimize") setConfigDialogOpen(true);
                        }}
                      >
                        <suggestion.icon className="h-3 w-3 mr-1" />
                        {suggestion.message}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground">CPU Cores</div>
                  <div className="font-mono font-medium">{cores}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Utilization</div>
                  <div className="font-mono font-medium">{utilization}%</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">CPU Utilization</span>
                  <span className="font-mono">{utilization}%</span>
                </div>
                <Progress value={utilization} className="h-2" data-testid={`progress-utilization-${id}`} />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Memory</span>
                  <span className="font-mono">{memory.used}GB / {memory.total}GB</span>
                </div>
                <Progress value={memoryPercent} className="h-2" data-testid={`progress-memory-${id}`} />
              </div>

              <div className="flex justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggle(id)}
                  data-testid={`button-toggle-${id}`}
                >
                  <Power className="h-3 w-3 mr-1" />
                  {status === "active" ? "Stop" : "Start"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfigDialogOpen(true)}
                  data-testid={`button-configure-${id}`}
                >
                  <Settings className="h-3 w-3 mr-1" />
                  Configure
                </Button>
              </div>
            </div>
          </CardContent>
          <VGPUConfigDialog
            vgpu={vgpu || null}
            open={configDialogOpen}
            onOpenChange={setConfigDialogOpen}
          />
        </Card>
      </TooltipTrigger>
      <TooltipContent>
        <div className="space-y-1">
          <p className="font-medium">{name}</p>
          {userBehavior && (
            <p className="text-xs">
              Used {userBehavior.usageCount} times •
              {userBehavior.favorite ? ' Favorite' : ' Not favorited'}
            </p>
          )}
          {personalizedInsights.length > 0 && (
            <p className="text-xs text-blue-400">
              {personalizedInsights.length} insight{personalizedInsights.length > 1 ? 's' : ''} available
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}