import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { ArrowLeft, Edit, Copy, Eye, EyeOff, Trash2, Calendar, Tag, Users, Package, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import type { Discount } from "@shared/schema";

export default function DiscountDetailPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: discount, isLoading } = useQuery<Discount>({
    queryKey: [`/api/discounts/${id}`],
    enabled: !!id,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-16">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading discount...</p>
        </div>
      </div>
    );
  }

  if (!discount) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-16">
          <p className="text-gray-600 dark:text-gray-300">Discount not found</p>
          <Button onClick={() => setLocation("/discounts")} className="mt-4">
            Back to discounts
          </Button>
        </div>
      </div>
    );
  }

  const copyCode = () => {
    if (!discount?.code) return;
    navigator.clipboard.writeText(discount.code);
    toast({
      title: "Copied!",
      description: `Discount code "${discount.code}" copied to clipboard`,
    });
  };

  const getStatusBadge = (discount: Discount) => {
    if (!discount) return <Badge variant="secondary">Unknown</Badge>;
    
    const now = new Date();
    const startsAt = discount.startsAt ? new Date(discount.startsAt) : null;
    const expiresAt = discount.expiresAt ? new Date(discount.expiresAt) : null;

    if (!discount.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }

    if (startsAt && now < startsAt) {
      return <Badge variant="outline">Scheduled</Badge>;
    }

    if (expiresAt && now > expiresAt) {
      return <Badge variant="destructive">Expired</Badge>;
    }

    if (discount.usageLimit && discount.usedCount && discount.usedCount >= discount.usageLimit) {
      return <Badge variant="destructive">Used Up</Badge>;
    }

    return <Badge variant="default">Active</Badge>;
  };

  const getDiscountValue = (discount: Discount) => {
    if (!discount || !discount.type || !discount.value) return "Unknown";
    
    if (discount.type === "percentage") {
      return `${discount.value}% off`;
    } else if (discount.type === "fixed_amount") {
      return `$${discount.value} off`;
    } else {
      return "Free shipping";
    }
  };

  const getAppliedProducts = () => {
    if (!discount.eligibleProductIds || discount.eligibleProductIds.length === 0) {
      return [];
    }
    return products.filter((product: any) => 
      discount.eligibleProductIds?.includes(product.id)
    );
  };

  const getAppliedCollections = () => {
    if (!discount.eligibleCollectionIds || discount.eligibleCollectionIds.length === 0) {
      return [];
    }
    return collections.filter((collection: any) => 
      discount.eligibleCollectionIds?.includes(collection.id)
    );
  };

  const getEligibleCustomers = () => {
    if (!discount.eligibleCustomerIds || discount.eligibleCustomerIds.length === 0) {
      return [];
    }
    return customers.filter((customer: any) => 
      discount.eligibleCustomerIds?.includes(customer.id)
    );
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/discounts")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to discounts
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{discount.name}</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              {discount.description || "No description provided"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(discount)}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation(`/discounts/${discount.id}/edit`)}
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Discount Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Discount Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Code</label>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-sm font-mono">
                      {discount?.code || "No code"}
                    </code>
                    <Button variant="ghost" size="sm" onClick={copyCode}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Type</label>
                  <p className="mt-1 capitalize">{discount.type?.replace("_", " ") || "Unknown"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Value</label>
                  <p className="mt-1 font-medium">{getDiscountValue(discount)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Usage</label>
                  <p className="mt-1">
                    {discount?.usedCount || 0}
                    {discount?.usageLimit && ` / ${discount.usageLimit}`}
                    {!discount?.usageLimit && " (unlimited)"}
                  </p>
                </div>
              </div>

              {discount?.minimumOrderAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Minimum Order Amount</label>
                  <p className="mt-1">${discount.minimumOrderAmount}</p>
                </div>
              )}

              {discount?.maximumDiscountAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Maximum Discount Amount</label>
                  <p className="mt-1">${discount.maximumDiscountAmount}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Date & Time */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Active Period
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Start Date</label>
                  <p className="mt-1">
                    {discount?.startsAt 
                      ? new Date(discount.startsAt).toLocaleString()
                      : "No start date"
                    }
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">End Date</label>
                  <p className="mt-1">
                    {discount?.expiresAt 
                      ? new Date(discount.expiresAt).toLocaleString()
                      : "No end date"
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Product/Collection Targeting */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Applies To
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Target</label>
                <p className="mt-1 capitalize">{discount?.appliesTo?.replace("_", " ") || "All products"}</p>
              </div>

              {getAppliedProducts().length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Selected Products</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {getAppliedProducts().map((product: any) => (
                      <Badge key={product.id} variant="outline">
                        {product.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {getAppliedCollections().length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Selected Collections</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {getAppliedCollections().map((collection: any) => (
                      <Badge key={collection.id} variant="outline">
                        {collection.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer Eligibility */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Customer Eligibility
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Eligibility</label>
                <p className="mt-1 capitalize">{discount?.customerEligibility?.replace("_", " ") || "All customers"}</p>
              </div>

              {getEligibleCustomers().length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Selected Customers</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {getEligibleCustomers().map((customer: any) => (
                      <Badge key={customer.id} variant="outline">
                        {customer.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {discount?.isFirstTimeCustomerOnly && (
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">First-time customers only</Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Active</span>
                <Badge variant={discount?.isActive ? "default" : "secondary"}>
                  {discount?.isActive ? "Yes" : "No"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Combinable</span>
                <Badge variant={discount?.combinable ? "default" : "secondary"}>
                  {discount?.combinable ? "Yes" : "No"}
                </Badge>
              </div>
              <Separator />
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Created</label>
                <p className="text-sm mt-1">
                  {discount?.createdAt 
                    ? new Date(discount.createdAt).toLocaleString()
                    : "Unknown"
                  }
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Last Updated</label>
                <p className="text-sm mt-1">
                  {discount?.updatedAt 
                    ? new Date(discount.updatedAt).toLocaleString()
                    : "Unknown"
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}