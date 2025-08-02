import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Settings, 
  Plug,
  CheckCircle,
  XCircle,
  RefreshCw,
  ExternalLink,
  Info,
  ArrowLeftRight,
  Plus
} from "lucide-react";
import { Link, useLocation } from "wouter";

interface Eat365Config {
  id?: number;
  enabled: boolean;
  apiUrl: string;
  apiKey: string;
  storeId: string;
  restaurantCode: string;
  webhookSecret: string;
  syncProducts: boolean;
  syncOrders: boolean;
  autoUpdateInventory: boolean;
  lastSync?: string;
  status: 'connected' | 'disconnected' | 'error';
}

export default function POSIndex() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isTestingConnection, setIsTestingConnection] = useState(false);

  // Fetch current Eat 365 configuration
  const { data: config, isLoading } = useQuery<Eat365Config>({
    queryKey: ['/api/pos/eat365/config'],
    queryFn: () => apiRequest('/api/pos/eat365/config', 'GET'),
  });

  // Update configuration mutation
  const updateConfigMutation = useMutation({
    mutationFn: async (configData: Partial<Eat365Config>) => {
      return apiRequest('/api/pos/eat365/config', 'PUT', configData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Eat 365 configuration updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/pos/eat365/config'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update configuration",
        variant: "destructive",
      });
    },
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/pos/eat365/test-connection', 'POST');
    },
    onSuccess: (data) => {
      toast({
        title: "Connection Test",
        description: data.success ? "Connection successful!" : "Connection failed",
        variant: data.success ? "default" : "destructive",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/pos/eat365/config'] });
    },
    onError: (error: any) => {
      toast({
        title: "Connection Test Failed",
        description: error.message || "Unable to connect to Eat 365",
        variant: "destructive",
      });
    },
  });

  const handleSaveConfig = (formData: FormData) => {
    const configData = {
      enabled: formData.get('enabled') === 'on',
      apiUrl: formData.get('apiUrl') as string,
      apiKey: formData.get('apiKey') as string,
      storeId: formData.get('storeId') as string,
      restaurantCode: formData.get('restaurantCode') as string,
      webhookSecret: formData.get('webhookSecret') as string,
      syncProducts: formData.get('syncProducts') === 'on',
      syncOrders: formData.get('syncOrders') === 'on',
      autoUpdateInventory: formData.get('autoUpdateInventory') === 'on',
    };
    updateConfigMutation.mutate(configData);
  };

  const handleTestConnection = () => {
    setIsTestingConnection(true);
    testConnectionMutation.mutate();
    setTimeout(() => setIsTestingConnection(false), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Connected</Badge>;
      case 'error':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Error</Badge>;
      default:
        return <Badge variant="secondary"><XCircle className="w-3 h-3 mr-1" />Disconnected</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Loading POS configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Point of Sale</h1>
          <p className="text-muted-foreground">Configure Eat 365 integration and POS settings</p>
        </div>
        <div className="flex items-center gap-2">
          {config?.status && getStatusBadge(config.status)}
        </div>
      </div>

      {/* Integration Status Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            Eat 365 Integration Status
          </CardTitle>
          <CardDescription>
            Current connection status and last synchronization details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium">Connection Status</Label>
              <div className="mt-1">
                {config?.status && getStatusBadge(config.status)}
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Integration Enabled</Label>
              <div className="mt-1">
                <Badge variant={config?.enabled ? "default" : "secondary"}>
                  {config?.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Last Sync</Label>
              <div className="mt-1 text-sm text-muted-foreground">
                {config?.lastSync ? new Date(config.lastSync).toLocaleString() : "Never"}
              </div>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div className="flex items-center gap-2">
            <Button 
              onClick={handleTestConnection}
              disabled={isTestingConnection || testConnectionMutation.isPending}
              variant="outline"
              size="sm"
            >
              {isTestingConnection ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plug className="h-4 w-4 mr-2" />
              )}
              Test Connection
            </Button>
            <Link href="/admin/pos/mapping">
              <Button variant="outline" size="sm">
                <ArrowLeftRight className="h-4 w-4 mr-2" />
                Map Products
              </Button>
            </Link>
            <Link href="/admin/pos/create-product">
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Create Product
              </Button>
            </Link>
            <Button variant="outline" size="sm" asChild>
              <a href="https://docs.eats365pos.net/api" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                Eat 365 Documentation
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Eat 365 Configuration
          </CardTitle>
          <CardDescription>
            Configure your Eat 365 API credentials and integration settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              handleSaveConfig(formData);
            }}
            className="space-y-6"
          >
            {/* Enable Integration */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="enabled">Enable Eat 365 Integration</Label>
                <div className="text-sm text-muted-foreground">
                  Turn on to sync with Eat 365 platform
                </div>
              </div>
              <Switch 
                id="enabled" 
                name="enabled"
                defaultChecked={config?.enabled || false}
              />
            </div>

            <Separator />

            {/* API Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="apiUrl">API URL</Label>
                <Input
                  id="apiUrl"
                  name="apiUrl"
                  type="url"
                  placeholder="https://dev.eats365pos.net/v2"
                  defaultValue={config?.apiUrl || ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="storeId">Store ID</Label>
                <Input
                  id="storeId"
                  name="storeId"
                  placeholder="Your Eat 365 store ID"
                  defaultValue={config?.storeId || ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="restaurantCode">Restaurant Code</Label>
                <Input
                  id="restaurantCode"
                  name="restaurantCode"
                  placeholder="e.g. HK078641"
                  defaultValue={config?.restaurantCode || ""}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiKey">Secret Key</Label>
              <Input
                id="apiKey"
                name="apiKey"
                type="password"
                placeholder="Your Eat 365 secret key"
                defaultValue={config?.apiKey || ""}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="webhookSecret">Webhook Secret</Label>
              <Input
                id="webhookSecret"
                name="webhookSecret"
                type="password"
                placeholder="Webhook secret for secure callbacks"
                defaultValue={config?.webhookSecret || ""}
              />
            </div>

            <Separator />

            {/* Sync Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Synchronization Settings</h3>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="syncProducts">Sync Products</Label>
                  <div className="text-sm text-muted-foreground">
                    Automatically sync product catalog with Eat 365
                  </div>
                </div>
                <Switch 
                  id="syncProducts" 
                  name="syncProducts"
                  defaultChecked={config?.syncProducts || false}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="syncOrders">Sync Orders</Label>
                  <div className="text-sm text-muted-foreground">
                    Push orders to Eat 365 for fulfillment
                  </div>
                </div>
                <Switch 
                  id="syncOrders" 
                  name="syncOrders"
                  defaultChecked={config?.syncOrders || false}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="autoUpdateInventory">Auto Update Inventory</Label>
                  <div className="text-sm text-muted-foreground">
                    Automatically update inventory from Eat 365 stock levels
                  </div>
                </div>
                <Switch 
                  id="autoUpdateInventory" 
                  name="autoUpdateInventory"
                  defaultChecked={config?.autoUpdateInventory || false}
                />
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-blue-950 dark:border-blue-800">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-600 mt-0.5 dark:text-blue-400" />
                <div className="text-sm">
                  <p className="font-medium text-blue-800 dark:text-blue-200">Integration Requirements</p>
                  <p className="text-blue-700 dark:text-blue-300 mt-1">
                    To integrate with Eat 365, you'll need to obtain API credentials from your Eat 365 dashboard. 
                    Contact Eat 365 support if you need help setting up API access for your store.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-4 pt-4">
              <Button 
                type="submit" 
                disabled={updateConfigMutation.isPending}
              >
                {updateConfigMutation.isPending ? "Saving..." : "Save Configuration"}
              </Button>
              <Button type="button" variant="outline">
                Reset to Defaults
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}