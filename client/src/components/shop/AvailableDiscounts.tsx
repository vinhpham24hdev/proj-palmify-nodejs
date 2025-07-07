import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tag, Gift, Truck, ShoppingCart } from "lucide-react";

interface AutomaticDiscount {
  id: number;
  title: string;
  code?: string;
  category: string;
  type: string;
  value: number;
  discountAmount: number;
  description: string;
  qualifies: boolean;
  requirements?: string[];
}

interface AvailableDiscountsProps {
  onDiscountApplied?: () => void;
}

export function AvailableDiscounts({ onDiscountApplied }: AvailableDiscountsProps) {
  const [selectedDiscounts, setSelectedDiscounts] = useState<number[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available automatic discounts
  const { data: discountsData, isLoading } = useQuery({
    queryKey: ["/api/shop/available-discounts"],
    queryFn: () => apiRequest("/api/shop/available-discounts", "POST", {}),
  });

  const availableDiscounts: AutomaticDiscount[] = discountsData?.availableDiscounts || [];

  // Apply selected discounts mutation
  const applyDiscountsMutation = useMutation({
    mutationFn: (selectedDiscountIds: number[]) =>
      apiRequest("/api/shop/apply-discounts", "POST", {
        selectedDiscountIds,
        country: "HK", // Default to HK, could be made dynamic
      }),
    onSuccess: () => {
      // Invalidate cart-related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/shop/order-summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      
      toast({
        title: "Discounts Applied",
        description: `${selectedDiscounts.length} discount(s) have been applied to your order.`,
      });

      // Clear selections and notify parent
      setSelectedDiscounts([]);
      onDiscountApplied?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to apply discounts",
        variant: "destructive",
      });
    },
  });

  const handleDiscountToggle = (discountId: number, checked: boolean) => {
    if (checked) {
      setSelectedDiscounts(prev => [...prev, discountId]);
    } else {
      setSelectedDiscounts(prev => prev.filter(id => id !== discountId));
    }
  };

  const handleApplyDiscounts = () => {
    if (selectedDiscounts.length === 0) return;
    applyDiscountsMutation.mutate(selectedDiscounts);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'amount_off_products':
        return <Tag className="h-4 w-4" />;
      case 'amount_off_order':
        return <ShoppingCart className="h-4 w-4" />;
      case 'buy_x_get_y':
        return <Gift className="h-4 w-4" />;
      case 'free_shipping':
        return <Truck className="h-4 w-4" />;
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'amount_off_products':
        return 'bg-blue-100 text-blue-800';
      case 'amount_off_order':
        return 'bg-green-100 text-green-800';
      case 'buy_x_get_y':
        return 'bg-purple-100 text-purple-800';
      case 'free_shipping':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Available Discounts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-gray-500">
            Loading available discounts...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!availableDiscounts.length) {
    return null; // Don't show the card if no discounts are available
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gift className="h-5 w-5" />
          Available Discounts
        </CardTitle>
        <CardDescription>
          Select discounts to apply to your order
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {availableDiscounts.map((discount) => (
          <div
            key={discount.id}
            className={`p-4 border rounded-lg transition-colors ${
              selectedDiscounts.includes(discount.id)
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            } ${!discount.qualifies ? 'opacity-60' : ''}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={selectedDiscounts.includes(discount.id)}
                  onCheckedChange={(checked) =>
                    handleDiscountToggle(discount.id, !!checked)
                  }
                  disabled={!discount.qualifies}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{discount.title}</h4>
                    <Badge
                      variant="secondary"
                      className={`${getCategoryColor(discount.category)} text-xs`}
                    >
                      <span className="flex items-center gap-1">
                        {getCategoryIcon(discount.category)}
                        {discount.category.replace(/_/g, ' ')}
                      </span>
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {discount.description}
                  </p>
                  {discount.discountAmount > 0 && (
                    <p className="text-sm font-medium text-green-600">
                      Save HK${discount.discountAmount.toFixed(2)}
                    </p>
                  )}
                  {discount.requirements && discount.requirements.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 mb-1">Requirements:</p>
                      <ul className="text-xs text-gray-500 space-y-1">
                        {discount.requirements.map((req, index) => (
                          <li key={index} className="flex items-center gap-1">
                            <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                            {req}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!discount.qualifies && (
                    <p className="text-xs text-red-500 mt-2">
                      Does not qualify for current cart
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {selectedDiscounts.length > 0 && (
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                {selectedDiscounts.length} discount(s) selected
              </p>
              <Button
                onClick={handleApplyDiscounts}
                disabled={applyDiscountsMutation.isPending}
                size="sm"
              >
                {applyDiscountsMutation.isPending ? "Applying..." : "Apply Discounts"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}