import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface OrderSummaryData {
  isEmpty: boolean;
  currency: string;
  itemCount: number;
  items: Array<{
    id: number;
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
  country?: string;
  regionCode?: string;
  shippingMethod?: string;
  promoCodes?: Array<{
    code: string;
    type: string;
    discount: number;
  }>;
  cartItems?: Array<{
    productId: number;
    quantity: number;
  }>;
  enabled?: boolean;
}

export function useOrderSummary({
  customerId,
  country = "HK", 
  regionCode,
  shippingMethod,
  promoCodes = [],
  cartItems,
  enabled = true
}: UseOrderSummaryOptions) {
  return useQuery<OrderSummaryData>({
    queryKey: ["/api/shop/order-summary", customerId, country, regionCode, shippingMethod, promoCodes, cartItems],
    queryFn: () => {
      // Use guest API for guest users
      if (customerId === "guest" && cartItems) {
        return apiRequest("/api/shop/calculate-price", "POST", {
          cartItems,
          country,
          regionCode,
          shippingMethod,
          promoCodes
        });
      }
      
      // Use authenticated API for logged-in users (customerId extracted from JWT)
      return apiRequest("/api/shop/order-summary", "POST", {
        country,
        regionCode,
        shippingMethod,
        promoCodes
      });
    },
    enabled: enabled && !!customerId,
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false,
  });
}