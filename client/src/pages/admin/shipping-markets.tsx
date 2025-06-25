import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings, Truck, Globe, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Market {
  id: number;
  name: string;
  countries: string[];
}

interface MarketShippingMethod {
  id: number;
  marketId: number;
  name: string;
  type: 'flat_rate' | 'free_shipping' | 'pickup';
  price: number;
  minAmount?: number | null;
  isActive: boolean;
  description?: string | null;
}

interface AddMethodDialogProps {
  market: Market;
  isOpen: boolean;
  onClose: () => void;
  onSave: (methodData: {
    marketId: number;
    name: string;
    type: 'flat_rate' | 'free_shipping' | 'pickup';
    price: number;
    minAmount?: number;
    description?: string;
  }) => void;
}

function AddMethodDialog({ market, isOpen, onClose, onSave }: AddMethodDialogProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<'flat_rate' | 'free_shipping' | 'pickup'>('flat_rate');
  const [price, setPrice] = useState(0);
  const [minAmount, setMinAmount] = useState<number | undefined>();
  const [description, setDescription] = useState("");

  const handleSave = () => {
    if (!name.trim()) return;

    onSave({
      marketId: market.id,
      name: name.trim(),
      type,
      price: type === 'free_shipping' ? 0 : price,
      minAmount: type === 'free_shipping' ? minAmount : undefined,
      description: description.trim() || undefined,
    });

    // Reset form
    setName("");
    setType('flat_rate');
    setPrice(0);
    setMinAmount(undefined);
    setDescription("");
    onClose();
  };

  const handleCancel = () => {
    setName("");
    setType('flat_rate');
    setPrice(0);
    setMinAmount(undefined);
    setDescription("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Shipping Method - {market.name}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="method-name">Method Name</Label>
            <Input
              id="method-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Standard Shipping"
            />
          </div>

          <div>
            <Label htmlFor="method-type">Shipping Type</Label>
            <Select value={type} onValueChange={(value: 'flat_rate' | 'free_shipping' | 'pickup') => setType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flat_rate">Flat Rate</SelectItem>
                <SelectItem value="free_shipping">Free Shipping</SelectItem>
                <SelectItem value="pickup">Local Pickup</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {type === 'flat_rate' && (
            <div>
              <Label htmlFor="method-price">Shipping Cost</Label>
              <Input
                id="method-price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>
          )}

          {type === 'free_shipping' && (
            <div>
              <Label htmlFor="min-amount">Minimum Order Amount (optional)</Label>
              <Input
                id="min-amount"
                type="number"
                step="0.01"
                min="0"
                value={minAmount || ''}
                onChange={(e) => setMinAmount(e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="Leave empty for no minimum"
              />
            </div>
          )}

          <div>
            <Label htmlFor="method-description">Description (optional)</Label>
            <Input
              id="method-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Delivery in 3-5 business days"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name.trim()}>
            Add Method
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MarketCard({ market, methods }: { market: Market; methods: MarketShippingMethod[] }) {
  const [isAddMethodOpen, setIsAddMethodOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addMethodMutation = useMutation({
    mutationFn: (methodData: {
      marketId: number;
      name: string;
      type: 'flat_rate' | 'free_shipping' | 'pickup';
      price: number;
      minAmount?: number;
      description?: string;
    }) => apiRequest('/api/shipping-methods', 'POST', methodData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods'] });
      toast({
        title: "Success",
        description: "Shipping method added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add shipping method",
        variant: "destructive",
      });
    },
  });

  const toggleMethodMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      apiRequest(`/api/shipping-methods/${id}`, 'PATCH', { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods'] });
    },
  });

  const deleteMethodMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/shipping-methods/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods'] });
      toast({
        title: "Success",
        description: "Shipping method deleted successfully",
      });
    },
  });

  const getCountryNames = (countryCodes: string[]) => {
    const countryMap: { [key: string]: string } = {
      'HK': 'Hong Kong',
      'US': 'United States',
      'GB': 'United Kingdom',
      'AU': 'Australia',
      'CA': 'Canada',
      'SG': 'Singapore',
      'JP': 'Japan',
      'DE': 'Germany',
      'FR': 'France',
      'IT': 'Italy',
      'ES': 'Spain',
      'NL': 'Netherlands',
      'BE': 'Belgium',
      'CH': 'Switzerland',
      'AT': 'Austria',
      'SE': 'Sweden',
      'NO': 'Norway',
      'DK': 'Denmark',
      'FI': 'Finland',
      'IE': 'Ireland',
      'PT': 'Portugal',
      'GR': 'Greece',
      'PL': 'Poland',
      'CZ': 'Czech Republic',
      'HU': 'Hungary',
      'SK': 'Slovakia',
      'SI': 'Slovenia',
      'HR': 'Croatia',
      'RO': 'Romania',
      'BG': 'Bulgaria',
      'LT': 'Lithuania',
      'LV': 'Latvia',
      'EE': 'Estonia',
      'MT': 'Malta',
      'CY': 'Cyprus',
      'LU': 'Luxembourg',
      'IS': 'Iceland',
      'LI': 'Liechtenstein',
      'MC': 'Monaco',
      'SM': 'San Marino',
      'VA': 'Vatican City',
      'AD': 'Andorra'
    };
    
    return countryCodes
      .map(code => countryMap[code] || code)
      .slice(0, 3);
  };

  const getMethodTypeDisplay = (method: MarketShippingMethod) => {
    switch (method.type) {
      case 'flat_rate':
        return `$${method.price.toFixed(2)}`;
      case 'free_shipping':
        return method.minAmount ? `Free (min $${method.minAmount.toFixed(2)})` : 'Free';
      case 'pickup':
        return 'Pickup';
      default:
        return method.type;
    }
  };

  const handleAddMethod = (methodData: {
    marketId: number;
    name: string;
    type: 'flat_rate' | 'free_shipping' | 'pickup';
    price: number;
    minAmount?: number;
    description?: string;
  }) => {
    addMethodMutation.mutate(methodData);
  };

  const handleToggleMethod = (method: MarketShippingMethod) => {
    toggleMethodMutation.mutate({ id: method.id, isActive: !method.isActive });
  };

  const handleDeleteMethod = (method: MarketShippingMethod) => {
    if (confirm(`Are you sure you want to delete "${method.name}"?`)) {
      deleteMethodMutation.mutate(method.id);
    }
  };

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Globe className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-lg">{market.name}</CardTitle>
                <CardDescription>
                  {getCountryNames(market.countries).join(", ")}
                  {market.countries.length > 3 && ` +${market.countries.length - 3} more`}
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline">
              {market.countries.length} countries
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm text-gray-700">Shipping Methods</h4>
              <Button
                size="sm"
                onClick={() => setIsAddMethodOpen(true)}
                className="h-8"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add Method
              </Button>
            </div>
            
            {methods.length === 0 ? (
              <div className="text-center py-6 text-gray-500">
                <Truck className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No shipping methods configured</p>
                <p className="text-xs text-gray-400">Add your first shipping method to get started</p>
              </div>
            ) : (
              <div className="space-y-2">
                {methods.map((method) => (
                  <div
                    key={method.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{method.name}</span>
                        <Badge 
                          variant={method.isActive ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {method.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-sm text-gray-600">
                          {getMethodTypeDisplay(method)}
                        </span>
                        {method.description && (
                          <span className="text-xs text-gray-500">
                            {method.description}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleMethod(method)}
                        className="h-8 text-xs"
                      >
                        {method.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteMethod(method)}
                        className="h-8 text-xs text-red-600 hover:text-red-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <AddMethodDialog
        market={market}
        isOpen={isAddMethodOpen}
        onClose={() => setIsAddMethodOpen(false)}
        onSave={handleAddMethod}
      />
    </>
  );
}

export default function ShippingMarkets() {
  const { data: markets = [], isLoading: marketsLoading } = useQuery({
    queryKey: ['/api/markets'],
  });

  const { data: shippingMethods = [], isLoading: methodsLoading } = useQuery({
    queryKey: ['/api/shipping-methods'],
  });

  if (marketsLoading || methodsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Group shipping methods by market
  const methodsByMarket = shippingMethods.reduce((acc: { [key: number]: MarketShippingMethod[] }, method: MarketShippingMethod) => {
    if (!acc[method.marketId]) {
      acc[method.marketId] = [];
    }
    acc[method.marketId].push(method);
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Shipping by Markets</h1>
          <p className="text-gray-600">Configure shipping methods for each market you sell to</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" asChild>
            <a href="/admin/markets">
              <Settings className="h-4 w-4 mr-2" />
              Manage Markets
            </a>
          </Button>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {markets.map((market: Market) => (
            <MarketCard
              key={market.id}
              market={market}
              methods={methodsByMarket[market.id] || []}
            />
          ))}
        </div>
      )}
    </div>
  );
}