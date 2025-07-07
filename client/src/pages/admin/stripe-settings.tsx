import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Save, Shield, Eye, EyeOff } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest, queryClient } from "@/lib/queryClient";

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
  stripeSecretKey: string;
  stripePublishableKey: string;
  stripeTestMode: boolean;
}

export default function StripeSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [showSecretKey, setShowSecretKey] = useState(false);
  
  // Fetch current system settings
  const { data: systemSettings, isLoading } = useQuery<SystemSettings>({
    queryKey: ["/api/system-settings"],
  });

  // Local state for form
  const [settings, setSettings] = useState<SystemSettings>({
    businessName: "Your Business Name",
    businessEmail: "business@example.com",
    businessPhone: "+1 (555) 123-4567",
    businessAddress: "123 Business St, City, State 12345",
    taxRate: 8.5,
    currency: "USD",
    timezone: "America/New_York",
    enableNotifications: true,
    enableInventoryAlerts: true,
    lowStockThreshold: 10,
    enableGuestCheckout: true,
    enableEmailReceipts: true,
    maxLoginAttempts: 5,
    sessionTimeout: 30,
    stripeSecretKey: "",
    stripePublishableKey: "",
    stripeTestMode: true,
  });

  // Update local state when backend data loads
  useEffect(() => {
    if (systemSettings) {
      setSettings(systemSettings);
    }
  }, [systemSettings]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (data: Partial<SystemSettings>) => {
      return apiRequest("/api/system-settings", "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system-settings"] });
      toast({
        title: "Settings saved",
        description: "Your Stripe payment settings have been updated successfully.",
      });
    },
    onError: (error) => {
      console.error("Save settings error:", error);
      toast({
        title: "Save failed",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate({
      stripeSecretKey: settings.stripeSecretKey,
      stripePublishableKey: settings.stripePublishableKey,
      stripeTestMode: settings.stripeTestMode,
    });
  };

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stripe Payment Configuration</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Configure Stripe API keys for payment processing. Test mode allows safe testing without processing real payments.
          </p>
        </div>
        <Button onClick={handleSaveSettings} disabled={saveSettingsMutation.isPending || isLoading}>
          <Save className="h-4 w-4 mr-2" />
          {saveSettingsMutation.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* Test Mode Toggle */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Test Mode</CardTitle>
              <CardDescription>Use test API keys for development and testing</CardDescription>
            </div>
            <Switch
              checked={settings.stripeTestMode}
              onCheckedChange={(checked) => updateSetting('stripeTestMode', checked)}
            />
          </div>
        </CardHeader>
      </Card>

      {/* API Keys */}
      <Card>
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
          <CardDescription>
            {settings.stripeTestMode ? 'Test' : 'Live'} API keys for Stripe payment processing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Publishable Key */}
          <div className="space-y-2">
            <Label htmlFor="publishableKey">
              Stripe Publishable Key ({settings.stripeTestMode ? 'Test' : 'Live'})
            </Label>
            <Input
              id="publishableKey"
              type="text"
              placeholder={settings.stripeTestMode ? "pk_test_..." : "pk_live_..."}
              value={settings.stripePublishableKey}
              onChange={(e) => updateSetting('stripePublishableKey', e.target.value)}
            />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Public key used in frontend payment forms. Safe to expose in client-side code.
            </p>
          </div>

          {/* Secret Key */}
          <div className="space-y-2">
            <Label htmlFor="secretKey">
              Stripe Secret Key ({settings.stripeTestMode ? 'Test' : 'Live'})
            </Label>
            <div className="relative">
              <Input
                id="secretKey"
                type={showSecretKey ? "text" : "password"}
                placeholder={settings.stripeTestMode ? "sk_test_..." : "sk_live_..."}
                value={settings.stripeSecretKey}
                onChange={(e) => updateSetting('stripeSecretKey', e.target.value)}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0"
                onClick={() => setShowSecretKey(!showSecretKey)}
              >
                {showSecretKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Secret key used for server-side payment processing. Keep this secure and never expose in frontend code.
            </p>
          </div>

          {/* Test Mode Alert */}
          {settings.stripeTestMode && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Test Mode Active:</strong> No real payments will be processed. Use test card numbers like 4242 4242 4242 4242 for testing.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Setup Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Setup Guide:</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Create a Stripe account at <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">stripe.com</code></li>
            <li>Get your API keys from the Stripe Dashboard → Developers → API keys</li>
            <li>Start with test keys (pk_test_... and sk_test_...) in test mode</li>
            <li>Switch to live keys when ready for production</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}