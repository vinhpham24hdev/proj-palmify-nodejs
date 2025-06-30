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
    const initializeAuth = async () => {
      try {
        // Get current Supabase session
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          // User is authenticated with Supabase, sync customer data
          const authenticatedCustomer = {
            id: session.user.id,
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Customer',
            email: session.user.email || '',
            role: 'customer'
          };
          
          // Update localStorage with correct customer ID
          localStorage.setItem("customer", JSON.stringify(authenticatedCustomer));
          setCustomer(authenticatedCustomer);
        } else {
          // No authenticated session, check for stored customer data
          const storedCustomer = localStorage.getItem("customer");
          if (storedCustomer) {
            try {
              setCustomer(JSON.parse(storedCustomer));
            } catch (error) {
              console.error("Error parsing stored customer:", error);
              localStorage.removeItem("customer");
            }
          }
        }
      } catch (error) {
        console.error("Error initializing auth:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const authenticatedCustomer = {
            id: session.user.id,
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Customer',
            email: session.user.email || '',
            role: 'customer'
          };
          localStorage.setItem("customer", JSON.stringify(authenticatedCustomer));
          setCustomer(authenticatedCustomer);
        } else if (event === 'SIGNED_OUT') {
          localStorage.removeItem("customer");
          setCustomer(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    try {
      setIsLoading(true);
      
      // Clear Supabase session
      const { error: supabaseError } = await supabase.auth.signOut();
      if (supabaseError) {
        console.error("Supabase logout error:", supabaseError);
      }

      // Call unified backend logout endpoint
      try {
        const response = await apiRequest("/api/auth/logout", "POST", {});
        console.log("Backend logout response:", response);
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