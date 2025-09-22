import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import LogViewer from "@/components/LogViewer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, AlertTriangle, Info, X, Loader2, Activity } from "lucide-react";

interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "debug";
  source: string;
  message: string;
}

export default function SystemLogs() {
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  // Fetch System Logs from API
  const {
    data: logs = [],
    isLoading: logsLoading,
    error: logsError
  } = useQuery<LogEntry[]>({
    queryKey: ["/api/logs"],
    refetchInterval: 5000, // Refresh every 5 seconds for logs
  });

  // Calculate log statistics
  const errorLogs = logs.filter(log => log.level === "error").length;
  const warnLogs = logs.filter(log => log.level === "warn").length;
  const infoLogs = logs.filter(log => log.level === "info").length;
  const debugLogs = logs.filter(log => log.level === "debug").length;

  // Get unique sources
  const sources = Array.from(new Set(logs.map(log => log.source)));

  if (logsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin mr-2" />
        <span>Loading System Logs...</span>
      </div>
    );
  }

  if (logsError) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 text-red-500 mr-2" />
        <span className="text-red-500">Error loading System Logs</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" />
            System Logs
          </h1>
          <p className="text-muted-foreground">
            Monitor system activity and troubleshoot issues
          </p>
        </div>
      </div>

      {/* Log Statistics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{logs.length}</div>
            <p className="text-xs text-muted-foreground">All log entries</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <X className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{errorLogs}</div>
            <p className="text-xs text-muted-foreground">Critical issues</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{warnLogs}</div>
            <p className="text-xs text-muted-foreground">Potential issues</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Info</CardTitle>
            <Info className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">{infoLogs}</div>
            <p className="text-xs text-muted-foreground">System activity</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex gap-4 items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Level:</span>
          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="warn">Warning</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="debug">Debug</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Source:</span>
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {sources.map(source => (
                <SelectItem key={source} value={source}>{source}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          onClick={() => {
            // Export functionality would go here
            console.log('Exporting logs...');
          }}
          className="ml-auto"
        >
          Export Logs
        </Button>

        <Badge variant="outline">
          {logs.length} total logs
        </Badge>
      </div>

      {/* Log Viewer */}
      <Card>
        <CardHeader>
          <CardTitle>Log Entries</CardTitle>
          <p className="text-sm text-muted-foreground">
            Real-time system activity and diagnostic information
          </p>
        </CardHeader>
        <CardContent>
          <LogViewer
            logs={logs}
            onExport={() => console.log('Export logs')}
          />
        </CardContent>
      </Card>
    </div>
  );
}
