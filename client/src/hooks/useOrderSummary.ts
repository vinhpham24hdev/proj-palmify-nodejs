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
  includeShipping?: boolean; // New parameter to control shipping calculation
}

export function useOrderSummary({
  customerId,
  country = "HK", 
  regionCode,
  shippingMethod,
  promoCodes = [],
  cartItems,
  enabled = true,
  includeShipping = true
}: UseOrderSummaryOptions) {
  
  // Normalize region code and country for consistent API calls
  const normalizedCountry = country || "HK";
  const normalizedRegionCode = regionCode || "";
  
  // Provide region fallback mapping if regionCode is missing
  const getRegionFallback = () => {
    if (normalizedRegionCode) return normalizedRegionCode;
    
    // Map country codes to default region names for market matching
    const countryToRegionMap: Record<string, string> = {
      'HK': 'Hong Kong',
      'MO': 'Macau',
      'GB': 'United Kingdom',
      'US': 'United States',
      'AU': 'Australia',
      'CA': 'Canada',
      'SG': 'Singapore',
      'JP': 'Japan'
    };
    
    return countryToRegionMap[normalizedCountry] || "";
  };

  return useQuery<OrderSummaryData>({
    queryKey: ["/api/shop/order-summary", customerId, normalizedCountry, normalizedRegionCode, shippingMethod, promoCodes, cartItems, includeShipping],
    queryFn: () => {
      // Only provide region fallback when shipping should be included
      const regionFallback = includeShipping ? getRegionFallback() : "";
      
      // Use guest API for guest users
      if (customerId === "guest" && cartItems) {
        return apiRequest("/api/shop/calculate-price", "POST", {
          cartItems,
          country: normalizedCountry,
          regionCode: includeShipping ? normalizedRegionCode : "",
          region: regionFallback,
          shippingMethod: includeShipping ? shippingMethod : "",
          promoCodes
        });
      }
      
      // Use authenticated API for logged-in users (customerId extracted from JWT)
      return apiRequest("/api/shop/order-summary", "POST", {
        country: normalizedCountry,
        regionCode: includeShipping ? normalizedRegionCode : "",
        region: regionFallback,
        shippingMethod: includeShipping ? shippingMethod : "",
        promoCodes
      });
    },
    enabled: enabled && !!customerId,
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false,
  });
}