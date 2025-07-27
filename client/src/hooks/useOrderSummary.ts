import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type {
  OrderSummaryData,
  UseOrderSummaryOptions
} from '../../types/orders';

// Hook return type for proper TypeScript inference
interface UseOrderSummaryResult {
  data: OrderSummaryData | undefined;
  isLoading: boolean;
  error: any;
}

export function useOrderSummary({
  customerId,
  cartItems,
  shippingMethodId,
  promoCodes = [],
  customerEmail,
}: UseOrderSummaryOptions): UseOrderSummaryResult {

  return useQuery<OrderSummaryData>({
    queryKey: ["/api/shop/order-summary", customerId, shippingMethodId, promoCodes, cartItems, customerEmail],
    queryFn: () => {
      // Build request payload with API parameters
      const requestPayload = {
        shippingMethodId,
        promoCodes,
        customerEmail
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
    enabled: !!customerId,
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false,
  });
}