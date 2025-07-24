import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, Download, Upload, Home, X, ChevronLeft, ChevronRight, AlertTriangle, Package, TrendingDown, ShoppingCart, Clock, Activity, Eye, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

type SortField = "name" | "sku" | "category" | "stockQuantity" | "created" | "updated";
type SortOrder = "asc" | "desc";

interface Product {
  id: number;
  name: string;
  sku: string;
  stockQuantity: number;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  imageUrl?: string;
  isActive: boolean;
  continueSelling: boolean;
}

interface InventoryItem {
  id: number;
  product: Product;
  unavailable: number;
  committed: number;
  available: number;
  onHand: number;
}

interface InventoryChange {
  id: number;
  productId: number;
  orderId?: number;
  changeType: string;
  reason: string;
  stockAvailableBefore: number;
  stockReservedBefore: number;
  stockSoldBefore: number;
  stockAvailableAfter: number;
  stockReservedAfter: number;
  stockSoldAfter: number;
  quantityChanged: number;
  adminUserId?: string;
  notes?: string;
  createdAt: string;
  product?: {
    name: string;
    sku?: string;
  };
}

export default function Inventory() {
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("__all__");
  const [selectedBrand, setSelectedBrand] = useState("__all__");
  const [selectedCollection, setSelectedCollection] = useState("__all__");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showFilters, setShowFilters] = useState(false);
  const [showSortPopover, setShowSortPopover] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  
  // Inventory specific state
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [quantities, setQuantities] = useState<Record<number, { available: number; onHand: number }>>({});
  const [showChangesLog, setShowChangesLog] = useState(false);
  const [selectedProductForHistory, setSelectedProductForHistory] = useState<number | null>(null);

  // Fetch products with filtering and pagination
  const { data: productsResponse = { products: [], total: 0, totalPages: 0 }, isLoading } = useQuery({
    queryKey: [
      "/api/products",
      {
        page: currentPage,
        limit: pageSize,
        search: searchQuery,
        category: selectedCategory !== "__all__" ? selectedCategory : undefined,
        brand: selectedBrand !== "__all__" ? selectedBrand : undefined,
        collection: selectedCollection !== "__all__" ? selectedCollection : undefined,
        sortBy: sortField,
        sortOrder
      }
    ],
    queryFn: () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        sortBy: sortField,
        sortOrder
      });
      
      if (searchQuery) params.set("search", searchQuery);
      if (selectedCategory !== "__all__") params.set("category", selectedCategory);
      if (selectedBrand !== "__all__") params.set("brand", selectedBrand);
      if (selectedCollection !== "__all__") params.set("collection", selectedCollection);
      
      return fetch(`/api/products?${params}`).then(res => res.json());
    },
    select: (data: { products: Product[], total: number, totalPages: number }) => data || { products: [], total: 0, totalPages: 0 }
  });

  const products = productsResponse.products || [];

  // Fetch filter options
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    select: (data: any[]) => data || []
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["/api/brands"],
    select: (data: any[]) => data || []
  });

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
    select: (data: any[]) => data || []
  });

  // Fetch recent inventory changes
  const { data: inventoryChanges = [], isError: inventoryChangesError } = useQuery({
    queryKey: ["/api/inventory-changes"],
    queryFn: async () => {
      const supabase = (await import("@/lib/supabase")).supabase;
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const response = await fetch("/api/inventory-changes?limit=50&sort=desc", {
        headers: token ? {
          'Authorization': `Bearer ${token}`,
        } : {}
      });
      if (!response.ok) {
        throw new Error('Failed to fetch inventory changes');
      }
      return response.json();
    },
    select: (data: InventoryChange[]) => Array.isArray(data) ? data : [],
    enabled: showChangesLog
  });

  // Fetch product-specific inventory history
  const { data: productHistory = [] } = useQuery({
    queryKey: ["/api/inventory/history", selectedProductForHistory],
    queryFn: async () => {
      if (!selectedProductForHistory) return [];
      const supabase = (await import("@/lib/supabase")).supabase;
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const response = await fetch(`/api/inventory/history/${selectedProductForHistory}?limit=20`, {
        headers: token ? {
          'Authorization': `Bearer ${token}`,
        } : {}
      });
      if (!response.ok) {
        throw new Error('Failed to fetch product history');
      }
      return response.json();
    },
    select: (data: InventoryChange[]) => Array.isArray(data) ? data : [],
    enabled: !!selectedProductForHistory
  });

  // Reset to first page helper
  const resetToFirstPage = () => {
    setCurrentPage(1);
  };

  // Filter change handlers that reset to first page
  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    resetToFirstPage();
  };

  const handleBrandChange = (value: string) => {
    setSelectedBrand(value);
    resetToFirstPage();
  };

  const handleCollectionChange = (value: string) => {
    setSelectedCollection(value);
    resetToFirstPage();
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    resetToFirstPage();
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    resetToFirstPage();
  };

  const handleSortChange = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field as SortField);
      setSortOrder("asc");
    }
    resetToFirstPage();
  };

  // Count active filters (excluding "__all__" values)
  const activeFiltersCount = [selectedCategory, selectedBrand, selectedCollection].filter(value => value && value !== "__all__").length;

  // Transform products into inventory items using new inventory fields
  const allInventoryItems: InventoryItem[] = products.map(product => ({
    id: product.id,
    product,
    unavailable: 0, // Could be calculated from failed orders
    committed: product.stockReserved || 0, // Reserved stock for pending orders
    available: product.stockAvailable || product.stockQuantity || 0,
    onHand: (product.stockAvailable || 0) + (product.stockReserved || 0)
  }));

  // Show all inventory items (no filtering)
  const inventoryItems = allInventoryItems;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(inventoryItems.map(item => item.id));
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

      <div className={`p-6 space-y-6 ${hasUnsavedChanges ? 'pt-16' : ''}`}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5" />
            <h1 className="text-2xl font-semibold">Inventory</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline"
              onClick={() => setShowChangesLog(!showChangesLog)}
            >
              <Activity className="w-4 h-4 mr-2" />
              {showChangesLog ? 'Hide Changes Log' : 'Show Changes Log'}
            </Button>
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




        {/* Search and Filter Controls */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search inventory..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="pl-10"
                  />
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="relative"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                      {activeFiltersCount}
                    </Badge>
                  )}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Select value={sortField} onValueChange={handleSortChange}>
                  <SelectTrigger className="w-[180px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Sort by Name</SelectItem>
                    <SelectItem value="sku">Sort by SKU</SelectItem>
                    <SelectItem value="stockQuantity">Sort by Stock</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                >
                  {sortOrder === "asc" ? "↑" : "↓"}
                </Button>
              </div>
            </div>
          </CardHeader>

          {/* Filter Panel */}
          {showFilters && (
            <div className="border-b border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-4">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Filters:</h4>
                  
                  {/* Page Size Selector */}
                  <div className="min-w-[120px]">
                    <Select value={pageSize.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Page size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 per page</SelectItem>
                        <SelectItem value="10">10 per page</SelectItem>
                        <SelectItem value="25">25 per page</SelectItem>
                        <SelectItem value="50">50 per page</SelectItem>
                        <SelectItem value="100">100 per page</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Category Filter */}
                  <div className="min-w-[140px]">
                    <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">All Categories</SelectItem>
                        {categories.map((category: any) => (
                          <SelectItem key={category.id} value={category.name}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Brand Filter */}
                  <div className="min-w-[120px]">
                    <Select value={selectedBrand} onValueChange={handleBrandChange}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Brand" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">All Brands</SelectItem>
                        {brands.map((brand: any) => (
                          <SelectItem key={brand.id} value={brand.id.toString()}>
                            {brand.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Collection Filter */}
                  <div className="min-w-[140px]">
                    <Select value={selectedCollection} onValueChange={handleCollectionChange}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Collection" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">All Collections</SelectItem>
                        {collections.map((collection: any) => (
                          <SelectItem key={collection.id} value={collection.name}>
                            {collection.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Clear Filters */}
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCategory("__all__");
                      setSelectedBrand("__all__");
                      setSelectedCollection("__all__");
                      resetToFirstPage();
                    }}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3 h-3 mr-1" />
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Inventory Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left p-4 w-12">
                      <Checkbox
                        checked={selectedItems.length === inventoryItems.length && inventoryItems.length > 0}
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
                    <th className="text-center p-4 font-medium">Available</th>
                    <th className="text-center p-4 font-medium">Out of Stock</th>
                    <th className="text-center p-4 font-medium">Reserved</th>
                    <th className="text-center p-4 font-medium">Sold</th>
                    <th className="text-center p-4 font-medium">Total Stock</th>
                    <th className="text-center p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center p-8 text-muted-foreground">
                        No inventory items found
                      </td>
                    </tr>
                  ) : (
                    inventoryItems.map((item) => (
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
                              <div className="flex items-center gap-2 mt-1">
                                {!item.product.isActive && (
                                  <Badge variant="secondary" className="text-xs">
                                    Inactive
                                  </Badge>
                                )}
                                {item.product.continueSelling && (
                                  <Badge variant="outline" className="text-xs text-blue-600 border-blue-600">
                                    Continue Selling
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {item.product.sku || "No SKU"}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <span className={`font-medium ${item.available < 0 ? 'text-red-600' : ''}`}>
                              {item.available}
                            </span>
                            {item.available < 0 && item.product.continueSelling && (
                              <Badge variant="outline" className="text-xs text-orange-600 border-orange-600">
                                Overselling
                              </Badge>
                            )}
                            {item.available <= 0 && !item.product.continueSelling && (
                              <Badge variant="outline" className="text-xs text-red-600 border-red-600">
                                Out of Stock
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`font-medium ${item.available < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                            {item.available < 0 ? Math.abs(item.available) : 0}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-orange-600 font-medium">{item.committed}</span>
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-green-600 font-medium">{item.product.stockSold || 0}</span>
                        </td>
                        <td className="p-4 text-center">
                          <span className="font-medium">{item.onHand}</span>
                        </td>
                        <td className="p-4 text-center">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedProductForHistory(item.id)}
                              >
                                <History className="w-4 h-4 mr-1" />
                                History
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                  <History className="w-5 h-5" />
                                  Inventory History: {item.product.name}
                                </DialogTitle>
                              </DialogHeader>
                              <div className="mt-4">
                                {selectedProductForHistory === item.id && (
                                  <div className="overflow-x-auto">
                                    <table className="w-full">
                                      <thead className="border-b bg-muted/30">
                                        <tr>
                                          <th className="text-left p-3 font-medium text-sm">Date & Time</th>
                                          <th className="text-left p-3 font-medium text-sm">Change Type</th>
                                          <th className="text-left p-3 font-medium text-sm">Reason</th>
                                          <th className="text-center p-3 font-medium text-sm">Qty Changed</th>
                                          <th className="text-center p-3 font-medium text-sm">Available</th>
                                          <th className="text-center p-3 font-medium text-sm">Reserved</th>
                                          <th className="text-center p-3 font-medium text-sm">Sold</th>
                                          <th className="text-left p-3 font-medium text-sm">Order</th>
                                          <th className="text-left p-3 font-medium text-sm">Notes</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {productHistory.length === 0 ? (
                                          <tr>
                                            <td colSpan={9} className="text-center p-6 text-muted-foreground">
                                              No inventory changes found for this product
                                            </td>
                                          </tr>
                                        ) : (
                                          productHistory.map((change) => (
                                            <tr key={change.id} className="border-b hover:bg-muted/30">
                                              <td className="p-3">
                                                <div className="text-xs">
                                                  <div className="font-medium">
                                                    {new Date(change.createdAt).toLocaleDateString()}
                                                  </div>
                                                  <div className="text-muted-foreground">
                                                    {new Date(change.createdAt).toLocaleTimeString()}
                                                  </div>
                                                </div>
                                              </td>
                                              <td className="p-3">
                                                <Badge 
                                                  variant={
                                                    change.changeType === 'reserve' ? 'secondary' :
                                                    change.changeType === 'release' ? 'outline' :
                                                    change.changeType === 'finalize' ? 'default' :
                                                    change.changeType === 'adjustment' ? 'destructive' : 'secondary'
                                                  }
                                                  className="text-xs"
                                                >
                                                  {change.changeType}
                                                </Badge>
                                              </td>
                                              <td className="p-3">
                                                <span className="text-xs">{change.reason}</span>
                                              </td>
                                              <td className="p-3 text-center">
                                                <span className={`font-medium text-xs ${
                                                  change.quantityChanged > 0 ? 'text-green-600' : 
                                                  change.quantityChanged < 0 ? 'text-red-600' : 
                                                  'text-muted-foreground'
                                                }`}>
                                                  {change.quantityChanged > 0 ? '+' : ''}{change.quantityChanged}
                                                </span>
                                              </td>
                                              <td className="p-3 text-center">
                                                <div className="text-xs">
                                                  <span className="text-muted-foreground">{change.stockAvailableBefore}</span>
                                                  <span className="mx-1">→</span>
                                                  <span className={`font-medium ${
                                                    change.stockAvailableAfter > change.stockAvailableBefore ? 'text-green-600' :
                                                    change.stockAvailableAfter < change.stockAvailableBefore ? 'text-red-600' :
                                                    ''
                                                  }`}>
                                                    {change.stockAvailableAfter}
                                                  </span>
                                                </div>
                                              </td>
                                              <td className="p-3 text-center">
                                                <div className="text-xs">
                                                  <span className="text-muted-foreground">{change.stockReservedBefore}</span>
                                                  <span className="mx-1">→</span>
                                                  <span className={`font-medium ${
                                                    change.stockReservedAfter > change.stockReservedBefore ? 'text-orange-600' :
                                                    change.stockReservedAfter < change.stockReservedBefore ? 'text-green-600' :
                                                    ''
                                                  }`}>
                                                    {change.stockReservedAfter}
                                                  </span>
                                                </div>
                                              </td>
                                              <td className="p-3 text-center">
                                                <div className="text-xs">
                                                  <span className="text-muted-foreground">{change.stockSoldBefore}</span>
                                                  <span className="mx-1">→</span>
                                                  <span className={`font-medium ${
                                                    change.stockSoldAfter > change.stockSoldBefore ? 'text-green-600' :
                                                    ''
                                                  }`}>
                                                    {change.stockSoldAfter}
                                                  </span>
                                                </div>
                                              </td>
                                              <td className="p-3">
                                                {change.orderId ? (
                                                  <span className="text-xs text-blue-600">
                                                    #{change.orderId}
                                                  </span>
                                                ) : (
                                                  <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                              </td>
                                              <td className="p-3">
                                                {change.notes ? (
                                                  <span className="text-xs">{change.notes}</span>
                                                ) : (
                                                  <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                              </td>
                                            </tr>
                                          ))
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Inventory Changes Log */}
        {showChangesLog && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Inventory Changes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b bg-muted/30">
                    <tr>
                      <th className="text-left p-4 font-medium">Date & Time</th>
                      <th className="text-left p-4 font-medium">Product</th>
                      <th className="text-left p-4 font-medium">Change Type</th>
                      <th className="text-left p-4 font-medium">Reason</th>
                      <th className="text-center p-4 font-medium">Quantity</th>
                      <th className="text-center p-4 font-medium">Available</th>
                      <th className="text-center p-4 font-medium">Reserved</th>
                      <th className="text-center p-4 font-medium">Sold</th>
                      <th className="text-left p-4 font-medium">Order</th>
                      <th className="text-left p-4 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryChanges.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="text-center p-8 text-muted-foreground">
                          No inventory changes found
                        </td>
                      </tr>
                    ) : (
                      inventoryChanges.map((change) => (
                        <tr key={change.id} className="border-b hover:bg-muted/30">
                          <td className="p-4">
                            <div className="text-sm">
                              <div className="font-medium">
                                {new Date(change.createdAt).toLocaleDateString()}
                              </div>
                              <div className="text-muted-foreground">
                                {new Date(change.createdAt).toLocaleTimeString()}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div>
                              <p className="font-medium">{change.product?.name || `Product #${change.productId}`}</p>
                              {change.product?.sku && (
                                <p className="text-sm text-muted-foreground">SKU: {change.product.sku}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <Badge 
                              variant={
                                change.changeType === 'reserve' ? 'secondary' :
                                change.changeType === 'release' ? 'outline' :
                                change.changeType === 'finalize' ? 'default' :
                                change.changeType === 'adjustment' ? 'destructive' : 'secondary'
                              }
                              className="text-xs"
                            >
                              {change.changeType}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <span className="text-sm">{change.reason}</span>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`font-medium ${
                              change.quantityChanged > 0 ? 'text-green-600' : 
                              change.quantityChanged < 0 ? 'text-red-600' : 
                              'text-muted-foreground'
                            }`}>
                              {change.quantityChanged > 0 ? '+' : ''}{change.quantityChanged}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <div className="text-sm">
                              <span className="text-muted-foreground">{change.stockAvailableBefore}</span>
                              <span className="mx-1">→</span>
                              <span className={`font-medium ${
                                change.stockAvailableAfter > change.stockAvailableBefore ? 'text-green-600' :
                                change.stockAvailableAfter < change.stockAvailableBefore ? 'text-red-600' :
                                ''
                              }`}>
                                {change.stockAvailableAfter}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <div className="text-sm">
                              <span className="text-muted-foreground">{change.stockReservedBefore}</span>
                              <span className="mx-1">→</span>
                              <span className={`font-medium ${
                                change.stockReservedAfter > change.stockReservedBefore ? 'text-orange-600' :
                                change.stockReservedAfter < change.stockReservedBefore ? 'text-green-600' :
                                ''
                              }`}>
                                {change.stockReservedAfter}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <div className="text-sm">
                              <span className="text-muted-foreground">{change.stockSoldBefore}</span>
                              <span className="mx-1">→</span>
                              <span className={`font-medium ${
                                change.stockSoldAfter > change.stockSoldBefore ? 'text-green-600' :
                                ''
                              }`}>
                                {change.stockSoldAfter}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            {change.orderId ? (
                              <span className="text-sm text-blue-600">
                                #{change.orderId}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-4">
                            {change.notes ? (
                              <span className="text-sm">{change.notes}</span>
                            ) : (
                              <span className="text-sm text-muted-foreground">-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pagination */}
        <Card>
          <CardContent className="flex items-center justify-between py-4">
            <div className="text-sm text-muted-foreground">
              Showing {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, productsResponse.total)} of {productsResponse.total} products
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {[...Array(Math.min(5, productsResponse.totalPages))].map((_, index) => {
                  const pageNumber = Math.max(1, currentPage - 2) + index;
                  if (pageNumber > productsResponse.totalPages) return null;
                  
                  return (
                    <Button
                      key={pageNumber}
                      variant={pageNumber === currentPage ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNumber)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNumber}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(productsResponse.totalPages, currentPage + 1))}
                disabled={currentPage === productsResponse.totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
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