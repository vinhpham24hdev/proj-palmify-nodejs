import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { X, Filter } from "lucide-react";
import type { Product } from "@shared/schema";

type SortField = "title" | "created" | "updated" | "inventory" | "type" | "error" | "brand";
type SortOrder = "asc" | "desc";

export default function ProductsListing() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [sortField, setSortField] = useState<SortField>("created");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [showSortPopover, setShowSortPopover] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<string>("__all__");
  const [selectedBrand, setSelectedBrand] = useState<string>("__all__");
  const [selectedCollection, setSelectedCollection] = useState<string>("__all__");
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Build query parameters for backend search and pagination
  const queryParams = new URLSearchParams({
    page: currentPage.toString(),
    limit: pageSize.toString(),
    search: searchQuery,
    category: selectedCategory === "__all__" ? "" : selectedCategory,
    brand: selectedBrand === "__all__" ? "" : selectedBrand,
    collection: selectedCollection === "__all__" ? "" : selectedCollection,
    sortBy: sortField,
    sortOrder: sortOrder
  });

  // Fetch products with server-side pagination and search
  const { data: paginatedData, isLoading } = useQuery({
    queryKey: ["/api/products", queryParams.toString()],
    queryFn: async () => {
      const response = await fetch(`/api/products?${queryParams.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }
      return response.json();
    }
  });

  const products = paginatedData?.products || [];
  const totalProducts = paginatedData?.total || 0;
  const totalPages = paginatedData?.totalPages || 1;

  // Fetch categories for filter
  const { data: categories } = useQuery({
    queryKey: ["/api/categories"],
  });

  // Fetch brands for filter
  const { data: brands } = useQuery({
    queryKey: ["/api/brands"],
  });

  // Fetch collections for filter
  const { data: collections } = useQuery({
    queryKey: ["/api/collections"],
  });
  
  // Reset to page 1 when filters change
  const resetToFirstPage = () => {
    setCurrentPage(1);
  };

  // Filter products by active tab (client-side since backend returns all active products)
  const filteredProducts = products?.filter(product => {
    switch (activeTab) {
      case "active":
        return product.isActive;
      case "draft":
        return !product.isActive;
      case "archived":
        return false; // We don't have an archived status yet
      default:
        return true; // "all" tab shows everything
    }
  });
  
  // Sort products
  const sortedProducts = filteredProducts ? [...filteredProducts].sort((a, b) => {
    switch (sortField) {
      case "title":
        return sortOrder === "asc" 
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      case "inventory":
        return sortOrder === "asc" 
          ? (a.stockQuantity || 0) - (b.stockQuantity || 0)
          : (b.stockQuantity || 0) - (a.stockQuantity || 0);
      case "type":
        const aType = a.category || "";
        const bType = b.category || "";
        return sortOrder === "asc" 
          ? aType.localeCompare(bType)
          : bType.localeCompare(aType);
      case "created":
        const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return sortOrder === "asc" ? aCreated - bCreated : bCreated - aCreated;
      case "updated":
        // Assuming there's no updatedAt field, fallback to createdAt
        const aUpdated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bUpdated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return sortOrder === "asc" ? aUpdated - bUpdated : bUpdated - aUpdated;
      default:
        return 0;
    }
  }) : [];
  
  // Toggle product selection
  const toggleProductSelection = (productId: number) => {
    setSelectedProducts(prev => 
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };
  
  // Select all visible products
  const selectAllProducts = () => {
    if (sortedProducts && sortedProducts.length > 0) {
      if (selectedProducts.length === sortedProducts.length) {
        setSelectedProducts([]);
      } else {
        setSelectedProducts(sortedProducts.map(p => p.id));
      }
    }
  };
  
  // Delete products mutation
  const deleteProductsMutation = useMutation({
    mutationFn: async (productIds: number[]) => {
      // Delete products one by one
      const deletePromises = productIds.map(id => 
        apiRequest("DELETE", `/api/products/${id}`)
      );
      await Promise.all(deletePromises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setSelectedProducts([]);
      setShowDeleteDialog(false);
      
      toast({
        title: "Products deleted",
        description: `${selectedProducts.length} product(s) have been deleted successfully`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete products: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Handle delete confirmation
  const handleDeleteProducts = () => {
    deleteProductsMutation.mutate(selectedProducts);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSelectedCategory("__all__");
    setSelectedBrand("__all__");
    setSelectedCollection("__all__");
    setSearchQuery("");
    resetToFirstPage();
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

  // Count active filters (excluding "__all__" values)
  const activeFiltersCount = [selectedCategory, selectedBrand, selectedCollection].filter(value => value && value !== "__all__").length;

  // Format price for display
  const formatPrice = (price: number) => {
    return `HK$ ${price.toFixed(2)}`;
  };

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      {/* Selection Header */}
      {selectedProducts.length > 0 ? (
        <div className="flex items-center justify-between gap-4 mb-6 p-4 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Checkbox 
                id="bulkSelect" 
                checked={true}
                onCheckedChange={() => setSelectedProducts([])}
              />
              <span className="text-sm font-medium">
                {selectedProducts.length} selected
              </span>
              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                Bulk edit
              </Button>
              <Button variant="outline" size="sm">
                Set as draft
              </Button>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zM12 13a1 1 0 110-2 1 1 0 010 2zM12 20a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-2" align="start">
                  <div className="space-y-1">
                    <Button variant="ghost" className="w-full justify-start text-sm">
                      <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                      </svg>
                      Archive products
                    </Button>
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-sm text-red-600"
                      onClick={() => setShowDeleteDialog(true)}
                    >
                      <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete products
                    </Button>
                    <div className="border-t my-1"></div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Include in sales channels</div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Exclude from sales channels</div>
                    <div className="border-t my-1"></div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Include in catalogs</div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Exclude from catalogs</div>
                    <div className="border-t my-1"></div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Add tags</div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Remove tags</div>
                    <div className="border-t my-1"></div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Add to collection(s)</div>
                    <div className="text-xs font-medium text-gray-500 px-2 py-1">Remove from collection(s)</div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-semibold">
            Products
          </h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="bg-white dark:bg-gray-800">
              Export
            </Button>
            <Button variant="outline" className="bg-white dark:bg-gray-800">
              Import
            </Button>
            <div className="relative">
              <Button variant="outline" className="bg-white dark:bg-gray-800">
                More actions
                <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </Button>
            </div>
            <Link href="/admin/products/create">
              <Button className="bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700">
                Add product
              </Button>
            </Link>
          </div>
        </div>
      )}
      
      <Card className="shadow-sm border-gray-200 dark:border-gray-700">
        <CardHeader className="px-6 py-0 border-b">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="bg-transparent border-b-0">
                <TabsTrigger 
                  value="all" 
                  className="data-[state=active]:border-b-2 data-[state=active]:border-gray-900 data-[state=active]:shadow-none rounded-none py-3 px-4 data-[state=active]:font-medium data-[state=active]:bg-transparent dark:data-[state=active]:border-gray-100"
                >
                  All
                </TabsTrigger>
                <TabsTrigger 
                  value="active" 
                  className="data-[state=active]:border-b-2 data-[state=active]:border-gray-900 data-[state=active]:shadow-none rounded-none py-3 px-4 data-[state=active]:font-medium data-[state=active]:bg-transparent dark:data-[state=active]:border-gray-100"
                >
                  Active
                </TabsTrigger>
                <TabsTrigger 
                  value="draft" 
                  className="data-[state=active]:border-b-2 data-[state=active]:border-gray-900 data-[state=active]:shadow-none rounded-none py-3 px-4 data-[state=active]:font-medium data-[state=active]:bg-transparent dark:data-[state=active]:border-gray-100"
                >
                  Draft
                </TabsTrigger>
                <TabsTrigger 
                  value="archived" 
                  className="data-[state=active]:border-b-2 data-[state=active]:border-gray-900 data-[state=active]:shadow-none rounded-none py-3 px-4 data-[state=active]:font-medium data-[state=active]:bg-transparent dark:data-[state=active]:border-gray-100"
                >
                  Archived
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center gap-2 pb-2">
              <Popover open={showSortPopover} onOpenChange={setShowSortPopover}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4">
                      <path d="M5.5 3C4.67157 3 4 3.67157 4 4.5C4 5.32843 4.67157 6 5.5 6C6.32843 6 7 5.32843 7 4.5C7 3.67157 6.32843 3 5.5 3ZM3 5C3.01671 5 3.03323 4.99918 3.04952 4.99758C3.28022 6.1399 4.28967 7 5.5 7C6.71033 7 7.71978 6.1399 7.95048 4.99758C7.96677 4.99918 7.98329 5 8 5H13.5C13.7761 5 14 4.77614 14 4.5C14 4.22386 13.7761 4 13.5 4H8C7.98329 4 7.96677 4.00082 7.95048 4.00242C7.71978 2.86009 6.71033 2 5.5 2C4.28967 2 3.28022 2.86009 3.04952 4.00242C3.03323 4.00082 3.01671 4 3 4H1.5C1.22386 4 1 4.22386 1 4.5C1 4.77614 1.22386 5 1.5 5H3ZM11.9505 10.9976C11.7198 12.1399 10.7103 13 9.5 13C8.28967 13 7.28022 12.1399 7.04952 10.9976C7.03323 10.9992 7.01671 11 7 11H1.5C1.22386 11 1 10.7761 1 10.5C1 10.2239 1.22386 10 1.5 10H7C7.01671 10 7.03323 10.0008 7.04952 10.0024C7.28022 8.8601 8.28967 8 9.5 8C10.7103 8 11.7198 8.8601 11.9505 10.0024C11.9668 10.0008 11.9833 10 12 10H13.5C13.7761 10 14 10.2239 14 10.5C14 10.7761 13.7761 11 13.5 11H12C11.9833 11 11.9668 10.9992 11.9505 10.9976ZM8 10.5C8 9.67157 8.67157 9 9.5 9C10.3284 9 11 9.67157 11 10.5C11 11.3284 10.3284 12 9.5 12C8.67157 12 8 11.3284 8 10.5Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path>
                    </svg>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[240px] p-0" align="end">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="text-sm font-medium">Sort by</h4>
                  </div>
                  <div className="p-2">
                    <RadioGroup value={sortField} onValueChange={(value) => setSortField(value as SortField)}>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="title" id="sort-title" />
                          <Label htmlFor="sort-title" className="text-sm">Product title</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="created" id="sort-created" />
                          <Label htmlFor="sort-created" className="text-sm">Created</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="updated" id="sort-updated" />
                          <Label htmlFor="sort-updated" className="text-sm">Updated</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="inventory" id="sort-inventory" />
                          <Label htmlFor="sort-inventory" className="text-sm">Inventory</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="type" id="sort-type" />
                          <Label htmlFor="sort-type" className="text-sm">Product type</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="error" id="sort-error" />
                          <Label htmlFor="sort-error" className="text-sm">Publishing error</Label>
                        </div>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="brand" id="sort-brand" />
                          <Label htmlFor="sort-brand" className="text-sm">Brand</Label>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>
                  <div className="p-2 border-t border-gray-200 dark:border-gray-700">
                    <div className="p-2">
                      <div 
                        className="flex items-center space-x-2 py-1 cursor-pointer"
                        onClick={() => setSortOrder("asc")}
                      >
                        <div className={`w-4 h-4 rounded-full border ${sortOrder === "asc" ? "border-primary bg-primary" : "border-gray-300"} flex items-center justify-center`}>
                          {sortOrder === "asc" && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span className="text-sm">Oldest first</span>
                      </div>
                      <div 
                        className="flex items-center space-x-2 py-1 cursor-pointer"
                        onClick={() => setSortOrder("desc")}
                      >
                        <div className={`w-4 h-4 rounded-full border ${sortOrder === "desc" ? "border-primary bg-primary" : "border-gray-300"} flex items-center justify-center`}>
                          {sortOrder === "desc" && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span className="text-sm">Newest first</span>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <svg className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <Input 
                    placeholder="Search products" 
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="pl-9 h-9 md:w-[180px] lg:w-[240px] rounded-md bg-white dark:bg-gray-800"
                  />
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowFilters(!showFilters)}
                  className="relative bg-white dark:bg-gray-800"
                >
                  <Filter className="h-4 w-4 mr-1" />
                  Filter
                  {activeFiltersCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {activeFiltersCount}
                    </span>
                  )}
                </Button>
              </div>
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
                <div className="min-w-[150px]">
                  <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">All Categories</SelectItem>
                      {categories && Array.isArray(categories) && (categories as any[]).map((category: any) => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Brand Filter */}
                <div className="min-w-[150px]">
                  <Select value={selectedBrand} onValueChange={handleBrandChange}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Brand" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">All Brands</SelectItem>
                      {brands && Array.isArray(brands) && (brands as any[]).map((brand: any) => (
                        <SelectItem key={brand.id} value={brand.id.toString()}>
                          {brand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Collection Filter */}
                <div className="min-w-[150px]">
                  <Select value={selectedCollection} onValueChange={handleCollectionChange}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Collection" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">All Collections</SelectItem>
                      {collections && Array.isArray(collections) && (collections as any[]).map((collection: any) => (
                        <SelectItem key={collection.id} value={collection.name}>
                          {collection.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Active Filter Tags */}
              {activeFiltersCount > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedCategory && selectedCategory !== "__all__" && (
                    <div className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-md text-sm">
                      Category: {selectedCategory}
                      <button 
                        onClick={() => setSelectedCategory("__all__")}
                        className="ml-1 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  {selectedBrand && selectedBrand !== "__all__" && (
                    <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded-md text-sm">
                      Brand: {selectedBrand}
                      <button 
                        onClick={() => setSelectedBrand("__all__")}
                        className="ml-1 hover:text-green-600 dark:hover:text-green-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  {selectedCollection && selectedCollection !== "__all__" && (
                    <div className="flex items-center gap-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-1 rounded-md text-sm">
                      Collection: {selectedCollection}
                      <button 
                        onClick={() => setSelectedCollection("__all__")}
                        className="ml-1 hover:text-purple-600 dark:hover:text-purple-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={clearAllFilters}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 h-7 px-2 text-xs"
                  >
                    Clear all
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                <th className="px-4 py-3 text-left">
                  <Checkbox 
                    id="selectAll" 
                    checked={Boolean(filteredProducts && filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length)}
                    onCheckedChange={selectAllProducts}
                  />
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Product
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Inventory
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Brand
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">
                  Channels
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <tr key={index} className="border-b border-gray-200 dark:border-gray-700">
                    <td className="px-4 py-4">
                      <Checkbox disabled />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-md" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-6 w-16" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-12" />
                    </td>
                  </tr>
                ))
              ) : filteredProducts && filteredProducts.length > 0 ? (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-4 py-4">
                      <Checkbox 
                        checked={selectedProducts.includes(product.id)}
                        onCheckedChange={() => toggleProductSelection(product.id)}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden border border-gray-200 dark:border-gray-600">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          )}
                        </div>
                        <div>
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <span className="font-medium text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer">
                              {product.name}
                            </span>
                          </Link>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        product.isActive 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' 
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {product.isActive ? 'Active' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {product.stockQuantity > 0 ? (
                        <span>{product.stockQuantity} in stock</span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400">0 in stock</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {(product as any).brand || '—'}
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {product.category || '—'}
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-gray-500 dark:text-gray-400">3</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center">
                    <div className="inline-flex flex-col items-center justify-center">
                      <div className="rounded-full bg-gray-100 dark:bg-gray-800 p-3 mb-4">
                        <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                      </div>
                      <h3 className="text-sm font-medium mb-1">No products found</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                        {searchQuery ? "Try a different search term" : "Start by adding your first product"}
                      </p>
                      <Link href="/admin/products/create">
                        <Button size="sm">
                          Add product
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {filteredProducts && filteredProducts.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalProducts)} of {totalProducts} products
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-8 h-8"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
                {totalPages > 5 && (
                  <>
                    <span className="text-gray-500">...</span>
                    <Button
                      variant={currentPage === totalPages ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(totalPages)}
                      className="w-8 h-8"
                    >
                      {totalPages}
                    </Button>
                  </>
                )}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete products</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedProducts.length} product{selectedProducts.length > 1 ? 's' : ''}? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProducts}
              disabled={deleteProductsMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteProductsMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}