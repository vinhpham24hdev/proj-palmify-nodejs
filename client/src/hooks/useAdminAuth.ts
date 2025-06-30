import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function useAdminAuth() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          const adminUser = {
            id: session.user.id,
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Admin',
            email: session.user.email || '',
            role: session.user.user_metadata?.role || 'admin'
          };
          setUser(adminUser);
        }
      } catch (error) {
        console.error("Error initializing admin auth:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const adminUser = {
            id: session.user.id,
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Admin',
            email: session.user.email || '',
            role: session.user.user_metadata?.role || 'admin'
          };
          setUser(adminUser);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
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
          localStorage.clear();
          sessionStorage.clear();
          console.log("✅ Admin local storage cleaned up successfully");
        } catch (error) {
          console.error("Error cleaning localStorage:", error);
          // Even if localStorage cleanup fails, continue with logout
        }
      };

      // Clean up immediately before API calls
      cleanupLocalStorage();
      setUser(null);
      
      // Try Supabase logout (but don't block on errors)
      try {
        const { error: supabaseError } = await supabase.auth.signOut();
        if (supabaseError) {
          console.error("Supabase admin logout error:", supabaseError);
        } else {
          console.log("✅ Supabase admin logout successful");
        }
      } catch (error) {
        console.error("Supabase admin logout failed:", error);
        // Continue with logout process
      }

      // Try backend logout (but don't block on errors)
      try {
        const response = await apiRequest("/api/auth/logout", "POST", {});
        console.log("✅ Backend admin logout successful:", response);
      } catch (error) {
        console.error("Backend admin logout failed:", error);
        // Continue with logout process
      }

      // Show success message (admin is logged out regardless of API status)
      toast({
        title: "Logged Out",
        description: "Admin session ended successfully.",
      });

      // Redirect to admin login
      window.location.href = "/admin/login";
      
    } catch (error) {
      console.error("Critical admin logout error:", error);
      
      // ENSURE cleanup happens even in critical error scenarios
      try {
        localStorage.clear();
        sessionStorage.clear();
        setUser(null);
        console.log("🔧 Emergency admin cleanup completed");
      } catch (cleanupError) {
        console.error("Emergency admin cleanup failed:", cleanupError);
      }
      
      toast({
        title: "Logged Out", 
        description: "Admin logout completed with some errors, but you are now signed out.",
        variant: "destructive",
      });
      
      // Force redirect even on errors
      window.location.href = "/admin/login";
    } finally {
      setIsLoading(false);
    }
  };

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    logout,
  };
}