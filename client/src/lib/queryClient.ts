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
  const { data: { session } } = await supabase.auth.getSession();
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
    ...(session?.access_token ? { "Authorization": `Bearer ${session.access_token}` } : {}),
  };

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  
  // Handle responses with no content (like 204 for DELETE operations)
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
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = {
        ...(session?.access_token ? { "Authorization": `Bearer ${session.access_token}` } : {}),
      };

      const url = queryKey[0] as string;
      console.log('Fetching:', url);
      
      const res = await fetch(url, {
        headers,
        credentials: "include",
      });

      console.log('Response status:', res.status, 'for', url);

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      const data = await res.json();
      console.log('Data received for', url, ':', data?.length ? `${data.length} items` : 'data');
      return data;
    } catch (error) {
      console.error('Query error for', queryKey[0], ':', error);
      throw error;
    }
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
