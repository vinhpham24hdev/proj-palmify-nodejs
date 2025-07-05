import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { supabase } from "./supabase";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  url: string,
  method: string,
  data?: unknown | undefined,
): Promise<any> {
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
  };

  // Check if we're in admin context
  const isAdminContext = window.location.pathname.startsWith('/admin');
  
  // Only add auth headers for non-public endpoints (read-only GET requests from shop)
  const isPublicEndpoint = !isAdminContext && method === 'GET' && (
                          url.includes('/api/shop/products') || 
                          url.includes('/api/shop/categories') || 
                          url.includes('/api/banner-slides') ||
                          url.includes('/api/brands') ||
                          url.includes('/api/categories') ||
                          url.includes('/api/markets') ||
                          url.includes('/api/market-shipping-methods')) ||
                          url.includes('/api/shop/calculate-price');

  // Always add auth for admin context, admin endpoints, or write operations
  const isAdminEndpoint = isAdminContext ||
                         url.includes('/api/admin') ||
                         url.includes('/api/dashboard') ||
                         url.includes('/api/users') ||
                         url.includes('/api/customers') ||
                         url.includes('/api/referrals') ||
                         url.includes('/api/activities') ||
                         url.includes('/api/orders') ||
                         url.includes('/api/discounts') ||
                         url.includes('/api/payment-methods') ||
                         url.includes('/api/banner-slides') ||
                         url.includes('/api/membership-levels') ||
                         url.includes('/api/reward-points') ||
                         url.includes('/api/settings') ||
                         url.includes('/api/push-notifications') ||
                         (url.includes('/api/products') && !url.includes('/api/shop/products')) ||
                         (method !== 'GET' && (url.includes('/api/markets') || url.includes('/api/market-shipping-methods')));

  // Add auth headers for admin endpoints or non-public endpoints
  if (isAdminEndpoint || !isPublicEndpoint) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }
    } catch (error) {
      console.warn("Auth session unavailable:", error);
    }
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });

  await throwIfResNotOk(res);
  
  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return null;
  }
  
  return await res.json();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey[0] as string;
    
    const headers: Record<string, string> = {};

    // Check if this is a public endpoint
    const isPublicEndpoint = url.includes('/api/shop/products') || 
                            url.includes('/api/shop/categories') || 
                            url.includes('/api/banner-slides') ||
                            url.includes('/api/brands') ||
                            url.includes('/api/categories') ||
                            url.includes('/api/shop/calculate-price');

    // Always add auth for admin endpoints and authenticated shop endpoints
    const isAdminEndpoint = url.includes('/api/markets') || 
                           url.includes('/api/admin') ||
                           url.includes('/api/dashboard') ||
                           url.includes('/api/users') ||
                           url.includes('/api/customers') ||
                           url.includes('/api/shop/cart') ||
                           url.includes('/api/shop/order-summary') ||
                           (url.includes('/api/products') && !url.includes('/api/shop/products'));

    if (!isPublicEndpoint || isAdminEndpoint) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          headers["Authorization"] = `Bearer ${session.access_token}`;
        }
      } catch (error) {
        console.warn("Auth session unavailable for query:", error);
      }
    }

    const res = await fetch(url, {
      headers,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "returnNull" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
    mutations: {
      retry: false,
      onError: (error: any) => {
        // Only redirect to admin login for admin-specific endpoints
        if ((error.message?.includes('401') || error.message?.includes('403')) && 
            window.location.pathname.startsWith('/admin')) {
          window.location.href = '/admin/login';
        }
      },
    },
  },
});
