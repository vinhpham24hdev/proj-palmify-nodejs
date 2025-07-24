import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Database, 
  Shield, 
  Mail, 
  Package, 
  Users, 
  AlertCircle,
  CheckCircle,
  XCircle,
  RefreshCw
} from "lucide-react";

interface SystemSettings {
  id?: number;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  taxRate: number;
  currency: string;
  timezone: string;
  enableNotifications: boolean;
  enableInventoryAlerts: boolean;
  lowStockThreshold: number;
  enableGuestCheckout: boolean;
  enableEmailReceipts: boolean;
  maxLoginAttempts: number;
  sessionTimeout: number;
}

interface InitializationStatus {
  needed: boolean;
  components: Array<{
    name: string;
    status: 'missing' | 'present' | 'error';
  }>;
}

export default function SystemConfiguration() {
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch system settings
  const { data: settings, isLoading: settingsLoading } = useQuery<SystemSettings>({
    queryKey: ['/api/system-settings'],
    enabled: true
  });

  // Fetch initialization status
  const { data: initStatus, isLoading: statusLoading } = useQuery<InitializationStatus>({
    queryKey: ['/api/initialization/status'],
    enabled: true
  });

  // Update system settings mutation
  const updateSettings = useMutation({
    mutationFn: async (data: Partial<SystemSettings>) => {
      const response = await fetch('/api/system-settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update settings');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/system-settings'] });
      toast({
        title: "Settings updated",
        description: "System settings have been successfully updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive"
      });
    }
  });

  // Force re-initialization mutation
  const reinitialize = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/initialization/reinitialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) throw new Error('Failed to reinitialize system');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/initialization/status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/system-settings'] });
      toast({
        title: "Reinitialization complete",
        description: "System has been reinitialized with default values.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reinitialize system",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!settings) return;

    setIsSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      const data: Partial<SystemSettings> = {
        businessName: formData.get('businessName') as string,
        businessEmail: formData.get('businessEmail') as string,
        businessPhone: formData.get('businessPhone') as string,
        businessAddress: formData.get('businessAddress') as string,
        taxRate: parseFloat(formData.get('taxRate') as string),
        currency: formData.get('currency') as string,
        timezone: formData.get('timezone') as string,
        enableNotifications: formData.get('enableNotifications') === 'on',
        enableInventoryAlerts: formData.get('enableInventoryAlerts') === 'on',
        lowStockThreshold: parseInt(formData.get('lowStockThreshold') as string),
        enableGuestCheckout: formData.get('enableGuestCheckout') === 'on',
        enableEmailReceipts: formData.get('enableEmailReceipts') === 'on',
        maxLoginAttempts: parseInt(formData.get('maxLoginAttempts') as string),
        sessionTimeout: parseInt(formData.get('sessionTimeout') as string)
      };

      await updateSettings.mutateAsync(data);
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'missing':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50">Configured</Badge>;
      case 'missing':
        return <Badge variant="outline" className="text-red-700 border-red-200 bg-red-50">Missing</Badge>;
      case 'error':
        return <Badge variant="outline" className="text-yellow-700 border-yellow-200 bg-yellow-50">Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  if (settingsLoading || statusLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-8 p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Settings className="h-7 w-7" />
          System Configuration
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage your system settings, business configuration, and initialization status
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Settings Form */}
        <div className="lg:col-span-2 space-y-6">
          {settings && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Business Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Business Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="businessName">Business Name</Label>
                      <Input
                        id="businessName"
                        name="businessName"
                        defaultValue={settings.businessName}
                        placeholder="Your Business Name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="businessEmail">Business Email</Label>
                      <Input
                        id="businessEmail"
                        name="businessEmail"
                        type="email"
                        defaultValue={settings.businessEmail}
                        placeholder="business@example.com"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="businessPhone">Business Phone</Label>
                      <Input
                        id="businessPhone"
                        name="businessPhone"
                        defaultValue={settings.businessPhone}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
                      <Input
                        id="currency"
                        name="currency"
                        defaultValue={settings.currency}
                        placeholder="USD"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="businessAddress">Business Address</Label>
                    <Textarea
                      id="businessAddress"
                      name="businessAddress"
                      defaultValue={settings.businessAddress}
                      placeholder="123 Business Street, City, State 12345"
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* System Preferences */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    System Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="taxRate">Tax Rate (%)</Label>
                      <Input
                        id="taxRate"
                        name="taxRate"
                        type="number"
                        step="0.01"
                        defaultValue={settings.taxRate}
                        placeholder="8.5"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                      <Input
                        id="lowStockThreshold"
                        name="lowStockThreshold"
                        type="number"
                        defaultValue={settings.lowStockThreshold}
                        placeholder="10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Input
                        id="timezone"
                        name="timezone"
                        defaultValue={settings.timezone}
                        placeholder="America/New_York"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Security Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Security Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
                      <Input
                        id="maxLoginAttempts"
                        name="maxLoginAttempts"
                        type="number"
                        defaultValue={settings.maxLoginAttempts}
                        placeholder="5"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                      <Input
                        id="sessionTimeout"
                        name="sessionTimeout"
                        type="number"
                        defaultValue={settings.sessionTimeout}
                        placeholder="30"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Feature Toggles */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Feature Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="enableNotifications">Enable Notifications</Label>
                        <p className="text-sm text-gray-600">Send system notifications to administrators</p>
                      </div>
                      <Switch
                        id="enableNotifications"
                        name="enableNotifications"
                        defaultChecked={settings.enableNotifications}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="enableInventoryAlerts">Enable Inventory Alerts</Label>
                        <p className="text-sm text-gray-600">Alert when products reach low stock threshold</p>
                      </div>
                      <Switch
                        id="enableInventoryAlerts"
                        name="enableInventoryAlerts"
                        defaultChecked={settings.enableInventoryAlerts}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="enableGuestCheckout">Enable Guest Checkout</Label>
                        <p className="text-sm text-gray-600">Allow customers to checkout without registration</p>
                      </div>
                      <Switch
                        id="enableGuestCheckout"
                        name="enableGuestCheckout"
                        defaultChecked={settings.enableGuestCheckout}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="enableEmailReceipts">Enable Email Receipts</Label>
                        <p className="text-sm text-gray-600">Send email receipts for completed orders</p>
                      </div>
                      <Switch
                        id="enableEmailReceipts"
                        name="enableEmailReceipts"
                        defaultChecked={settings.enableEmailReceipts}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Submit Button */}
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  disabled={isSaving || updateSettings.isPending}
                  className="min-w-[120px]"
                >
                  {isSaving || updateSettings.isPending ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Sidebar - Initialization Status */}
        <div className="space-y-6">
          {/* Initialization Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                System Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {initStatus && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Overall Status</span>
                    {initStatus.needed ? (
                      <Badge variant="outline" className="text-yellow-700 border-yellow-200 bg-yellow-50">
                        Needs Setup
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50">
                        Configured
                      </Badge>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    {initStatus.components.map((component) => (
                      <div key={component.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(component.status)}
                          <span className="text-sm">{component.name}</span>
                        </div>
                        {getStatusBadge(component.status)}
                      </div>
                    ))}
                  </div>

                  {initStatus.needed && (
                    <div className="pt-4 border-t">
                      <Button
                        onClick={() => reinitialize.mutate()}
                        disabled={reinitialize.isPending}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        {reinitialize.isPending ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Reinitializing...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Reinitialize System
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-gray-500 mt-2">
                        This will create missing default data for your system.
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Package className="h-4 w-4 mr-2" />
                View Categories
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Users className="h-4 w-4 mr-2" />
                Manage Payment Methods
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Shield className="h-4 w-4 mr-2" />
                Security Settings
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}