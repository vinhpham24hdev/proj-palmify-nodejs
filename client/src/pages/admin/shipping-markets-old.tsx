import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Globe, Truck, Edit, Trash2, ToggleLeft, ToggleRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Market {
  id: number;
  name: string;
  countries: string[];
  createdAt: string;
}

interface MarketShippingMethod {
  id: number;
  marketId: number;
  name: string;
  type: 'flat_rate' | 'free_shipping' | 'pickup';
  price: number;
  minAmount?: number | null;
  description?: string | null;
  isActive: boolean;
}

function AddMethodDialog({ 
  isOpen, 
  onClose, 
  marketId 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  marketId: number; 
}) {
  const [methodType, setMethodType] = useState<'flat_rate' | 'free_shipping' | 'pickup'>('flat_rate');
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    minAmount: '',
    description: '',
    estimatedDays: '',
    freeShippingThreshold: '',
    taxStatus: 'taxable',
    shippingClass: '',
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMethodMutation = useMutation({
    mutationFn: async (methodData: any) => {
      return apiRequest('/api/market-shipping-methods', 'POST', methodData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method added successfully",
      });
      handleCancel();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add shipping method",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Method name is required",
        variant: "destructive",
      });
      return;
    }

    const methodData = {
      marketId,
      name: formData.name.trim(),
      type: methodType,
      price: methodType === 'flat_rate' ? parseFloat(formData.price) || 0 : 0,
      minAmount: methodType === 'free_shipping' && formData.minAmount ? parseFloat(formData.minAmount) : undefined,
      description: formData.description.trim() || undefined,
      isActive: true,
    };

    createMethodMutation.mutate(methodData);
  };

  const handleCancel = () => {
    setMethodType('flat_rate');
    setFormData({
      name: '',
      price: '',
      minAmount: '',
      description: '',
      estimatedDays: '',
      freeShippingThreshold: '',
      taxStatus: 'taxable',
      shippingClass: '',
    });
    onClose();
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getMethodTypeDescription = () => {
    switch (methodType) {
      case 'flat_rate':
        return 'Charge a fixed shipping cost regardless of order value or weight.';
      case 'free_shipping':
        return 'Offer free shipping, optionally with a minimum order amount.';
      case 'pickup':
        return 'Allow customers to pick up their orders from your location.';
      default:
        return '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Shipping Method</DialogTitle>
          <DialogDescription>
            Create a new shipping method for this market
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Method Type Selection */}
          <div>
            <Label className="text-base font-medium">Method Type</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
              {[
                { value: 'flat_rate', label: 'Flat Rate', icon: '💰' },
                { value: 'free_shipping', label: 'Free Shipping', icon: '🆓' },
                { value: 'pickup', label: 'Local Pickup', icon: '📍' }
              ].map((type) => (
                <Card 
                  key={type.value}
                  className={`cursor-pointer transition-all ${
                    methodType === type.value 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'hover:border-gray-300'
                  }`}
                  onClick={() => setMethodType(type.value as any)}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl mb-2">{type.icon}</div>
                    <div className="font-medium">{type.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-sm text-gray-600 mt-2">{getMethodTypeDescription()}</p>
          </div>

          {/* Method Configuration */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="method-name">Method Name *</Label>
              <Input
                id="method-name"
                value={formData.name}
                onChange={(e) => updateFormData('name', e.target.value)}
                placeholder="e.g., Standard Shipping, Express Delivery"
                className="mt-1"
              />
            </div>

            {methodType === 'flat_rate' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="method-price">Shipping Cost *</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <Input
                      id="method-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => updateFormData('price', e.target.value)}
                      placeholder="0.00"
                      className="pl-8"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="tax-status">Tax Status</Label>
                  <Select value={formData.taxStatus} onValueChange={(value) => updateFormData('taxStatus', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="taxable">Taxable</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {methodType === 'free_shipping' && (
              <div>
                <Label htmlFor="min-amount">Minimum Order Amount (optional)</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <Input
                    id="min-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.minAmount}
                    onChange={(e) => updateFormData('minAmount', e.target.value)}
                    placeholder="0.00 (leave empty for no minimum)"
                    className="pl-8"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Free shipping will be available when cart total meets this amount
                </p>
              </div>
            )}

            {methodType === 'pickup' && (
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="text-blue-600 dark:text-blue-400">ℹ️</div>
                  <div>
                    <h4 className="font-medium text-blue-900 dark:text-blue-100">Local Pickup Setup</h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      Customers will be able to pick up their orders from your business location. 
                      Make sure to configure your pickup address in store settings.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="estimated-days">Estimated Delivery Time (optional)</Label>
              <Input
                id="estimated-days"
                value={formData.estimatedDays}
                onChange={(e) => updateFormData('estimatedDays', e.target.value)}
                placeholder="e.g., 3-5 business days, 1-2 weeks"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="method-description">Description (optional)</Label>
              <Textarea
                id="method-description"
                value={formData.description}
                onChange={(e) => updateFormData('description', e.target.value)}
                placeholder="Add any additional details about this shipping method..."
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!formData.name.trim() || createMethodMutation.isPending}
          >
            {createMethodMutation.isPending ? "Adding..." : "Add Method"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MarketMethodsDialog({ market }: { market: Market }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<MarketShippingMethod | null>(null);

  // Fetch shipping methods for this market
  const { data: methods = [], isLoading: methodsLoading } = useQuery<MarketShippingMethod[]>({
    queryKey: ["/api/market-shipping-methods", { marketId: market.id }],
    queryFn: () => apiRequest(`/api/market-shipping-methods?marketId=${market.id}`, "GET"),
    enabled: isOpen,
  });

  // Country mapping for display
  const countryNames: { [key: string]: string } = {
    'HK': 'Hong Kong',
    'GB': 'United Kingdom', 
    'US': 'United States',
    'AU': 'Australia',
    'CA': 'Canada',
    'SG': 'Singapore',
    'JP': 'Japan',
    'DE': 'Germany',
    'FR': 'France',
    'NL': 'Netherlands'
  };

  const getCountryNames = (countryCodes: string[]) => {
    return countryCodes.map(code => countryNames[code] || code);
  };

  // Toggle method active status
  const toggleMethodMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest(`/api/market-shipping-methods/${id}`, "PATCH", { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update shipping method",
        variant: "destructive",
      });
    },
  });

  // Delete method
  const deleteMethodMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/market-shipping-methods/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete shipping method",
        variant: "destructive",
      });
    },
  });

  const handleToggleMethod = (id: number, currentStatus: boolean) => {
    toggleMethodMutation.mutate({ id, isActive: !currentStatus });
  };

  const handleEditMethod = (method: MarketShippingMethod) => {
    setEditingMethod(method);
    setIsEditDialogOpen(true);
  };

  const handleDeleteMethod = (id: number) => {
    if (confirm('Are you sure you want to delete this shipping method?')) {
      deleteMethodMutation.mutate(id);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
      >
        <Truck className="h-4 w-4 mr-1" />
        Manage Methods
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              {market.name} - Shipping Methods
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Countries */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Countries & Regions</h4>
              <div className="flex flex-wrap gap-1">
                {getCountryNames(market.countries).map((countryName, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {countryName}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Shipping Methods */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-gray-700">Shipping Methods</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddDialogOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Method
                </Button>
              </div>
              
              {methodsLoading ? (
                <p className="text-sm text-gray-500 py-4">Loading shipping methods...</p>
              ) : methods.length === 0 ? (
                <p className="text-sm text-gray-500 py-4">No shipping methods configured</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {methods.map((method: MarketShippingMethod) => (
                    <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{method.name}</span>
                          <Badge variant={method.isActive ? "default" : "secondary"} className="text-xs">
                            {method.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          {method.type === 'flat_rate' && `$${method.price.toFixed(2)}`}
                          {method.type === 'free_shipping' && 'Free'}
                          {method.type === 'pickup' && 'Pickup'}
                          {method.minAmount && ` (min. $${method.minAmount.toFixed(2)})`}
                        </div>
                        {method.description && (
                          <div className="text-xs text-gray-400 mt-1">{method.description}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleMethod(method.id, method.isActive)}
                        >
                          {method.isActive ? (
                            <ToggleRight className="h-5 w-5 text-green-600" />
                          ) : (
                            <ToggleLeft className="h-5 w-5 text-gray-400" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditMethod(method)}
                        >
                          <Edit className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteMethod(method.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AddMethodDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        marketId={market.id}
      />

      <EditMethodDialog
        isOpen={isEditDialogOpen}
        onClose={() => {
          setIsEditDialogOpen(false);
          setEditingMethod(null);
        }}
        method={editingMethod}
        marketId={market.id}
      />
    </>
  );
}

function EditMethodDialog({ 
  isOpen, 
  onClose, 
  method,
  marketId 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  method: MarketShippingMethod | null;
  marketId: number; 
}) {
  const [methodType, setMethodType] = useState<'flat_rate' | 'free_shipping' | 'pickup'>('flat_rate');
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    minAmount: '',
    description: '',
    estimatedDays: '',
    freeShippingThreshold: '',
    taxStatus: 'taxable',
    shippingClass: '',
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Update form when method changes
  React.useEffect(() => {
    if (method && isOpen) {
      setMethodType(method.type as any);
      setFormData({
        name: method.name || '',
        price: method.price?.toString() || '',
        minAmount: method.minAmount?.toString() || '',
        description: method.description || '',
        estimatedDays: '',
        freeShippingThreshold: '',
        taxStatus: 'taxable',
        shippingClass: '',
      });
    } else if (!isOpen) {
      // Reset form when dialog closes
      setMethodType('flat_rate');
      setFormData({
        name: '',
        price: '',
        minAmount: '',
        description: '',
        estimatedDays: '',
        freeShippingThreshold: '',
        taxStatus: 'taxable',
        shippingClass: '',
      });
    }
  }, [method, isOpen]);

  const updateMethodMutation = useMutation({
    mutationFn: async (methodData: any) => {
      return apiRequest(`/api/market-shipping-methods/${method!.id}`, 'PATCH', methodData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method updated successfully",
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update shipping method",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Method name is required",
        variant: "destructive",
      });
      return;
    }

    const methodData = {
      marketId,
      name: formData.name.trim(),
      type: methodType,
      price: methodType === 'flat_rate' ? parseFloat(formData.price) || 0 : 0,
      minAmount: methodType === 'free_shipping' && formData.minAmount ? parseFloat(formData.minAmount) : undefined,
      description: formData.description.trim() || undefined,
    };

    updateMethodMutation.mutate(methodData);
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getMethodTypeDescription = () => {
    switch (methodType) {
      case 'flat_rate':
        return 'Charge a fixed shipping cost regardless of order value or weight.';
      case 'free_shipping':
        return 'Offer free shipping, optionally with a minimum order amount.';
      case 'pickup':
        return 'Allow customers to pick up their orders from your location.';
      default:
        return '';
    }
  };

  if (!method) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Shipping Method</DialogTitle>
          <DialogDescription>
            Update the shipping method configuration
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Method Type Selection */}
          <div>
            <Label className="text-base font-medium">Method Type</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
              {[
                { value: 'flat_rate', label: 'Flat Rate', icon: '💰' },
                { value: 'free_shipping', label: 'Free Shipping', icon: '🆓' },
                { value: 'pickup', label: 'Local Pickup', icon: '📍' }
              ].map((type) => (
                <Card 
                  key={type.value}
                  className={`cursor-pointer transition-all ${
                    methodType === type.value 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'hover:border-gray-300'
                  }`}
                  onClick={() => setMethodType(type.value as any)}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl mb-2">{type.icon}</div>
                    <div className="font-medium">{type.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-sm text-gray-600 mt-2">{getMethodTypeDescription()}</p>
          </div>

          {/* Method Configuration */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="method-name">Method Name *</Label>
              <Input
                id="method-name"
                value={formData.name}
                onChange={(e) => updateFormData('name', e.target.value)}
                placeholder="e.g., Standard Shipping, Express Delivery"
                className="mt-1"
              />
            </div>

            {methodType === 'flat_rate' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="method-price">Shipping Cost *</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <Input
                      id="method-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => updateFormData('price', e.target.value)}
                      placeholder="0.00"
                      className="pl-8"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="tax-status">Tax Status</Label>
                  <Select value={formData.taxStatus} onValueChange={(value) => updateFormData('taxStatus', value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="taxable">Taxable</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {methodType === 'free_shipping' && (
              <div>
                <Label htmlFor="min-amount">Minimum Order Amount (optional)</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <Input
                    id="min-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.minAmount}
                    onChange={(e) => updateFormData('minAmount', e.target.value)}
                    placeholder="0.00 (leave empty for no minimum)"
                    className="pl-8"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Free shipping will be available when cart total meets this amount
                </p>
              </div>
            )}

            {methodType === 'pickup' && (
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="text-blue-600 dark:text-blue-400">ℹ️</div>
                  <div>
                    <h4 className="font-medium text-blue-900 dark:text-blue-100">Local Pickup Setup</h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      Customers will be able to pick up their orders from your business location. 
                      Make sure to configure your pickup address in store settings.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="estimated-days">Estimated Delivery Time (optional)</Label>
              <Input
                id="estimated-days"
                value={formData.estimatedDays}
                onChange={(e) => updateFormData('estimatedDays', e.target.value)}
                placeholder="e.g., 3-5 business days, 1-2 weeks"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="method-description">Description (optional)</Label>
              <Textarea
                id="method-description"
                value={formData.description}
                onChange={(e) => updateFormData('description', e.target.value)}
                placeholder="Add any additional details about this shipping method..."
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!formData.name.trim() || updateMethodMutation.isPending}
          >
            {updateMethodMutation.isPending ? "Updating..." : "Update Method"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ShippingMarketsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch markets
  const { data: markets = [], isLoading: marketsLoading } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Fetch all shipping methods with refresh enabled
  const { data: allMethods = [], isLoading: methodsLoading } = useQuery({
    queryKey: ["/api/market-shipping-methods"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0, // Always consider data stale to force refresh
  });

  // Group methods by market
  const methodsByMarket = allMethods.reduce((acc: any, method: any) => {
    if (!acc[method.marketId]) {
      acc[method.marketId] = [];
    }
    acc[method.marketId].push(method);
    return acc;
  }, {});

  // Country mapping for display
  const countryNames: { [key: string]: string } = {
    'HK': 'Hong Kong',
    'GB': 'United Kingdom', 
    'US': 'United States',
    'AU': 'Australia',
    'CA': 'Canada',
    'SG': 'Singapore',
    'JP': 'Japan',
    'DE': 'Germany',
    'FR': 'France',
    'NL': 'Netherlands'
  };

  const getCountryNames = (countryCodes: string[]) => {
    return countryCodes.map(code => countryNames[code] || code);
  };

  // Filter and paginate data
  const filteredMarkets = markets.filter((market: Market) => {
    const searchLower = searchTerm.toLowerCase();
    const marketName = market.name.toLowerCase();
    const countries = getCountryNames(market.countries).join(' ').toLowerCase();
    return marketName.includes(searchLower) || countries.includes(searchLower);
  });

  const totalPages = Math.ceil(filteredMarkets.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedMarkets = filteredMarkets.slice(startIndex, startIndex + pageSize);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value: string) => {
    setPageSize(parseInt(value));
    setCurrentPage(1);
  };

  if (marketsLoading || methodsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shipping by Markets</h1>
          <p className="text-gray-600">Manage shipping methods for each market you sell to</p>
        </div>
      </div>

      {markets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Globe className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No markets configured</h3>
            <p className="text-gray-500 text-center mb-4">
              Create markets first to define which countries and regions you sell to.
            </p>
            <Button asChild>
              <a href="/admin/markets">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Market
              </a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search markets or countries..."
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-10 w-80"
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Show:</span>
                <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-sm text-gray-600">per page</span>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {filteredMarkets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Search className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No markets found</h3>
                <p className="text-gray-500 text-center">
                  Try adjusting your search terms or create a new market.
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Market Name</TableHead>
                      <TableHead>Countries/Regions</TableHead>
                      <TableHead>Shipping Methods</TableHead>
                      <TableHead>Active Methods</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedMarkets.map((market: Market) => {
                      const methods = methodsByMarket[market.id] || [];
                      const activeMethods = methods.filter((m: any) => m.isActive);
                      
                      return (
                        <TableRow key={market.id}>
                          <TableCell className="font-medium">{market.name}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-md">
                              {getCountryNames(market.countries).slice(0, 3).map((countryName, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {countryName}
                                </Badge>
                              ))}
                              {market.countries.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{market.countries.length - 3} more
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {methods.slice(0, 2).map((method: any) => (
                                <Badge key={method.id} variant="outline" className="text-xs">
                                  {method.name}
                                </Badge>
                              ))}
                              {methods.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{methods.length - 2} more
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={activeMethods.length > 0 ? "default" : "secondary"}>
                              {activeMethods.length} of {methods.length} active
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <MarketMethodsDialog market={market} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <div className="text-sm text-gray-600">
                      Showing {startIndex + 1}-{Math.min(startIndex + pageSize, filteredMarkets.length)} of {filteredMarkets.length} markets
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const pageNum = i + 1;
                        const isCurrentPage = pageNum === currentPage;
                        
                        return (
                          <Button
                            key={pageNum}
                            variant={isCurrentPage ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default ShippingMarketsPage;