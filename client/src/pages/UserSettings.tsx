import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, Settings, Bell, Shield, Palette, Database, Zap, Save, RefreshCw } from "lucide-react";

interface UserSettings {
  theme: "light" | "dark" | "system";
  notifications: {
    email: boolean;
    browser: boolean;
    jobCompletion: boolean;
    systemAlerts: boolean;
    performanceWarnings: boolean;
  };
  performance: {
    autoRefresh: boolean;
    refreshInterval: number;
    showAdvancedMetrics: boolean;
    enableRealTimeUpdates: boolean;
  };
  display: {
    itemsPerPage: number;
    dateFormat: string;
    timeFormat: "12h" | "24h";
    language: string;
  };
  security: {
    sessionTimeout: number;
    twoFactorAuth: boolean;
    loginNotifications: boolean;
  };
}

const defaultSettings: UserSettings = {
  theme: "dark",
  notifications: {
    email: true,
    browser: true,
    jobCompletion: true,
    systemAlerts: true,
    performanceWarnings: true,
  },
  performance: {
    autoRefresh: true,
    refreshInterval: 5,
    showAdvancedMetrics: false,
    enableRealTimeUpdates: true,
  },
  display: {
    itemsPerPage: 25,
    dateFormat: "MM/DD/YYYY",
    timeFormat: "24h",
    language: "en",
  },
  security: {
    sessionTimeout: 30,
    twoFactorAuth: false,
    loginNotifications: true,
  },
};

export default function UserSettings() {
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch current user settings
  const { data: currentSettings, isLoading } = useQuery<UserSettings>({
    queryKey: ["/api/user/settings"],
  });

  // Update settings when data loads
  React.useEffect(() => {
    if (currentSettings) {
      setSettings(currentSettings);
    }
  }, [currentSettings]);

  const updateSetting = (path: string, value: any) => {
    const newSettings = { ...settings } as any;
    const keys = path.split('.');
    let current: any = newSettings;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;

    setSettings(newSettings);
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiRequest('PUT', '/api/user/settings', settings);
      queryClient.invalidateQueries({ queryKey: ["/api/user/settings"] });
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    setHasChanges(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin mr-2" />
        <span>Loading Settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            User Settings
          </h1>
          <p className="text-muted-foreground">
            Configure your personal preferences and system behavior
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges || isSaving}>
            {isSaving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {isSaving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>

      {hasChanges && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-yellow-600">
              Unsaved Changes
            </Badge>
            <span className="text-sm text-yellow-600">
              You have unsaved changes. Click Save to apply them.
            </span>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Theme & Display Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
            <CardDescription>
              Customize the look and feel of the interface
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme</Label>
              <Select
                value={settings.theme}
                onValueChange={(value: "light" | "dark" | "system") => updateSetting("theme", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="items-per-page">Items Per Page</Label>
              <Select
                value={settings.display.itemsPerPage.toString()}
                onValueChange={(value) => updateSetting("display.itemsPerPage", parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time-format">Time Format</Label>
              <Select
                value={settings.display.timeFormat}
                onValueChange={(value: "12h" | "24h") => updateSetting("display.timeFormat", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="12h">12 Hour</SelectItem>
                  <SelectItem value="24h">24 Hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
            <CardDescription>
              Configure when and how you receive notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Email Notifications</Label>
                <div className="text-sm text-muted-foreground">
                  Receive notifications via email
                </div>
              </div>
              <Switch
                checked={settings.notifications.email}
                onCheckedChange={(checked) => updateSetting("notifications.email", checked)}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Browser Notifications</Label>
                <div className="text-sm text-muted-foreground">
                  Show browser notifications
                </div>
              </div>
              <Switch
                checked={settings.notifications.browser}
                onCheckedChange={(checked) => updateSetting("notifications.browser", checked)}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Job Completion</Label>
                <div className="text-sm text-muted-foreground">
                  Notify when jobs complete
                </div>
              </div>
              <Switch
                checked={settings.notifications.jobCompletion}
                onCheckedChange={(checked) => updateSetting("notifications.jobCompletion", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>System Alerts</Label>
                <div className="text-sm text-muted-foreground">
                  Critical system notifications
                </div>
              </div>
              <Switch
                checked={settings.notifications.systemAlerts}
                onCheckedChange={(checked) => updateSetting("notifications.systemAlerts", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Performance Warnings</Label>
                <div className="text-sm text-muted-foreground">
                  Resource utilization alerts
                </div>
              </div>
              <Switch
                checked={settings.notifications.performanceWarnings}
                onCheckedChange={(checked) => updateSetting("notifications.performanceWarnings", checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Performance Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Performance
            </CardTitle>
            <CardDescription>
              Configure performance monitoring and data refresh settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Auto Refresh</Label>
                <div className="text-sm text-muted-foreground">
                  Automatically refresh data
                </div>
              </div>
              <Switch
                checked={settings.performance.autoRefresh}
                onCheckedChange={(checked) => updateSetting("performance.autoRefresh", checked)}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="refresh-interval">Refresh Interval (seconds)</Label>
              <Input
                id="refresh-interval"
                type="number"
                min="1"
                max="60"
                value={settings.performance.refreshInterval}
                onChange={(e) => updateSetting("performance.refreshInterval", parseInt(e.target.value))}
                disabled={!settings.performance.autoRefresh}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Advanced Metrics</Label>
                <div className="text-sm text-muted-foreground">
                  Show detailed performance metrics
                </div>
              </div>
              <Switch
                checked={settings.performance.showAdvancedMetrics}
                onCheckedChange={(checked) => updateSetting("performance.showAdvancedMetrics", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Real-time Updates</Label>
                <div className="text-sm text-muted-foreground">
                  Live data streaming
                </div>
              </div>
              <Switch
                checked={settings.performance.enableRealTimeUpdates}
                onCheckedChange={(checked) => updateSetting("performance.enableRealTimeUpdates", checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Security
            </CardTitle>
            <CardDescription>
              Configure security and session settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
              <Input
                id="session-timeout"
                type="number"
                min="5"
                max="480"
                value={settings.security.sessionTimeout}
                onChange={(e) => updateSetting("security.sessionTimeout", parseInt(e.target.value))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Two-Factor Authentication</Label>
                <div className="text-sm text-muted-foreground">
                  Additional security for login
                </div>
              </div>
              <Switch
                checked={settings.security.twoFactorAuth}
                onCheckedChange={(checked) => updateSetting("security.twoFactorAuth", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Login Notifications</Label>
                <div className="text-sm text-muted-foreground">
                  Notify on new login sessions
                </div>
              </div>
              <Switch
                checked={settings.security.loginNotifications}
                onCheckedChange={(checked) => updateSetting("security.loginNotifications", checked)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            System Information
          </CardTitle>
          <CardDescription>
            Current system configuration and version information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label className="text-sm font-medium">CUDNT Version</Label>
              <div className="text-lg font-mono">1.0.0</div>
            </div>
            <div>
              <Label className="text-sm font-medium">Python Engine</Label>
              <div className="text-lg font-mono">PAC v2.1</div>
            </div>
            <div>
              <Label className="text-sm font-medium">Database</Label>
              <div className="text-lg font-mono">PostgreSQL</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
