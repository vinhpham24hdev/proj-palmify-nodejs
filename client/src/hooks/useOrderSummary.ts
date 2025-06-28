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
  regionId?: string;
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
  regionId,
  shippingMethod,
  promoCodes = [],
  cartItems,
  enabled = true
}: UseOrderSummaryOptions) {
  
  // Function to normalize region names for consistent API calls
  const normalizeRegionName = (regionName: string): string => {
    if (!regionName) return "";
    // Convert dash-separated region codes back to space-separated names
    // e.g., "hong-kong" -> "hong kong", "united-kingdom" -> "united kingdom"
    return regionName.toLowerCase().replace(/-/g, ' ');
  };

  // Normalize region code and country for consistent API calls
  const normalizedCountry = country || "HK";
  const normalizedRegionCode = normalizeRegionName(regionCode || "");
  const normalizedRegionId = regionId || "";
  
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
    queryKey: ["/api/shop/order-summary", customerId, normalizedCountry, normalizedRegionCode, normalizedRegionId, shippingMethod, promoCodes, cartItems],
    queryFn: () => {
      const regionFallback = getRegionFallback();
      
      // Build request payload with regionId support
      const requestPayload = {
        country: normalizedCountry,
        regionCode: normalizedRegionCode,
        region: regionFallback,
        ...(normalizedRegionId && { regionId: normalizedRegionId }), // Include regionId if provided
        shippingMethod,
        promoCodes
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