import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Settings, Cpu, HardDrive, Zap, Save, X } from "lucide-react";
import type { VirtualGPUResponse, SystemStatus } from "@shared/schema";

interface VGPUConfigDialogProps {
  vgpu: VirtualGPUResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VGPUConfigDialog({ vgpu, open, onOpenChange }: VGPUConfigDialogProps) {
  const [config, setConfig] = useState({
    name: vgpu?.name || "",
    cores: vgpu?.cores || 4,
    memory: vgpu?.memory || 8,
    priority: vgpu?.priority || "medium" as "high" | "medium" | "low",
    maxUtilization: 100,
    autoScale: false,
  });
  const [isSaving, setIsSaving] = useState(false);

  // Fetch system status for resource limits
  const { data: systemStatus } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
  });

  const availableCores = systemStatus?.hostCapacity?.availableCores || 0;
  const availableMemory = systemStatus?.hostCapacity?.availableMemory || 0;

  const handleSave = async () => {
    if (!vgpu) return;

    setIsSaving(true);
    try {
      await apiRequest('PUT', `/api/vgpus/${vgpu.id}/config`, config);
      queryClient.invalidateQueries({ queryKey: ["/api/vgpus"] });
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to update VGPU config:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configure Virtual GPU
          </DialogTitle>
          <DialogDescription>
            Adjust resource allocation and performance settings for {vgpu?.name || "this virtual GPU"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Configuration */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="vgpu-name">Virtual GPU Name</Label>
              <Input
                id="vgpu-name"
                value={config.name}
                onChange={(e) => updateConfig("name", e.target.value)}
                placeholder="Enter VGPU name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority Level</Label>
              <Select
                value={config.priority}
                onValueChange={(value: "high" | "medium" | "low") => updateConfig("priority", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${getPriorityColor("high")}`} />
                      High Priority
                    </div>
                  </SelectItem>
                  <SelectItem value="medium">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${getPriorityColor("medium")}`} />
                      Medium Priority
                    </div>
                  </SelectItem>
                  <SelectItem value="low">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${getPriorityColor("low")}`} />
                      Low Priority
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Resource Allocation */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <Cpu className="h-5 w-5" />
              CPU Resource Allocation
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>CPU Cores: {config.cores}</Label>
                <Badge variant="outline">
                  Available: {availableCores + (vgpu?.cores || 0)}
                </Badge>
              </div>
              <Slider
                value={[config.cores]}
                onValueChange={(value) => updateConfig("cores", value[0])}
                max={availableCores + (vgpu?.cores || 0)}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 core</span>
                <span>{availableCores + (vgpu?.cores || 0)} cores available</span>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <HardDrive className="h-5 w-5" />
              Memory Allocation
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Memory: {config.memory}GB</Label>
                <Badge variant="outline">
                  Available: {availableMemory + (vgpu?.memory || 0)}GB
                </Badge>
              </div>
              <Slider
                value={[config.memory]}
                onValueChange={(value) => updateConfig("memory", value[0])}
                max={availableMemory + (vgpu?.memory || 0)}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1GB</span>
                <span>{availableMemory + (vgpu?.memory || 0)}GB available</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Performance Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Performance Settings
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Maximum Utilization: {config.maxUtilization}%</Label>
              </div>
              <Slider
                value={[config.maxUtilization]}
                onValueChange={(value) => updateConfig("maxUtilization", value[0])}
                max={100}
                min={10}
                step={5}
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Auto-scaling</Label>
                <div className="text-sm text-muted-foreground">
                  Automatically adjust resources based on workload
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.autoScale}
                onChange={(e) => updateConfig("autoScale", e.target.checked)}
                className="rounded"
              />
            </div>
          </div>

          {/* Resource Summary */}
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Configuration Summary</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">CPU Cores:</span>
                <span className="ml-2 font-mono">{config.cores}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Memory:</span>
                <span className="ml-2 font-mono">{config.memory}GB</span>
              </div>
              <div>
                <span className="text-muted-foreground">Priority:</span>
                <Badge className={`ml-2 ${getPriorityColor(config.priority)} text-white`}>
                  {config.priority}
                </Badge>
              </div>
              <div>
                <span className="text-muted-foreground">Max Utilization:</span>
                <span className="ml-2 font-mono">{config.maxUtilization}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Configuration
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
