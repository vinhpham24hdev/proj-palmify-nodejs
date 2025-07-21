import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, X, Gift, Users } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface ReferralSettings {
  id: number;
  codePrefix: string;
  codeLength: number;
  
  // Referrer benefits
  referrerPointsEnabled: boolean;
  referrerPointsAmount: number;
  referrerCouponsEnabled: boolean;
  referrerSelectedDiscountIds?: number[];
  
  // New customer benefits
  newCustomerPointsEnabled: boolean;
  newCustomerPointsAmount: number;
  newCustomerCouponsEnabled: boolean;
  newCustomerSelectedDiscountIds?: number[];
  
  isEnabled: boolean;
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
  const [isReferrerDiscountDialogOpen, setIsReferrerDiscountDialogOpen] = useState(false);
  const [isNewCustomerDiscountDialogOpen, setIsNewCustomerDiscountDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    codePrefix: "REF",
    codeLength: 8,
    
    // Referrer benefits
    referrerPointsEnabled: true,
    referrerPointsAmount: 100,
    referrerCouponsEnabled: false,
    referrerSelectedDiscountIds: [] as number[],
    
    // New customer benefits
    newCustomerPointsEnabled: false,
    newCustomerPointsAmount: 50,
    newCustomerCouponsEnabled: true,
    newCustomerSelectedDiscountIds: [] as number[],
    
    isEnabled: true
  });

  const { data: settings, isLoading } = useQuery<ReferralSettings>({
    queryKey: ['/api/referral-settings'],
    enabled: true
  });

  const { data: discountsResponse, isLoading: isDiscountsLoading } = useQuery({
    queryKey: ['/api/discounts'],
    enabled: true
  });
  
  // Extract discounts array from response
  const discounts = discountsResponse?.discounts || [];

  // Update form data when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        codePrefix: settings.codePrefix,
        codeLength: settings.codeLength,
        
        // Referrer benefits
        referrerPointsEnabled: settings.referrerPointsEnabled,
        referrerPointsAmount: settings.referrerPointsAmount,
        referrerCouponsEnabled: settings.referrerCouponsEnabled,
        referrerSelectedDiscountIds: settings.referrerSelectedDiscountIds || [],
        
        // New customer benefits
        newCustomerPointsEnabled: settings.newCustomerPointsEnabled,
        newCustomerPointsAmount: settings.newCustomerPointsAmount,
        newCustomerCouponsEnabled: settings.newCustomerCouponsEnabled,
        newCustomerSelectedDiscountIds: settings.newCustomerSelectedDiscountIds || [],
        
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

  const handleReferrerDiscountSelection = (discountId: number, isSelected: boolean) => {
    setFormData(prev => ({
      ...prev,
      referrerSelectedDiscountIds: isSelected 
        ? [...prev.referrerSelectedDiscountIds, discountId]
        : prev.referrerSelectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const handleNewCustomerDiscountSelection = (discountId: number, isSelected: boolean) => {
    setFormData(prev => ({
      ...prev,
      newCustomerSelectedDiscountIds: isSelected 
        ? [...prev.newCustomerSelectedDiscountIds, discountId]
        : prev.newCustomerSelectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const handleRemoveReferrerDiscount = (discountId: number) => {
    setFormData(prev => ({
      ...prev,
      referrerSelectedDiscountIds: prev.referrerSelectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const handleRemoveNewCustomerDiscount = (discountId: number) => {
    setFormData(prev => ({
      ...prev,
      newCustomerSelectedDiscountIds: prev.newCustomerSelectedDiscountIds.filter(id => id !== discountId)
    }));
  };

  const getSelectedReferrerDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => formData.referrerSelectedDiscountIds.includes(discount.id));
  };

  const getSelectedNewCustomerDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => formData.newCustomerSelectedDiscountIds.includes(discount.id));
  };

  const getAvailableReferrerDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => !formData.referrerSelectedDiscountIds.includes(discount.id));
  };

  const getAvailableNewCustomerDiscounts = () => {
    if (!discounts) return [];
    return discounts.filter(discount => !formData.newCustomerSelectedDiscountIds.includes(discount.id));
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

        {/* Referrer Benefits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Referrer Benefits
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Rewards for customers who refer new customers
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Reward Points Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Reward Points</Label>
                  <p className="text-sm text-muted-foreground">
                    Give points to referrers when they successfully refer new customers
                  </p>
                </div>
                <Switch
                  checked={formData.referrerPointsEnabled}
                  onCheckedChange={(checked) => handleInputChange('referrerPointsEnabled', checked)}
                />
              </div>
              
              {formData.referrerPointsEnabled && (
                <div className="ml-4 space-y-2">
                  <Label>Points Amount</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.referrerPointsAmount}
                    onChange={(e) => handleInputChange('referrerPointsAmount', parseFloat(e.target.value))}
                    placeholder="100"
                    className="w-48"
                  />
                </div>
              )}
            </div>

            {/* Coupons Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Coupons</Label>
                  <p className="text-sm text-muted-foreground">
                    Give discount coupons to referrers when they successfully refer new customers
                  </p>
                </div>
                <Switch
                  checked={formData.referrerCouponsEnabled}
                  onCheckedChange={(checked) => handleInputChange('referrerCouponsEnabled', checked)}
                />
              </div>

              {formData.referrerCouponsEnabled && (
                <div className="ml-4 space-y-4">
                  <Label>Selected Coupon Discounts</Label>
                  <p className="text-sm text-muted-foreground">
                    Choose which discounts referrers can earn as coupons
                  </p>
                  
                  {/* Selected Discounts */}
                  <div className="space-y-2">
                    {getSelectedReferrerDiscounts().map((discount) => (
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
                          onClick={() => handleRemoveReferrerDiscount(discount.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    
                    {formData.referrerSelectedDiscountIds.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        No discount coupons selected for referrers
                      </div>
                    )}
                  </div>

                  {/* Add Discount Button */}
                  <Dialog open={isReferrerDiscountDialogOpen} onOpenChange={setIsReferrerDiscountDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Coupon Discount
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Select Coupon Discounts for Referrers</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="text-sm text-muted-foreground">
                          Select which discounts referrers can earn as coupons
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
                            {getAvailableReferrerDiscounts().map((discount) => (
                              <div key={discount.id} className="flex items-center space-x-3">
                                <Checkbox
                                  id={`referrer-discount-${discount.id}`}
                                  checked={formData.referrerSelectedDiscountIds.includes(discount.id)}
                                  onCheckedChange={(checked) => 
                                    handleReferrerDiscountSelection(discount.id, checked as boolean)
                                  }
                                />
                                <label 
                                  htmlFor={`referrer-discount-${discount.id}`}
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
                            
                            {getAvailableReferrerDiscounts().length === 0 && (
                              <div className="text-center py-8 text-muted-foreground">
                                {formData.referrerSelectedDiscountIds.length === discounts?.length 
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
                            onClick={() => setIsReferrerDiscountDialogOpen(false)}
                          >
                            Done
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* New Customer Benefits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              New Customer Benefits
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Rewards for new customers who use referral codes
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Reward Points Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Reward Points</Label>
                  <p className="text-sm text-muted-foreground">
                    Give points to new customers when they use referral codes
                  </p>
                </div>
                <Switch
                  checked={formData.newCustomerPointsEnabled}
                  onCheckedChange={(checked) => handleInputChange('newCustomerPointsEnabled', checked)}
                />
              </div>
              
              {formData.newCustomerPointsEnabled && (
                <div className="ml-4 space-y-2">
                  <Label>Points Amount</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.newCustomerPointsAmount}
                    onChange={(e) => handleInputChange('newCustomerPointsAmount', parseFloat(e.target.value))}
                    placeholder="50"
                    className="w-48"
                  />
                </div>
              )}
            </div>

            {/* Coupons Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Coupons</Label>
                  <p className="text-sm text-muted-foreground">
                    Give discount coupons to new customers when they use referral codes
                  </p>
                </div>
                <Switch
                  checked={formData.newCustomerCouponsEnabled}
                  onCheckedChange={(checked) => handleInputChange('newCustomerCouponsEnabled', checked)}
                />
              </div>

              {formData.newCustomerCouponsEnabled && (
                <div className="ml-4 space-y-4">
                  <Label>Selected Coupon Discounts</Label>
                  <p className="text-sm text-muted-foreground">
                    Choose which discounts new customers can earn as coupons
                  </p>
                  
                  {/* Selected Discounts */}
                  <div className="space-y-2">
                    {getSelectedNewCustomerDiscounts().map((discount) => (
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
                          onClick={() => handleRemoveNewCustomerDiscount(discount.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    
                    {formData.newCustomerSelectedDiscountIds.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        No discount coupons selected for new customers
                      </div>
                    )}
                  </div>

                  {/* Add Discount Button */}
                  <Dialog open={isNewCustomerDiscountDialogOpen} onOpenChange={setIsNewCustomerDiscountDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Coupon Discount
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Select Coupon Discounts for New Customers</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="text-sm text-muted-foreground">
                          Select which discounts new customers can earn as coupons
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
                            {getAvailableNewCustomerDiscounts().map((discount) => (
                              <div key={discount.id} className="flex items-center space-x-3">
                                <Checkbox
                                  id={`new-customer-discount-${discount.id}`}
                                  checked={formData.newCustomerSelectedDiscountIds.includes(discount.id)}
                                  onCheckedChange={(checked) => 
                                    handleNewCustomerDiscountSelection(discount.id, checked as boolean)
                                  }
                                />
                                <label 
                                  htmlFor={`new-customer-discount-${discount.id}`}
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
                            
                            {getAvailableNewCustomerDiscounts().length === 0 && (
                              <div className="text-center py-8 text-muted-foreground">
                                {formData.newCustomerSelectedDiscountIds.length === discounts?.length 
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
                            onClick={() => setIsNewCustomerDiscountDialogOpen(false)}
                          >
                            Done
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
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