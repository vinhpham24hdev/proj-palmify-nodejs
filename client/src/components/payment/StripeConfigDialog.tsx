import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Eye, EyeOff, Save, AlertCircle } from "lucide-react";

interface StripeSettings {
  publishableKey: string;
  secretKey: string;
  testMode: boolean;
  webhookSecret: string;
  // Production keys
  livePublishableKey: string;
  liveSecretKey: string;
  liveWebhookSecret: string;
}

interface StripeConfigDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function StripeConfigDialog({ isOpen, onOpenChange }: StripeConfigDialogProps) {
  const { toast } = useToast();
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);

  // Fetch current Stripe settings
  const { data: stripeSettingsData, isLoading } = useQuery<StripeSettings>({
    queryKey: ["/api/stripe-settings"],
    enabled: isOpen, // Only fetch when dialog is open
  });

  // Local state for form
  const [settings, setSettings] = useState<StripeSettings>({
    publishableKey: "",
    secretKey: "",
    testMode: true,
    webhookSecret: "",
    livePublishableKey: "",
    liveSecretKey: "",
    liveWebhookSecret: "",
  });

  // Update local state when backend data loads
  useEffect(() => {
    if (stripeSettingsData) {
      setSettings(stripeSettingsData);
    }
  }, [stripeSettingsData]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (data: Partial<StripeSettings>) => {
      return apiRequest("/api/stripe-settings", "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stripe-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Stripe Configuration Saved",
        description: "Your Stripe payment settings have been updated successfully.",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      console.error("Save settings error:", error);
      toast({
        title: "Save Failed",
        description: "Failed to save Stripe settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    const currentKeys = settings.testMode 
      ? { publishable: settings.publishableKey, secret: settings.secretKey }
      : { publishable: settings.livePublishableKey, secret: settings.liveSecretKey };

    if (!currentKeys.publishable.trim() || !currentKeys.secret.trim()) {
      toast({
        title: "Required Fields Missing",
        description: `Please provide both ${settings.testMode ? 'Test' : 'Live'} Publishable Key and Secret Key.`,
        variant: "destructive",
      });
      return;
    }

    saveSettingsMutation.mutate({
      secretKey: settings.secretKey.trim(),
      publishableKey: settings.publishableKey.trim(),
      testMode: settings.testMode,
      webhookSecret: settings.webhookSecret.trim(),
      livePublishableKey: settings.livePublishableKey.trim(),
      liveSecretKey: settings.liveSecretKey.trim(),
      liveWebhookSecret: settings.liveWebhookSecret.trim(),
    });
  };

  const updateSetting = (key: keyof StripeSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Stripe Configuration</DialogTitle>
          <DialogDescription>
            Configure your Stripe API keys for payment processing. Test mode allows safe testing without processing real payments.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Test Mode Toggle */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Test Mode</CardTitle>
                  <CardDescription className="text-sm">Use test API keys for development and testing</CardDescription>
                </div>
                <Switch
                  checked={settings.testMode}
                  onCheckedChange={(checked) => updateSetting('testMode', checked)}
                />
              </div>
            </CardHeader>
          </Card>

          {/* Test Mode API Keys */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Test Mode API Keys</CardTitle>
              <CardDescription className="text-sm">
                Test API keys for development and testing (safe to use)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Test Publishable Key */}
              <div className="space-y-2">
                <Label htmlFor="testPublishableKey" className="text-sm font-medium">
                  Test Publishable Key
                </Label>
                <Input
                  id="testPublishableKey"
                  type="text"
                  placeholder="pk_test_..."
                  value={settings.publishableKey}
                  onChange={(e) => updateSetting('publishableKey', e.target.value)}
                  className="font-mono text-sm"
                />
              </div>

              {/* Test Secret Key */}
              <div className="space-y-2">
                <Label htmlFor="testSecretKey" className="text-sm font-medium">
                  Test Secret Key
                </Label>
                <div className="relative">
                  <Input
                    id="testSecretKey"
                    type={showSecretKey ? "text" : "password"}
                    placeholder="sk_test_..."
                    value={settings.secretKey}
                    onChange={(e) => updateSetting('secretKey', e.target.value)}
                    className="font-mono text-sm pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowSecretKey(!showSecretKey)}
                  >
                    {showSecretKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              {/* Test Webhook Secret */}
              <div className="space-y-2">
                <Label htmlFor="testWebhookSecret" className="text-sm font-medium">
                  Test Webhook Secret
                </Label>
                <div className="relative">
                  <Input
                    id="testWebhookSecret"
                    type={showWebhookSecret ? "text" : "password"}
                    placeholder="whsec_..."
                    value={settings.webhookSecret}
                    onChange={(e) => updateSetting('webhookSecret', e.target.value)}
                    className="font-mono text-sm pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                  >
                    {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Production Mode API Keys */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Live Mode API Keys</CardTitle>
              <CardDescription className="text-sm">
                Production API keys for live transactions (handle with extreme care)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Live Publishable Key */}
              <div className="space-y-2">
                <Label htmlFor="livePublishableKey" className="text-sm font-medium">
                  Live Publishable Key
                </Label>
                <Input
                  id="livePublishableKey"
                  type="text"
                  placeholder="pk_live_..."
                  value={settings.livePublishableKey}
                  onChange={(e) => updateSetting('livePublishableKey', e.target.value)}
                  className="font-mono text-sm"
                />
              </div>

              {/* Live Secret Key */}
              <div className="space-y-2">
                <Label htmlFor="liveSecretKey" className="text-sm font-medium">
                  Live Secret Key
                </Label>
                <div className="relative">
                  <Input
                    id="liveSecretKey"
                    type={showSecretKey ? "text" : "password"}
                    placeholder="sk_live_..."
                    value={settings.liveSecretKey}
                    onChange={(e) => updateSetting('liveSecretKey', e.target.value)}
                    className="font-mono text-sm pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowSecretKey(!showSecretKey)}
                  >
                    {showSecretKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              {/* Live Webhook Secret */}
              <div className="space-y-2">
                <Label htmlFor="liveWebhookSecret" className="text-sm font-medium">
                  Live Webhook Secret
                </Label>
                <div className="relative">
                  <Input
                    id="liveWebhookSecret"
                    type={showWebhookSecret ? "text" : "password"}
                    placeholder="whsec_..."
                    value={settings.liveWebhookSecret}
                    onChange={(e) => updateSetting('liveWebhookSecret', e.target.value)}
                    className="font-mono text-sm pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                  >
                    {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Webhook Configuration */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Webhook Configuration</CardTitle>
              <CardDescription className="text-sm">
                Configure webhooks for real-time payment notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Webhook Endpoint URL (Read-only info) */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Webhook Endpoint URL</Label>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-md border">
                  <code className="text-sm font-mono text-gray-700 dark:text-gray-300">
                    {window.location.origin}/api/webhooks/stripe
                  </code>
                </div>
                <p className="text-xs text-gray-500">
                  Add this URL to your Stripe webhook endpoints in the Stripe Dashboard for both test and live environments.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Security Notice */}
          <div className="flex items-start space-x-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-800 dark:text-amber-200">
              <p className="font-medium">Security Notice</p>
              <p>Never share your secret keys publicly. Store them securely and use environment variables in production.</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSaveSettings} 
            disabled={saveSettingsMutation.isPending || isLoading}
          >
            <Save className="h-4 w-4 mr-2" />
            {saveSettingsMutation.isPending ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}