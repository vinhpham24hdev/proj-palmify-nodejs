import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import DiscountTypeModal from "@/components/discounts/DiscountTypeModal";
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2,
  Percent,
  DollarSign,
  Truck,
  Copy,
  Eye,
  EyeOff,
  Gift,
  Receipt,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import type { Discount } from "@shared/schema";

export default function DiscountsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  // Debounce search term to avoid excessive API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data: discountsResponse, isLoading } = useQuery({
    queryKey: [
      `/api/discounts?page=${page}&limit=${pageSize}&search=${encodeURIComponent(debouncedSearchTerm)}&status=${activeTab}&sortBy=${sortBy}&sortOrder=${sortOrder}`
    ],
  });

  const discounts = discountsResponse?.discounts || [];
  const totalPages = discountsResponse?.totalPages || 1;
  const total = discountsResponse?.total || 0;

  const copyCodeMutation = useMutation({
    mutationFn: async (code: string) => {
      await navigator.clipboard.writeText(code);
    },
    onSuccess: () => {
      toast({
        title: "Code copied",
        description: "Discount code copied to clipboard",
      });
    },
  });

  const toggleDiscountMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest(`/api/discounts/${id}`, "PATCH", {
        isActive: !isActive,
      });
    },
    onSuccess: () => {
      // Invalidate all discount-related queries
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          return Array.isArray(query.queryKey) && 
                 query.queryKey.length > 0 && 
                 typeof query.queryKey[0] === 'string' && 
                 query.queryKey[0].includes('/api/discounts');
        }
      });
      toast({
        title: "Success",
        description: "Discount status updated",
      });
    },
  });

  const deleteDiscountMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/discounts/${id}`, "DELETE");
    },
    onSuccess: () => {
      // Invalidate all discount-related queries
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          return Array.isArray(query.queryKey) && 
                 query.queryKey.length > 0 && 
                 typeof query.queryKey[0] === 'string' && 
                 query.queryKey[0].includes('/api/discounts');
        }
      });
      toast({
        title: "Success",
        description: "Discount deleted successfully",
      });
    },
  });

  // Helper function to get edit URL based on discount category
  const getEditUrl = (discount: Discount) => {
    switch (discount.category) {
      case "amount_off_products":
        return `/admin/discounts/amount-off-products/${discount.id}`;
      case "buy_x_get_y":
        return `/admin/discounts/buy-x-get-y/${discount.id}`;
      case "amount_off_order":
        return `/admin/discounts/amount-off-order/${discount.id}`;
      case "free_shipping":
        return `/admin/discounts/free-shipping/${discount.id}`;
      default:
        return `/admin/discounts/${discount.id}`; // fallback to detail page
    }
  };

  // Reset page when filters change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleSearchChange = (search: string) => {
    setSearchTerm(search);
    setPage(1);
  };

  // Reset page when debounced search term changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchTerm]);

  const handleSortChange = (newSortBy: string) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const getDiscountIcon = (discount: Discount) => {
    const category = discount.category || getDiscountCategory(discount);
    switch (category) {
      case "amount_off_products":
        return <Percent className="h-4 w-4" />;
      case "buy_x_get_y":
        return <Gift className="h-4 w-4" />;
      case "amount_off_order":
        return <Receipt className="h-4 w-4" />;
      case "free_shipping":
        return <Truck className="h-4 w-4" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const getDiscountCategory = (discount: Discount) => {
    // Fallback logic for discounts without category field
    if (discount.type === "free_shipping") return "free_shipping";
    if (discount.appliesTo === "specific_products" || discount.appliesTo === "specific_collections") {
      return "amount_off_products";
    }
    return "amount_off_order";
  };

  const getDiscountTypeTitle = (discount: Discount) => {
    const category = discount.category || getDiscountCategory(discount);
    switch (category) {
      case "amount_off_products":
        return "Amount off products";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "amount_off_order":
        return "Amount off order";
      case "free_shipping":
        return "Free shipping";
      default:
        return "Amount off products";
    }
  };

  const getDiscountValue = (discount: Discount) => {
    if (discount.type === "free_shipping") {
      return "Free shipping";
    }
    
    if (discount.discountType === "percentage") {
      return `${Number(discount.value || 0).toFixed(0)}%`;
    } else {
      return `$${Number(discount.value || 0).toFixed(2)}`;
    }
  };

  const getStatusBadge = (discount: Discount) => {
    if (!discount.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    
    const now = new Date();
    const startsAt = discount.startsAt ? new Date(discount.startsAt) : null;
    const expiresAt = discount.expiresAt ? new Date(discount.expiresAt) : null;
    
    if (startsAt && startsAt > now) {
      return <Badge variant="outline">Scheduled</Badge>;
    }
    
    if (expiresAt && expiresAt < now) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    
    return <Badge variant="default">Active</Badge>;
  };

  const handleDeleteDiscount = (discount: Discount) => {
    if (confirm(`Are you sure you want to delete "${discount.name}"?`)) {
      deleteDiscountMutation.mutate(discount.id);
    }
  };

  // Show empty state when no discounts
  if (!isLoading && discounts.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Discounts</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Manage discount codes and promotions
            </p>
          </div>
          <Button onClick={() => setShowTypeModal(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create discount
          </Button>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="text-center max-w-md">
              <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                <Percent className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Create your first discount
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Add discount codes and automatic discounts that apply at checkout.
                You can also use discounts with{" "}
                <span className="text-blue-600 dark:text-blue-400">compare at prices</span>.
              </p>
              <Button onClick={() => setShowTypeModal(true)}>
                Create discount
              </Button>
            </div>
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Learn more about{" "}
                <a href="#" className="text-blue-600 dark:text-blue-400 hover:underline">
                  discounts
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        <DiscountTypeModal 
          open={showTypeModal} 
          onOpenChange={setShowTypeModal} 
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Discounts</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Manage discount codes and promotions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline">Export</Button>
          <Button onClick={() => setShowTypeModal(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create discount
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <CardTitle>All discounts</CardTitle>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search discounts..."
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="inactive">Inactive</TabsTrigger>
              <TabsTrigger value="expired">Expired</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
              <p className="mt-4 text-gray-600 dark:text-gray-300">Loading discounts...</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => handleSortChange('name')}
                  >
                    <div className="flex items-center gap-2">
                      Discount
                      {sortBy === 'name' && (
                        sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => handleSortChange('category')}
                  >
                    <div className="flex items-center gap-2">
                      Type
                      {sortBy === 'category' && (
                        sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Uses</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => handleSortChange('createdAt')}
                  >
                    <div className="flex items-center gap-2">
                      Created
                      {sortBy === 'createdAt' && (
                        sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {discounts.map((discount: Discount) => (
                  <TableRow key={discount.id}>
                    <TableCell>
                      <div>
                        <div className="flex items-center gap-2">
                          <span 
                            className="font-medium hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                            onClick={() => setLocation(getEditUrl(discount))}
                          >
                            {discount.name}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyCodeMutation.mutate(discount.code)}
                            className="h-6 px-2 text-xs"
                          >
                            <Copy className="h-3 w-3 mr-1" />
                            {discount.code}
                          </Button>
                        </div>
                        {discount.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                            {discount.description}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(discount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getDiscountIcon(discount)}
                        <span>{getDiscountTypeTitle(discount)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{getDiscountValue(discount)}</span>
                    </TableCell>
                    <TableCell>
                      <span>
                        {discount.usedCount || 0}
                        {discount.usageLimit && ` / ${discount.usageLimit}`}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-600 dark:text-gray-300">
                        {new Date(discount.createdAt || "").toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setLocation(getEditUrl(discount))}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => toggleDiscountMutation.mutate({ 
                              id: discount.id, 
                              isActive: discount.isActive 
                            })}
                          >
                            {discount.isActive ? (
                              <>
                                <EyeOff className="mr-2 h-4 w-4" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <Eye className="mr-2 h-4 w-4" />
                                Activate
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDeleteDiscount(discount)}
                            className="text-red-600 dark:text-red-400"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          
          {/* Pagination Controls */}
          {!isLoading && discounts.length > 0 && (
            <div className="border-t p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} discounts
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Items per page:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                      className="text-sm border rounded px-2 py-1 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1">
                    {(() => {
                      const pages = [];
                      const maxPages = Math.min(5, totalPages);
                      let startPage = Math.max(1, page - 2);
                      let endPage = Math.min(totalPages, startPage + maxPages - 1);
                      
                      // Adjust start if we're near the end
                      if (endPage - startPage < maxPages - 1) {
                        startPage = Math.max(1, endPage - maxPages + 1);
                      }
                      
                      for (let i = startPage; i <= endPage; i++) {
                        pages.push(
                          <Button
                            key={i}
                            variant={i === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => setPage(i)}
                            className="min-w-[32px] h-8"
                          >
                            {i}
                          </Button>
                        );
                      }
                      return pages;
                    })()}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <DiscountTypeModal 
        open={showTypeModal} 
        onOpenChange={setShowTypeModal} 
      />
    </div>
  );
}