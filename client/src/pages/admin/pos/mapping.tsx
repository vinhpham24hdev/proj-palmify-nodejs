import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Link, Save, AlertCircle } from "lucide-react";
import { Link as RouterLink } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface OurProduct {
  id: number;
  name: string;
  sku: string;
  price: number;
  stockAvailable: number;
  eat365ProductId: string | null;
  imageUrl: string | null;
}

interface Eat365Product {
  id: string;
  name: string;
  sku: string;
  price: number;
}

interface ProductMapping {
  ourProductId: number;
  eat365ProductId: string | null;
}

interface ComparisonData {
  ourProducts: OurProduct[];
  eat365Products: Eat365Product[];
  mappings: Array<{
    ourProductId: number;
    eat365ProductId: string;
  }>;
}

export default function POSProductMapping() {
  const { toast } = useToast();
  const [mappings, setMappings] = useState<ProductMapping[]>([]);

  // Fetch products for comparison
  const { data: comparisonData, isLoading } = useQuery<{ data: ComparisonData }>({
    queryKey: ['/api/pos/eat365/sync/products-compare']
  });

  // Initialize mappings when data loads
  if (comparisonData?.data && mappings.length === 0) {
    const initialMappings = comparisonData.data.ourProducts.map((product: OurProduct) => ({
      ourProductId: product.id,
      eat365ProductId: product.eat365ProductId
    }));
    setMappings(initialMappings);
  }

  // Save mappings mutation
  const saveMappingsMutation = useMutation({
    mutationFn: async (mappings: ProductMapping[]) => {
      const response = await fetch('/api/pos/eat365/sync/save-mapping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mappings }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save mappings');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Product mappings saved successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/pos/eat365/sync/products-compare'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save mappings",
        variant: "destructive"
      });
    }
  });

  const updateMapping = (ourProductId: number, eat365ProductId: string | null) => {
    setMappings(prev => 
      prev.map(mapping => 
        mapping.ourProductId === ourProductId 
          ? { ...mapping, eat365ProductId }
          : mapping
      )
    );
  };

  const handleSave = () => {
    saveMappingsMutation.mutate(mappings);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <RouterLink href="/admin/pos">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to POS
            </Button>
          </RouterLink>
          <h1 className="text-2xl font-semibold">Loading products...</h1>
        </div>
      </div>
    );
  }

  if (!comparisonData?.data) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <RouterLink href="/admin/pos">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to POS
            </Button>
          </RouterLink>
          <h1 className="text-2xl font-semibold">Product Mapping</h1>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertCircle className="w-5 h-5" />
              <p>Unable to load products for mapping. Please check your Eat365 configuration.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { ourProducts, eat365Products } = comparisonData.data;
  const mappedCount = mappings.filter(m => m.eat365ProductId).length;
  const unmappedCount = mappings.length - mappedCount;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <RouterLink href="/admin/pos">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to POS
            </Button>
          </RouterLink>
          <div>
            <h1 className="text-2xl font-semibold">Manual Product Mapping</h1>
            <p className="text-muted-foreground">
              Map your products to existing Eat365 products to avoid duplicates
            </p>
          </div>
        </div>
        <Button 
          onClick={handleSave}
          disabled={saveMappingsMutation.isPending}
        >
          <Save className="w-4 h-4 mr-2" />
          {saveMappingsMutation.isPending ? 'Saving...' : 'Save Mappings'}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold">{ourProducts.length}</div>
              <div className="text-sm text-muted-foreground">Our Products</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold">{eat365Products.length}</div>
              <div className="text-sm text-muted-foreground">Eat365 Products</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-green-600">{mappedCount}</div>
              <div className="text-sm text-muted-foreground">Mapped</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-amber-600">{unmappedCount}</div>
              <div className="text-sm text-muted-foreground">Unmapped</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Mapping Table */}
      <Card>
        <CardHeader>
          <CardTitle>Product Mappings</CardTitle>
          <CardDescription>
            For each of your products, select the corresponding Eat365 product if it already exists.
            Leave unmapped if you want to create a new product in Eat365.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {ourProducts.map((product: OurProduct) => {
              const currentMapping = mappings.find((m: ProductMapping) => m.ourProductId === product.id);
              const selectedEat365Product = eat365Products.find((p: Eat365Product) => p.id === currentMapping?.eat365ProductId);
              
              return (
                <div key={product.id} className="border rounded-lg p-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Our Product */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">Our Product</h3>
                        {product.eat365ProductId && (
                          <Badge variant="secondary" className="text-xs">
                            <Link className="w-3 h-3 mr-1" />
                            Mapped
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-3">
                        {product.imageUrl && (
                          <img 
                            src={product.imageUrl} 
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded border"
                          />
                        )}
                        <div className="flex-1">
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">SKU: {product.sku}</div>
                          <div className="text-sm text-muted-foreground">
                            Price: ${product.price} • Stock: {product.stockAvailable}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Mapping Control */}
                    <div className="space-y-3">
                      <h3 className="font-medium">Map to Eat365 Product</h3>
                      <Select
                        value={currentMapping?.eat365ProductId || "__none__"}
                        onValueChange={(value) => updateMapping(product.id, value === "__none__" ? null : value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select Eat365 product or leave unmapped" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">No mapping (create new)</SelectItem>
                          {eat365Products.map((eat365Product: Eat365Product) => (
                            <SelectItem key={eat365Product.id} value={eat365Product.id}>
                              <div className="flex flex-col">
                                <span>{eat365Product.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  SKU: {eat365Product.sku} • Price: ${eat365Product.price}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {selectedEat365Product && (
                        <div className="p-3 bg-muted rounded border">
                          <div className="font-medium text-sm">Mapped to:</div>
                          <div className="text-sm">{selectedEat365Product.name}</div>
                          <div className="text-xs text-muted-foreground">
                            SKU: {selectedEat365Product.sku} • Price: ${selectedEat365Product.price}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How Product Mapping Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium mt-0.5">1</div>
            <div>
              <div className="font-medium">Map Existing Products</div>
              <div className="text-sm text-muted-foreground">
                If a product already exists in Eat365, select it from the dropdown. This prevents duplicates.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium mt-0.5">2</div>
            <div>
              <div className="font-medium">Leave Unmapped for New Products</div>
              <div className="text-sm text-muted-foreground">
                If a product doesn't exist in Eat365, leave it unmapped. It will be created as new during sync.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium mt-0.5">3</div>
            <div>
              <div className="font-medium">Save and Sync</div>
              <div className="text-sm text-muted-foreground">
                After saving mappings, run the product sync to update mapped products and create new ones.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}