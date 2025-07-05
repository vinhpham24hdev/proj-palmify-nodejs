import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, Download, Upload, Home, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Product {
  id: number;
  name: string;
  sku: string;
  stockQuantity: number;
  imageUrl?: string;
  isActive: boolean;
}

interface InventoryItem {
  id: number;
  product: Product;
  unavailable: number;
  committed: number;
  available: number;
  onHand: number;
}

export default function Inventory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [quantities, setQuantities] = useState<Record<number, { available: number; onHand: number }>>({});

  // Fetch all products for inventory (no pagination needed)
  const { data: productsResponse = { products: [] }, isLoading } = useQuery({
    queryKey: ["/api/products", { limit: 1000 }],
    queryFn: () => fetch("/api/products?limit=1000").then(res => res.json()),
    select: (data: { products: Product[] }) => data || { products: [] }
  });

  const products = productsResponse.products || [];

  // Transform products into inventory items
  const inventoryItems: InventoryItem[] = products.map(product => ({
    id: product.id,
    product,
    unavailable: 0, // This would come from orders/reservations
    committed: 0,   // This would come from pending orders
    available: quantities[product.id]?.available ?? product.stockQuantity,
    onHand: quantities[product.id]?.onHand ?? product.stockQuantity
  }));

  // Filter inventory items
  const filteredItems = inventoryItems.filter(item =>
    item.product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(filteredItems.map(item => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (itemId: number, checked: boolean) => {
    if (checked) {
      setSelectedItems([...selectedItems, itemId]);
    } else {
      setSelectedItems(selectedItems.filter(id => id !== itemId));
    }
  };

  const updateQuantity = (itemId: number, field: 'available' | 'onHand', value: number) => {
    setQuantities(prev => {
      const updatedQuantities = {
        ...prev,
        [itemId]: {
          ...prev[itemId],
          [field]: value
        }
      };
      
      // Check if there are any changes from original product values
      const hasChanges = products.some(product => {
        const productQuantities = updatedQuantities[product.id];
        if (!productQuantities) return false;
        return productQuantities.available !== product.stockQuantity || productQuantities.onHand !== product.stockQuantity;
      });
      
      setHasUnsavedChanges(hasChanges);
      return updatedQuantities;
    });
  };

  const saveChanges = async () => {
    // This would make API calls to update inventory
    console.log('Saving changes:', quantities);
    setHasUnsavedChanges(false);
  };

  const discardChanges = () => {
    setQuantities({});
    setHasUnsavedChanges(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <>
      {/* Unsaved Changes Bar */}
      {hasUnsavedChanges && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-gray-800 text-white px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
            <span className="font-medium">Unsaved changes</span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={discardChanges}
              className="text-white hover:bg-gray-700"
            >
              Discard
            </Button>
            <Button
              size="sm"
              onClick={saveChanges}
              className="bg-white text-gray-800 hover:bg-gray-100"
            >
              Save
            </Button>
          </div>
        </div>
      )}

      <div className={`space-y-6 ${hasUnsavedChanges ? 'pt-16' : ''}`}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5" />
            <h1 className="text-2xl font-semibold">Inventory</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
          </div>
        </div>

        {/* Search and Actions */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Searching all inventory"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Add filter
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm">Cancel</Button>
            <Button variant="ghost" size="sm">Save as</Button>
            <Button variant="ghost" size="sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </Button>
          </div>
        </div>

        {/* Inventory Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left p-4 w-12">
                      <Checkbox
                        checked={selectedItems.length === filteredItems.length && filteredItems.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="text-left p-4 font-medium">
                      <div className="flex items-center gap-1">
                        Product
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                        </svg>
                      </div>
                    </th>
                    <th className="text-left p-4 font-medium">SKU</th>
                    <th className="text-center p-4 font-medium">Unavailable</th>
                    <th className="text-center p-4 font-medium">Committed</th>
                    <th className="text-center p-4 font-medium">Available</th>
                    <th className="text-center p-4 font-medium">On hand</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center p-8 text-muted-foreground">
                        No inventory items found
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr key={item.id} className="border-b hover:bg-muted/30">
                        <td className="p-4">
                          <Checkbox
                            checked={selectedItems.includes(item.id)}
                            onCheckedChange={(checked) => handleSelectItem(item.id, checked as boolean)}
                          />
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            {item.product.imageUrl ? (
                              <img
                                src={item.product.imageUrl}
                                alt={item.product.name}
                                className="w-10 h-10 object-cover rounded"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                                <span className="text-muted-foreground text-xs">
                                  {item.product.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="font-medium">{item.product.name}</p>
                              {!item.product.isActive && (
                                <Badge variant="secondary" className="text-xs mt-1">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {item.product.sku || "No SKU"}
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-muted-foreground">{item.unavailable}</span>
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-muted-foreground">{item.committed}</span>
                        </td>
                        <td className="p-4 text-center">
                          <Input
                            type="number"
                            value={item.available}
                            onChange={(e) => updateQuantity(item.id, 'available', parseInt(e.target.value) || 0)}
                            className="w-20 h-8 text-center"
                            min="0"
                          />
                        </td>
                        <td className="p-4 text-center">
                          <Input
                            type="number"
                            value={item.onHand}
                            onChange={(e) => updateQuantity(item.id, 'onHand', parseInt(e.target.value) || 0)}
                            className="w-20 h-8 text-center"
                            min="0"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Footer Info */}
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Learn more about{" "}
            <a 
              href="#" 
              className="text-primary hover:underline"
              onClick={(e) => e.preventDefault()}
            >
              managing inventory
            </a>
          </p>
        </div>
      </div>
    </>
  );
}