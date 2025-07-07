import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Save, Shield, Store, Users, Globe, Bell, Database, CreditCard } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SystemSettings {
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

export default function AdminSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  
  const [activeTab, setActiveTab] = useState("business");

  // Set payment tab when accessed via /admin/settings/payments
  useEffect(() => {
    if (location.includes('/admin/settings/payments')) {
      setActiveTab("payment");
    }
  }, [location]);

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
        description: "Your system settings have been updated successfully.",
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
    saveSettingsMutation.mutate(settings);
  };

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">System Settings</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Configure your POS system settings and preferences
          </p>
        </div>
        <Button onClick={handleSaveSettings} disabled={saveSettingsMutation.isPending || isLoading}>
          <Save className="h-4 w-4 mr-2" />
          {saveSettingsMutation.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          Changes to these settings will affect all users and store operations. Please review carefully before saving.
        </AlertDescription>
      </Alert>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="business" className="flex items-center gap-2">
            <Store className="h-4 w-4" />
            Business
          </TabsTrigger>
          <TabsTrigger value="sales" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Sales
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Payments
          </TabsTrigger>
          <TabsTrigger value="inventory" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Inventory
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Business Information</CardTitle>
              <CardDescription>
                Configure your business details that appear on receipts and invoices
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input
                    id="businessName"
                    value={settings.businessName}
                    onChange={(e) => updateSetting("businessName", e.target.value)}
                    placeholder="Your Business Name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessEmail">Business Email</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    value={settings.businessEmail}
                    onChange={(e) => updateSetting("businessEmail", e.target.value)}
                    placeholder="business@example.com"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessPhone">Business Phone</Label>
                  <Input
                    id="businessPhone"
                    value={settings.businessPhone}
                    onChange={(e) => updateSetting("businessPhone", e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={settings.timezone} onValueChange={(value) => updateSetting("timezone", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessAddress">Business Address</Label>
                <Textarea
                  id="businessAddress"
                  value={settings.businessAddress}
                  onChange={(e) => updateSetting("businessAddress", e.target.value)}
                  placeholder="123 Business St, City, State 12345"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sales Configuration</CardTitle>
              <CardDescription>
                Configure tax rates, currency, and checkout options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="taxRate">Default Tax Rate (%)</Label>
                  <Input
                    id="taxRate"
                    type="number"
                    step="0.1"
                    value={settings.taxRate}
                    onChange={(e) => updateSetting("taxRate", parseFloat(e.target.value) || 0)}
                    placeholder="8.5"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={settings.currency} onValueChange={(value) => updateSetting("currency", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">US Dollar (USD)</SelectItem>
                      <SelectItem value="EUR">Euro (EUR)</SelectItem>
                      <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                      <SelectItem value="CAD">Canadian Dollar (CAD)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Guest Checkout</Label>
                  <p className="text-sm text-gray-500">Allow customers to checkout without creating an account</p>
                </div>
                <Switch
                  checked={settings.enableGuestCheckout}
                  onCheckedChange={(checked) => updateSetting("enableGuestCheckout", checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Email Receipts</Label>
                  <p className="text-sm text-gray-500">Automatically send receipts to customer email addresses</p>
                </div>
                <Switch
                  checked={settings.enableEmailReceipts}
                  onCheckedChange={(checked) => updateSetting("enableEmailReceipts", checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Stripe Payment Configuration</CardTitle>
              <CardDescription>
                Configure Stripe API keys for payment processing. Test mode allows safe testing without processing real payments.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Test Mode</Label>
                  <p className="text-sm text-gray-500">Use test API keys for development and testing</p>
                </div>
                <Switch
                  checked={settings.stripeTestMode}
                  onCheckedChange={(checked) => updateSetting("stripeTestMode", checked)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="stripePublishableKey">
                  Stripe Publishable Key {settings.stripeTestMode ? "(Test)" : "(Live)"}
                </Label>
                <Input
                  id="stripePublishableKey"
                  type="password"
                  value={settings.stripePublishableKey}
                  onChange={(e) => updateSetting("stripePublishableKey", e.target.value)}
                  placeholder={settings.stripeTestMode ? "pk_test_..." : "pk_live_..."}
                />
                <p className="text-sm text-gray-500">
                  Public key used in frontend payment forms. Safe to expose in client-side code.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stripeSecretKey">
                  Stripe Secret Key {settings.stripeTestMode ? "(Test)" : "(Live)"}
                </Label>
                <Input
                  id="stripeSecretKey"
                  type="password"
                  value={settings.stripeSecretKey}
                  onChange={(e) => updateSetting("stripeSecretKey", e.target.value)}
                  placeholder={settings.stripeTestMode ? "sk_test_..." : "sk_live_..."}
                />
                <p className="text-sm text-gray-500">
                  Secret key used for server-side payment processing. Keep this secure and never expose in frontend code.
                </p>
              </div>

              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  {settings.stripeTestMode ? (
                    <>
                      <strong>Test Mode Active:</strong> No real payments will be processed. Use test card numbers like 4242 4242 4242 4242 for testing.
                    </>
                  ) : (
                    <>
                      <strong>Live Mode Active:</strong> Real payments will be processed. Ensure you're using live API keys from your Stripe dashboard.
                    </>
                  )}
                </AlertDescription>
              </Alert>

              <div className="pt-4 border-t">
                <h4 className="text-sm font-medium mb-2">Quick Setup Guide:</h4>
                <ol className="text-sm text-gray-600 space-y-1">
                  <li>1. Create a Stripe account at <code className="bg-gray-100 px-1 rounded">stripe.com</code></li>
                  <li>2. Get your API keys from the Stripe Dashboard → Developers → API keys</li>
                  <li>3. Start with test keys (pk_test_... and sk_test_...) in test mode</li>
                  <li>4. Switch to live keys when ready for production</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Inventory Management</CardTitle>
              <CardDescription>
                Configure inventory tracking and alert settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Inventory Alerts</Label>
                  <p className="text-sm text-gray-500">Get notified when products are running low</p>
                </div>
                <Switch
                  checked={settings.enableInventoryAlerts}
                  onCheckedChange={(checked) => updateSetting("enableInventoryAlerts", checked)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                <Input
                  id="lowStockThreshold"
                  type="number"
                  value={settings.lowStockThreshold}
                  onChange={(e) => updateSetting("lowStockThreshold", parseInt(e.target.value) || 0)}
                  placeholder="10"
                />
                <p className="text-sm text-gray-500">
                  Alert when product quantity falls below this number
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>
                Configure system notifications and alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable System Notifications</Label>
                  <p className="text-sm text-gray-500">Receive notifications for system events</p>
                </div>
                <Switch
                  checked={settings.enableNotifications}
                  onCheckedChange={(checked) => updateSetting("enableNotifications", checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Configure authentication and session security
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
                  <Input
                    id="maxLoginAttempts"
                    type="number"
                    value={settings.maxLoginAttempts}
                    onChange={(e) => updateSetting("maxLoginAttempts", parseInt(e.target.value) || 1)}
                    placeholder="5"
                  />
                  <p className="text-sm text-gray-500">
                    Lock account after this many failed login attempts
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                  <Input
                    id="sessionTimeout"
                    type="number"
                    value={settings.sessionTimeout}
                    onChange={(e) => updateSetting("sessionTimeout", parseInt(e.target.value) || 1)}
                    placeholder="30"
                  />
                  <p className="text-sm text-gray-500">
                    Automatically log out inactive users
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}