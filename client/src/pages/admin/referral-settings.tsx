import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface ReferralSettings {
  id: number;
  codePrefix: string;
  codeLength: number;
  rewardType: string;
  rewardValue: number;
  isEnabled: boolean;
}

export default function ReferralSettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    codePrefix: "REF",
    codeLength: 8,
    rewardType: "discount",
    rewardValue: 10.00,
    isEnabled: true
  });

  const { data: settings, isLoading } = useQuery<ReferralSettings>({
    queryKey: ['/api/referral-settings'],
    enabled: true
  });

  // Update form data when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        codePrefix: settings.codePrefix,
        codeLength: settings.codeLength,
        rewardType: settings.rewardType,
        rewardValue: settings.rewardValue,
        isEnabled: settings.isEnabled
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<ReferralSettings>) => 
      apiRequest('/api/referral-settings', 'PATCH', data),
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Referral settings have been saved successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/referral-settings'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update referral settings.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Referral Settings</h1>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Referral Settings</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Referral Code Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="codePrefix">Code Prefix</Label>
                <Input
                  id="codePrefix"
                  value={formData.codePrefix}
                  onChange={(e) => handleInputChange('codePrefix', e.target.value)}
                  placeholder="REF"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="codeLength">Code Length</Label>
                <Input
                  id="codeLength"
                  type="number"
                  min="4"
                  max="20"
                  value={formData.codeLength}
                  onChange={(e) => handleInputChange('codeLength', parseInt(e.target.value))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reward Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rewardType">Reward Type</Label>
                <Select
                  value={formData.rewardType}
                  onValueChange={(value) => handleInputChange('rewardType', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="discount">Discount</SelectItem>
                    <SelectItem value="coupon">Coupon</SelectItem>
                    <SelectItem value="points">Points</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rewardValue">
                  Reward Value ({formData.rewardType === 'discount' ? '%' : formData.rewardType === 'points' ? 'pts' : '$'})
                </Label>
                <Input
                  id="rewardValue"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.rewardValue}
                  onChange={(e) => handleInputChange('rewardValue', parseFloat(e.target.value))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Enable Referral System</Label>
                <p className="text-sm text-muted-foreground">
                  Allow customers to generate and use referral codes
                </p>
              </div>
              <Switch
                checked={formData.isEnabled}
                onCheckedChange={(checked) => handleInputChange('isEnabled', checked)}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button
            type="submit"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}