import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, X } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface ReferralSettings {
  id: number;
  codePrefix: string;
  codeLength: number;
  rewardType: string;
  rewardValue: number;
  isEnabled: boolean;
  selectedDiscountIds?: number[];
}

interface Discount {
  id: number;
  name: string;
  code: string;
  type: string;
  isActive: boolean;
}

export default function ReferralSettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDiscountDialogOpen, setIsDiscountDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    codePrefix: "REF",
    codeLength: 8,
    rewardType: "discount",
    rewardValue: 10.00,
    isEnabled: true,
    selectedDiscountIds: [] as number[]
  });

  const { data: settings, isLoading } = useQuery<ReferralSettings>({
    queryKey: ['/api/referral-settings'],
    enabled: true
  });

  const { data: discounts, isLoading: isDiscountsLoading } = useQuery<Discount[]>({
    queryKey: ['/api/discounts'],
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
        isEnabled: settings.isEnabled,
        selectedDiscountIds: settings.selectedDiscountIds || []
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

  const handleDiscountSelection = (discountId: number, isSelected: boolean) => {
    setFormData(prev => ({
      ...prev,
      selectedDiscountIds: isSelected 
        ? [...prev.selectedDiscountIds, discountId]
        : prev.selectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const handleRemoveDiscount = (discountId: number) => {
    setFormData(prev => ({
      ...prev,
      selectedDiscountIds: prev.selectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const getSelectedDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => formData.selectedDiscountIds.includes(discount.id));
  };

  const getAvailableDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => !formData.selectedDiscountIds.includes(discount.id));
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
            <div className="space-y-2">
              <Label>Selected Discount Rewards</Label>
              <p className="text-sm text-muted-foreground">
                Choose which discounts customers can earn when they successfully refer new customers
              </p>
              
              {/* Selected Discounts */}
              <div className="space-y-2">
                {getSelectedDiscounts().map((discount) => (
                  <div key={discount.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant={discount.isActive ? "default" : "secondary"}>
                        {discount.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <div>
                        <p className="font-medium">{discount.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {discount.code ? `Code: ${discount.code}` : 'Automatic discount'}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveDiscount(discount.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                
                {formData.selectedDiscountIds.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No discount rewards selected
                  </div>
                )}
              </div>

              {/* Add Discount Button */}
              <Dialog open={isDiscountDialogOpen} onOpenChange={setIsDiscountDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Discount Reward
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Select Discount Rewards</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="text-sm text-muted-foreground">
                      Select which discounts customers can earn through referrals
                    </div>
                    
                    {isDiscountsLoading ? (
                      <div className="space-y-3">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex items-center space-x-3">
                            <div className="w-4 h-4 bg-gray-200 rounded animate-pulse" />
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse" />
                              <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {getAvailableDiscounts().map((discount) => (
                          <div key={discount.id} className="flex items-center space-x-3">
                            <Checkbox
                              id={`discount-${discount.id}`}
                              checked={formData.selectedDiscountIds.includes(discount.id)}
                              onCheckedChange={(checked) => 
                                handleDiscountSelection(discount.id, checked as boolean)
                              }
                            />
                            <label 
                              htmlFor={`discount-${discount.id}`}
                              className="flex-1 cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <Badge variant={discount.isActive ? "default" : "secondary"}>
                                  {discount.isActive ? "Active" : "Inactive"}
                                </Badge>
                                <span className="font-medium">{discount.name}</span>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {discount.code ? `Code: ${discount.code}` : 'Automatic discount'} • {discount.type}
                              </p>
                            </label>
                          </div>
                        ))}
                        
                        {getAvailableDiscounts().length === 0 && (
                          <div className="text-center py-8 text-muted-foreground">
                            {formData.selectedDiscountIds.length === discounts?.length 
                              ? "All available discounts are already selected"
                              : "No discounts available"
                            }
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setIsDiscountDialogOpen(false)}
                      >
                        Done
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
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