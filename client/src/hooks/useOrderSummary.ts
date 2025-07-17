import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface OrderSummaryData {
  isEmpty: boolean;
  currency: string;
  itemCount: number;
  items: Array<{
    id: number;
    cartId: number; // Explicit cart item ID for frontend operations
    productId: number;
    quantity: number;
    product: any;
    originalPrice: number;
    currentPrice: number;
    discount: number;
    subtotal: number;
    originalSubtotal: number;
  }>;
  breakdown: {
    totalItemsValue: number;
    productDiscount: number;
    buyXGetYDiscount: number;
    buyXGetYCode: string;
    promoDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingCost: number;
    taxAmount: number;
    finalTotal: number;
  };
  display: {
    totalItemsValue: string;
    productDiscount: string | null;
    buyXGetYDiscount: string | null;
    buyXGetYCode: string | null;
    promoDiscount: string | null;
    totalDiscount: string | null;
    subtotal: string;
    shippingCost: string;
    taxAmount: string | null;
    finalTotal: string;
  };
  shipping: {
    selectedMethod?: string;
    availableMethods: Array<{
      id: string;
      name: string;
      price: number;
      estimatedDays: string;
      type: string;
    }>;
    freeShippingThreshold: number;
    freeShippingProgress: number;
    amountForFreeShipping: string | null;
    qualifiesForFreeShipping: boolean;
  };
  promotions: Array<{
    code: string;
    discount: string;
    description: string;
  }>;
  validatedDiscounts?: {
    appliedDiscounts: Array<{
      id?: number;
      code: string;
      type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'buy_x_get_y';
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      productIds?: number[]; // Product IDs for amount_off_products discounts
      customerGetsProductIds?: number[]; // Product IDs for buy_x_get_y discounts
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }>;
  };
  checkout: {
    canProceed: boolean;
    requiresShipping: boolean;
    requiresPayment: boolean;
    orderTotal: number;
    itemCount: number;
  };
}

interface UseOrderSummaryOptions {
  customerId: string;
  marketId?: string | number;
  shippingMethodId?: number;
  promoCodes?: Array<{
    code: string;
    type: string;
    discount: number;
  }>;
  cartItems?: Array<{
    productId: number;
    quantity: number;
  }>;
  email?: string;
  enabled?: boolean;
}

export function useOrderSummary({
  customerId,
  marketId,
  shippingMethodId,
  promoCodes = [],
  cartItems,
  email,
  enabled = true
}: UseOrderSummaryOptions) {

  return useQuery<OrderSummaryData>({
    queryKey: ["/api/shop/order-summary", customerId, marketId, shippingMethodId, promoCodes, cartItems, email],
    queryFn: () => {
      // Build request payload with new API parameters
      const requestPayload = {
        marketId,
        shippingMethodId,
        promoCodes,
        email
      };
      
      // Use guest API for guest users
      if (customerId === "guest" && cartItems) {
        return apiRequest("/api/shop/calculate-price", "POST", {
          cartItems,
          ...requestPayload
        });
      }
      
      // Use authenticated API for logged-in users (customerId extracted from JWT)
      return apiRequest("/api/shop/order-summary", "POST", requestPayload);
    },
    enabled: enabled && !!customerId,
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false,
  });
}