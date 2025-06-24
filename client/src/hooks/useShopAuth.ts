import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Customer {
  id: string;
  name: string;
  email: string;
  role?: string;
}

export function useShopAuth() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Check for stored customer data on mount
    const storedCustomer = localStorage.getItem("customer");
    if (storedCustomer) {
      try {
        setCustomer(JSON.parse(storedCustomer));
      } catch (error) {
        console.error("Error parsing stored customer:", error);
        localStorage.removeItem("customer");
      }
    }
    setIsLoading(false);
  }, []);

  const logout = async () => {
    try {
      setIsLoading(true);
      
      // Clear Supabase session
      const { error: supabaseError } = await supabase.auth.signOut();
      if (supabaseError) {
        console.error("Supabase logout error:", supabaseError);
      }

      // Call backend logout endpoint if available
      try {
        await apiRequest("POST", "/api/shop/logout", {});
      } catch (error) {
        console.error("Backend logout error:", error);
        // Continue with logout even if backend call fails
      }

      // Clear all local storage
      localStorage.removeItem("customer");
      localStorage.removeItem("auth");
      localStorage.removeItem("guestCart"); // Clear guest cart on logout
      
      // Clear session storage
      sessionStorage.clear();
      
      // Update state
      setCustomer(null);
      
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });

      // Redirect to shop
      window.location.href = "/shop";
      
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Logout Error",
        description: "There was an issue logging out. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    customer,
    isAuthenticated: !!customer,
    isLoading,
    logout,
  };
}