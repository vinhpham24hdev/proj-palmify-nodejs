import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  EyeOff
} from "lucide-react";
import type { Discount } from "@shared/schema";

export default function DiscountsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showTypeModal, setShowTypeModal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: discounts = [], isLoading } = useQuery({
    queryKey: ["/api/discounts"],
  });

  const deleteDiscountMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/discounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Discount deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete discount",
        variant: "destructive",
      });
    },
  });

  const copyCodeMutation = useMutation({
    mutationFn: async (code: string) => {
      await navigator.clipboard.writeText(code);
    },
    onSuccess: () => {
      toast({
        title: "Copied",
        description: "Discount code copied to clipboard",
      });
    },
  });

  const toggleDiscountMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/discounts/${id}`, { isActive: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Discount status updated",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update discount",
        variant: "destructive",
      });
    },
  });

  const filteredDiscounts = discounts.filter((discount: Discount) => {
    const matchesSearch = 
      discount.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      discount.code.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeTab === "all") return matchesSearch;
    if (activeTab === "active") return matchesSearch && discount.isActive;
    if (activeTab === "inactive") return matchesSearch && !discount.isActive;
    if (activeTab === "expired") {
      const now = new Date();
      return matchesSearch && discount.expiresAt && new Date(discount.expiresAt) < now;
    }
    
    return matchesSearch;
  });

  const getDiscountIcon = (type: string) => {
    switch (type) {
      case "percentage":
        return <Percent className="h-4 w-4" />;
      case "fixed_amount":
        return <DollarSign className="h-4 w-4" />;
      case "free_shipping":
        return <Truck className="h-4 w-4" />;
      default:
        return <Percent className="h-4 w-4" />;
    }
  };

  const getDiscountValue = (discount: Discount) => {
    switch (discount.type) {
      case "percentage":
        return `${discount.value}%`;
      case "fixed_amount":
        return `$${Number(discount.value || 0).toFixed(2)}`;
      case "free_shipping":
        return "Free Shipping";
      default:
        return `${discount.value}`;
    }
  };

  const getStatusBadge = (discount: Discount) => {
    const now = new Date();
    
    if (!discount.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    
    if (discount.expiresAt && new Date(discount.expiresAt) < now) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    
    if (discount.startsAt && new Date(discount.startsAt) > now) {
      return <Badge variant="outline">Scheduled</Badge>;
    }
    
    if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
      return <Badge variant="destructive">Limit Reached</Badge>;
    }
    
    return <Badge variant="default">Active</Badge>;
  };

  const handleDeleteDiscount = (discount: Discount) => {
    if (confirm(`Are you sure you want to delete the discount "${discount.name}"?`)) {
      deleteDiscountMutation.mutate(discount.id);
    }
  };

  if (discounts.length === 0 && !isLoading) {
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

        <Card className="flex flex-col items-center justify-center py-16">
          <div className="text-center space-y-4">
            <div className="mx-auto w-24 h-24 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Manage discounts and promotions
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mt-2 max-w-md">
                Add discount codes and automatic discounts that apply at checkout.
                You can also use discounts with{" "}
                <span className="text-blue-600 dark:text-blue-400">compare at prices</span>.
              </p>
            </div>
            <Button className="mt-4" onClick={() => {
              console.log("Button clicked, setting modal to true");
              setShowTypeModal(true);
            }}>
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
        </Card>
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
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab}>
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
                  <TableHead>Discount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Uses</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDiscounts.map((discount: Discount) => (
                  <TableRow key={discount.id}>
                    <TableCell>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{discount.name}</span>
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
                        {getDiscountIcon(discount.type)}
                        <span className="capitalize">{discount.type.replace("_", " ")}</span>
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
                          <Link href={`/discounts/${discount.id}/edit`}>
                            <DropdownMenuItem>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                          </Link>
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
        </CardContent>
      </Card>

      <DiscountTypeModal 
        open={showTypeModal} 
        onOpenChange={setShowTypeModal} 
      />
      
      {/* Debug info */}
      {showTypeModal && (
        <div className="fixed top-4 right-4 bg-red-500 text-white p-2 rounded z-50">
          Modal should be open: {String(showTypeModal)}
        </div>
      )}
    </div>
  );
}