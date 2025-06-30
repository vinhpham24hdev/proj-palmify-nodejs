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
      
      // Clear Supabase session
      const { error: supabaseError } = await supabase.auth.signOut();
      if (supabaseError) {
        console.error("Supabase logout error:", supabaseError);
      }

      // Call backend admin logout endpoint
      try {
        await apiRequest("/api/auth/logout", "POST", {});
      } catch (error) {
        console.error("Backend admin logout error:", error);
      }

      // Clear all storage
      localStorage.clear();
      sessionStorage.clear();
      
      // Update state
      setUser(null);
      
      toast({
        title: "Logged Out",
        description: "Admin session ended successfully.",
      });

      // Redirect to admin login
      window.location.href = "/admin/login";
      
    } catch (error) {
      console.error("Admin logout error:", error);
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
    user,
    isAuthenticated: !!user,
    isLoading,
    logout,
  };
}