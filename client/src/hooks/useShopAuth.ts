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
      
      // ALWAYS clean up localStorage first - this ensures cleanup happens regardless of API errors
      const cleanupLocalStorage = () => {
        try {
          localStorage.removeItem("customer");
          localStorage.removeItem("auth");
          localStorage.removeItem("guestCart");
          sessionStorage.clear();
          console.log("✅ Local storage cleaned up successfully");
        } catch (error) {
          console.error("Error cleaning localStorage:", error);
          // Even if localStorage cleanup fails, continue with logout
        }
      };

      // Clean up immediately before API calls
      cleanupLocalStorage();
      setCustomer(null);
      
      // Try Supabase logout (but don't block on errors)
      try {
        const { error: supabaseError } = await supabase.auth.signOut();
        if (supabaseError) {
          console.error("Supabase logout error:", supabaseError);
        } else {
          console.log("✅ Supabase logout successful");
        }
      } catch (error) {
        console.error("Supabase logout failed:", error);
        // Continue with logout process
      }

      // Try backend logout (but don't block on errors)
      try {
        const response = await apiRequest("/api/auth/logout", "POST", {});
        console.log("✅ Backend logout successful:", response);
      } catch (error) {
        console.error("Backend logout failed:", error);
        // Continue with logout process
      }

      // Show success message (user is logged out regardless of API status)
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });

      // Redirect to shop
      window.location.href = "/shop";
      
    } catch (error) {
      console.error("Critical logout error:", error);
      
      // ENSURE cleanup happens even in critical error scenarios
      try {
        localStorage.removeItem("customer");
        localStorage.removeItem("auth");
        localStorage.removeItem("guestCart");
        sessionStorage.clear();
        setCustomer(null);
        console.log("🔧 Emergency cleanup completed");
      } catch (cleanupError) {
        console.error("Emergency cleanup failed:", cleanupError);
      }
      
      toast({
        title: "Logged Out", 
        description: "Logout completed with some errors, but you are now signed out.",
        variant: "destructive",
      });
      
      // Force redirect even on errors
      window.location.href = "/shop";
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