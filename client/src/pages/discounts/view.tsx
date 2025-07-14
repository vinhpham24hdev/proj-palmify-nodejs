import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { ArrowLeft, Edit, Copy, Calendar, Tag, Users, Package, Settings, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

  // Fetch related data for display
  const { data: products } = useQuery({
    queryKey: ["/api/products"],
  });

  const { data: collections } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: customers } = useQuery({
    queryKey: ["/api/customers"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!discount) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold mb-4">Discount not found</h1>
        <Button onClick={() => setLocation("/admin/discounts")}>
          Back to Discounts
        </Button>
      </div>
    );
  }

  const copyCode = () => {
    if (discount?.code) {
      navigator.clipboard.writeText(discount.code);
      toast({
        title: "Copied!",
        description: "Discount code copied to clipboard",
      });
    }
  };

  const getDiscountValue = (discount: Discount) => {
    if (!discount?.type || discount.value === null || discount.value === undefined) {
      return "Not set";
    }
    
    switch (discount.type) {
      case "percentage":
        return `${discount.value}%`;
      case "fixed_amount":
        return `$${discount.value}`;
      case "free_shipping":
        return "Free shipping";
      default:
        return `${discount.value}`;
    }
  };

  const getDiscountMethod = () => {
    return discount?.code ? "Discount code" : "Automatic discount";
  };

  const getAppliesTo = () => {
    if (discount?.appliesTo === "specific_products") return "Specific products";
    if (discount?.appliesTo === "specific_collections") return "Specific collections";
    return "All products";
  };

  const getCustomerEligibility = () => {
    if (discount?.customerEligibility === "specific_customers") return "Specific customers";
    if (discount?.customerEligibility === "customer_groups") return "Specific customer groups";
    return "All customers";
  };

  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  };

  const formatTime = (date: string | Date | null | undefined) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toTimeString().slice(0, 5);
  };

  const getStatusBadge = () => {
    if (!discount?.isActive) return <Badge variant="secondary">Inactive</Badge>;
    
    const now = new Date();
    const startsAt = discount.startsAt ? new Date(discount.startsAt) : null;
    const expiresAt = discount.expiresAt ? new Date(discount.expiresAt) : null;
    
    if (startsAt && now < startsAt) {
      return <Badge variant="outline">Scheduled</Badge>;
    }
    
    if (expiresAt && now > expiresAt) {
      return <Badge variant="secondary">Expired</Badge>;
    }
    
    return <Badge variant="default">Active</Badge>;
  };

  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setLocation("/admin/discounts")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{discount?.name || "Discount Details"}</h1>
          <div className="flex items-center gap-2 mt-1">
            {getStatusBadge()}
            {discount?.code && (
              <Badge variant="outline" className="cursor-pointer" onClick={copyCode}>
                <Copy className="h-3 w-3 mr-1" />
                {discount.code}
              </Badge>
            )}
          </div>
        </div>
        <Button 
          onClick={() => {
            if (!discount) return;
            
            // Map discount category to the correct edit path
            const categoryMapping = {
              'amount_off_products': 'amount-off-products',
              'buy_x_get_y': 'buy-x-get-y', 
              'amount_off_order': 'amount-off-order',
              'free_shipping': 'free-shipping'
            };
            
            const discountType = categoryMapping[discount.category] || 'amount-off-products';
            setLocation(`/admin/discounts/${discountType}/${discount.id}`);
          }}
          className="flex items-center gap-2"
        >
          <Edit className="h-4 w-4" />
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                General Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Method</Label>
                  <Input value={getDiscountMethod()} readOnly />
                </div>
                <div className="space-y-2">
                  <Label>Discount Code</Label>
                  <div className="flex gap-2">
                    <Input value={discount?.code || "No code"} readOnly className="flex-1" />
                    {discount?.code && (
                      <Button variant="outline" size="sm" onClick={copyCode}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={discount?.name || ""} readOnly />
              </div>
              
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={discount?.description || ""} readOnly className="min-h-[80px]" />
              </div>
            </CardContent>
          </Card>

          {/* Value */}
          <Card>
            <CardHeader>
              <CardTitle>Value</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Discount Type</Label>
                  <Input 
                    value={discount?.type === "percentage" ? "Percentage" : 
                           discount?.type === "fixed_amount" ? "Fixed Amount" : 
                           discount?.type === "free_shipping" ? "Free Shipping" : "Not set"} 
                    readOnly 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Discount Value</Label>
                  <Input value={getDiscountValue(discount)} readOnly />
                </div>
              </div>
              
              {discount?.maximumDiscountAmount && (
                <div className="space-y-2">
                  <Label>Maximum discount amount</Label>
                  <Input value={`$${discount.maximumDiscountAmount}`} readOnly />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Applies to */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Applies to
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Product selection</Label>
                <Input value={getAppliesTo()} readOnly />
              </div>
              
              {discount?.eligibleProductIds && discount.eligibleProductIds.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Products</Label>
                  <div className="text-sm text-muted-foreground">
                    {discount.eligibleProductIds.length} product(s) selected
                  </div>
                </div>
              )}
              
              {discount?.eligibleCollectionIds && discount.eligibleCollectionIds.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Collections</Label>
                  <div className="text-sm text-muted-foreground">
                    {discount.eligibleCollectionIds.length} collection(s) selected
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer eligibility */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Customer eligibility
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Customer eligibility</Label>
                <Input value={getCustomerEligibility()} readOnly />
              </div>
              
              {discount?.eligibleCustomerIds && discount.eligibleCustomerIds.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Customers</Label>
                  <div className="text-sm text-muted-foreground">
                    {discount.eligibleCustomerIds.length} customer(s) selected
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Minimum requirements */}
          <Card>
            <CardHeader>
              <CardTitle>Minimum requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Minimum requirements</Label>
                <Input 
                  value={discount?.minimumOrderAmount ? "Minimum purchase amount" : "No minimum"} 
                  readOnly 
                />
              </div>
              
              {discount?.minimumOrderAmount && (
                <div className="space-y-2">
                  <Label>Minimum purchase amount</Label>
                  <Input value={`$${discount.minimumOrderAmount}`} readOnly />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Usage limits */}
          <Card>
            <CardHeader>
              <CardTitle>Usage limits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total usage limit</Label>
                  <Input 
                    value={discount?.usageLimit ? discount.usageLimit.toString() : "Unlimited"} 
                    readOnly 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Usage per customer</Label>
                  <Input value="1" readOnly />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Combinations */}
          <Card>
            <CardHeader>
              <CardTitle>Combinations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Combine with product discounts</Label>
                  {discount?.combinable ? <Check className="h-4 w-4 text-green-600" /> : <X className="h-4 w-4 text-red-600" />}
                </div>
                <div className="flex items-center justify-between">
                  <Label>Combine with order discounts</Label>
                  {discount?.combinable ? <Check className="h-4 w-4 text-green-600" /> : <X className="h-4 w-4 text-red-600" />}
                </div>
                <div className="flex items-center justify-between">
                  <Label>Combine with shipping discounts</Label>
                  {discount?.combinable ? <Check className="h-4 w-4 text-green-600" /> : <X className="h-4 w-4 text-red-600" />}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Active dates
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start date</Label>
                  <Input value={formatDate(discount?.startsAt)} readOnly />
                </div>
                <div className="space-y-2">
                  <Label>Start time</Label>
                  <Input value={formatTime(discount?.startsAt)} readOnly />
                </div>
              </div>
              
              {discount?.expiresAt && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>End date</Label>
                    <Input value={formatDate(discount?.expiresAt)} readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label>End time</Label>
                    <Input value={formatTime(discount?.expiresAt)} readOnly />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type:</span>
                  <span>{discount?.type || "Not set"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Value:</span>
                  <span>{getDiscountValue(discount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  {getStatusBadge()}
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Used:</span>
                  <span>{discount?.usedCount || 0} times</span>
                </div>
              </div>
              
              <Separator />
              
              <div className="text-xs text-muted-foreground space-y-1">
                <div>Created: {discount?.createdAt ? new Date(discount.createdAt).toLocaleDateString() : "Unknown"}</div>
                <div>Updated: {discount?.updatedAt ? new Date(discount.updatedAt).toLocaleDateString() : "Unknown"}</div>
              </div>
            </CardContent>
          </Card>

          {/* Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold">{discount?.usedCount || 0}</div>
                <div className="text-sm text-muted-foreground">times used</div>
              </div>
              
              {discount?.usageLimit && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Usage</span>
                    <span>{discount.usedCount || 0} / {discount.usageLimit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min(((discount.usedCount || 0) / discount.usageLimit) * 100, 100)}%` 
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}