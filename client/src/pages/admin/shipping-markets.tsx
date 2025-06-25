import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Globe, Truck, Edit, Trash2, ToggleLeft, ToggleRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
  const [name, setName] = useState("");
  const [type, setType] = useState<'flat_rate' | 'free_shipping' | 'pickup'>('flat_rate');
  const [price, setPrice] = useState(0);
  const [minAmount, setMinAmount] = useState<number | undefined>();
  const [description, setDescription] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMethodMutation = useMutation({
    mutationFn: async (methodData: any) => {
      return apiRequest('/api/shipping-methods', {
        method: 'POST',
        body: methodData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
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
    if (!name.trim()) return;

    const methodData = {
      marketId,
      name: name.trim(),
      type,
      price: type === 'flat_rate' ? price : 0,
      minAmount: type === 'free_shipping' ? minAmount : undefined,
      description: description.trim() || undefined,
      isActive: true,
    };

    createMethodMutation.mutate(methodData);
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Shipping Method</DialogTitle>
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
            <Textarea
              id="method-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Delivery in 3-5 business days"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!name.trim() || createMethodMutation.isPending}
          >
            {createMethodMutation.isPending ? "Adding..." : "Add Method"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MarketMethodsDialog({ market, methods }: { market: Market; methods: MarketShippingMethod[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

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
      return apiRequest(`/api/shipping-methods/${id}`, {
        method: "PATCH",
        body: { isActive },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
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
      return apiRequest(`/api/shipping-methods/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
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
              
              {methods.length === 0 ? (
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
    </>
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

  // Fetch all shipping methods
  const { data: allMethods = [], isLoading: methodsLoading } = useQuery({
    queryKey: ["/api/shipping-methods"],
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
                            <MarketMethodsDialog market={market} methods={methods} />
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