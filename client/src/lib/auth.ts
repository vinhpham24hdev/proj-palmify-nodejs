import { supabase } from "./supabase";
import { toast } from "@/hooks/use-toast";

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  
  const headers: Record<string, string> = {};
  
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  
  return headers;
}

export function handleAuthError(error: any) {
  if (error.message?.includes('401')) {
    toast({
      title: "Authentication Required",
      description: "Please log in to access this feature",
      variant: "destructive"
    });
    // Redirect to login if needed
    window.location.href = '/admin/login';
  } else if (error.message?.includes('403')) {
    toast({
      title: "Access Denied",
      description: "You don't have permission to perform this action",
      variant: "destructive"
    });
  } else {
    toast({
      title: "Error",
      description: error.message || "An unexpected error occurred",
      variant: "destructive"
    });
  }
}

export async function checkAuthStatus(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  return !!session?.access_token;
}