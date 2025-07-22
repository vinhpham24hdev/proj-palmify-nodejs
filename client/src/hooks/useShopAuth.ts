import { useState, useEffect } from "react";
import { supabasePromise } from "@/lib/supabase";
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
        const supabase = await supabasePromise;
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

    // Listen for auth state changes with async Supabase initialization
    let subscription: any = null;
    
    const setupAuthListener = async () => {
      try {
        const supabase = await supabasePromise;
        const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
          async (event: any, session: any) => {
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
        subscription = authSubscription;
      } catch (error) {
        console.log('Shop auth: Supabase client not available');
      }
    };

    setupAuthListener();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const logout = async () => {
    try {
      setIsLoading(true);
      
      // ALWAYS clean up ALL localStorage first - this ensures cleanup happens regardless of API errors
      const forceCleanupLocalStorage = () => {
        try {
          // Clear ALL possible authentication-related storage
          localStorage.clear();
          sessionStorage.clear();
          console.log("✅ ALL local storage cleaned up successfully");
        } catch (error) {
          console.error("Error cleaning localStorage:", error);
          // Even if localStorage cleanup fails, continue with logout
        }
      };

      // Clean up immediately before any API calls
      forceCleanupLocalStorage();
      setCustomer(null);
      
      // Force Supabase logout with local cleanup
      try {
        const supabase = await supabasePromise;
        const { error: supabaseError } = await supabase.auth.signOut({ scope: 'local' });
        if (supabaseError) {
          console.error("Supabase logout error:", supabaseError);
          // Force local sign out even if remote fails
          await supabase.auth.signOut({ scope: 'local' });
        } else {
          console.log("✅ Supabase logout successful");
        }
      } catch (error) {
        console.error("Supabase logout failed:", error);
        // Force local sign out as fallback
        try {
          const supabase = await supabasePromise;
          await supabase.auth.signOut({ scope: 'local' });
          console.log("✅ Supabase local logout completed");
        } catch (localError) {
          console.error("Even local signout failed:", localError);
        }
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

      // Force complete page reload to clear all application state
      console.log("🔄 Force reloading page to clear all state");
      window.location.replace("/shop");
      
    } catch (error) {
      console.error("Critical logout error:", error);
      
      // ENSURE cleanup happens even in critical error scenarios
      try {
        localStorage.clear();
        sessionStorage.clear();
        setCustomer(null);
        console.log("🔧 Emergency cleanup completed");
        
        // Force emergency signout from Supabase
        try {
          const supabase = await supabasePromise;
          await supabase.auth.signOut({ scope: 'local' });
        } catch (supabaseError) {
          console.log('Emergency signout: Supabase client not available');
        }
        console.log("🔧 Emergency Supabase local signout completed");
      } catch (cleanupError) {
        console.error("Emergency cleanup failed:", cleanupError);
      }

      // Force page reload even if everything fails
      window.location.replace("/shop");
      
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