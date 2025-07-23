import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface InventoryItem {
  id: number;
  name: string;
  sku: string;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  totalStock: number;
  imageUrl?: string;
  category?: string;
  price?: number;
}

interface InventoryChange {
  id: number;
  productId: number;
  changeType: string;
  quantityChanged: number;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  reason: string;
  notes?: string;
  adminId?: string;
  orderId?: number;
  createdAt: string;
  productName?: string;
}

interface InventoryAdjustment {
  productId: number;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  notes: string;
}

export default function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [adjustmentDialog, setAdjustmentDialog] = useState(false);
  const [historyDialog, setHistoryDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<InventoryItem | null>(null);
  const [adjustment, setAdjustment] = useState<InventoryAdjustment>({
    productId: 0,
    stockAvailable: 0,
    stockReserved: 0,
    stockSold: 0,
    notes: ""
  });

  // Fetch inventory summary
  const { data: inventory = [], isLoading: loadingInventory, refetch: refetchInventory } = useQuery({
    queryKey: ["/api/inventory/summary"],
    queryFn: () => apiRequest("/api/inventory/summary")
  });

  // Fetch inventory history for selected product
  const { data: history = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["/api/inventory/history", selectedProduct?.id],
    queryFn: () => selectedProduct ? apiRequest(`/api/inventory/history/${selectedProduct.id}`) : Promise.resolve([]),
    enabled: !!selectedProduct
  });

  // Filter inventory based on search and status
  const filteredInventory = inventory.filter((item: InventoryItem) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (statusFilter === "low-stock") return item.stockAvailable < 10;
    if (statusFilter === "out-of-stock") return item.stockAvailable === 0;
    if (statusFilter === "reserved") return item.stockReserved > 0;
    
    return true;
  });

  // Handle adjustment dialog open
  const openAdjustmentDialog = (product: InventoryItem) => {
    setSelectedProduct(product);
    setAdjustment({
      productId: product.id,
      stockAvailable: product.stockAvailable,
      stockReserved: product.stockReserved,
      stockSold: product.stockSold,
      notes: ""
    });
    setAdjustmentDialog(true);
  };

  // Handle inventory adjustment
  const handleAdjustment = async () => {
    try {
      await apiRequest("/api/inventory/adjust", {
        method: "POST",
        body: JSON.stringify(adjustment),
        headers: { "Content-Type": "application/json" }
      });
      
      toast({
        title: "Success",
        description: "Inventory adjusted successfully",
      });
      
      setAdjustmentDialog(false);
      refetchInventory();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to adjust inventory",
        variant: "destructive",
      });
    }
  };

  // Handle history dialog
  const openHistoryDialog = (product: InventoryItem) => {
    setSelectedProduct(product);
    setHistoryDialog(true);
  };

  // Get status badge for stock levels
  const getStatusBadge = (item: InventoryItem) => {
    if (item.stockAvailable === 0) {
      return <Badge variant="destructive">Out of Stock</Badge>;
    } else if (item.stockAvailable < 10) {
      return <Badge variant="secondary">Low Stock</Badge>;
    } else if (item.stockReserved > 0) {
      return <Badge variant="outline">Reserved</Badge>;
    } else {
      return <Badge variant="default">In Stock</Badge>;
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">Manage product stock levels and track inventory changes</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
            <p className="text-xs text-muted-foreground">Active products</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.filter((item: InventoryItem) => item.stockAvailable < 10).length}
            </div>
            <p className="text-xs text-muted-foreground">Below 10 units</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.filter((item: InventoryItem) => item.stockAvailable === 0).length}
            </div>
            <p className="text-xs text-muted-foreground">Need restocking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reserved Stock</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.reduce((sum: number, item: InventoryItem) => sum + item.stockReserved, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Reserved for orders</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <Input
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Products</SelectItem>
            <SelectItem value="low-stock">Low Stock</SelectItem>
            <SelectItem value="out-of-stock">Out of Stock</SelectItem>
            <SelectItem value="reserved">With Reservations</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="p-4 font-medium">Product</th>
                  <th className="p-4 font-medium">SKU</th>
                  <th className="p-4 font-medium">Available</th>
                  <th className="p-4 font-medium">Reserved</th>
                  <th className="p-4 font-medium">Sold</th>
                  <th className="p-4 font-medium">Total</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingInventory ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-muted-foreground">
                      Loading inventory...
                    </td>
                  </tr>
                ) : filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-muted-foreground">
                      No products found
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item: InventoryItem) => (
                    <tr key={item.id} className="border-b hover:bg-muted/50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-10 h-10 rounded object-cover"
                            />
                          )}
                          <div>
                            <div className="font-medium">{item.name}</div>
                            {item.category && (
                              <div className="text-sm text-muted-foreground">{item.category}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-mono text-sm">{item.sku || '-'}</td>
                      <td className="p-4">{item.stockAvailable}</td>
                      <td className="p-4">{item.stockReserved}</td>
                      <td className="p-4">{item.stockSold}</td>
                      <td className="p-4">{item.totalStock}</td>
                      <td className="p-4">{getStatusBadge(item)}</td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAdjustmentDialog(item)}
                          >
                            Adjust
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openHistoryDialog(item)}
                          >
                            History
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Adjustment Dialog */}
      <Dialog open={adjustmentDialog} onOpenChange={setAdjustmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Inventory</DialogTitle>
            <DialogDescription>
              Manually adjust inventory levels for {selectedProduct?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="available">Available Stock</Label>
                <Input
                  id="available"
                  type="number"
                  value={adjustment.stockAvailable}
                  onChange={(e) => setAdjustment(prev => ({ 
                    ...prev, 
                    stockAvailable: parseInt(e.target.value) || 0 
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="reserved">Reserved Stock</Label>
                <Input
                  id="reserved"
                  type="number"
                  value={adjustment.stockReserved}
                  onChange={(e) => setAdjustment(prev => ({ 
                    ...prev, 
                    stockReserved: parseInt(e.target.value) || 0 
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="sold">Sold Stock</Label>
                <Input
                  id="sold"
                  type="number"
                  value={adjustment.stockSold}
                  onChange={(e) => setAdjustment(prev => ({ 
                    ...prev, 
                    stockSold: parseInt(e.target.value) || 0 
                  }))}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Reason for adjustment..."
                value={adjustment.notes}
                onChange={(e) => setAdjustment(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustmentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdjustment}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyDialog} onOpenChange={setHistoryDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Inventory History</DialogTitle>
            <DialogDescription>
              Stock changes for {selectedProduct?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            {loadingHistory ? (
              <div className="p-4 text-center text-muted-foreground">
                Loading history...
              </div>
            ) : history.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                No inventory changes found
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((change: InventoryChange) => (
                  <div key={change.id} className="border rounded p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium capitalize">{change.changeType.replace('_', ' ')}</div>
                        <div className="text-sm text-muted-foreground">{change.reason}</div>
                        {change.notes && (
                          <div className="text-sm text-muted-foreground mt-1">{change.notes}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-sm">
                          Available: {change.stockAvailable} | 
                          Reserved: {change.stockReserved} | 
                          Sold: {change.stockSold}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(change.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}