import { useEffect, useState } from "react";
import { supabasePromise } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

interface AuthUser extends User {
  role?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let subscription: any = null;
    let timeoutId: NodeJS.Timeout;

    const initializeAuth = async () => {
      try {
        const supabase = await supabasePromise;
        
        // Get initial session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth session error:', error);
          setUser(null);
          setIsLoading(false);
          return;
        }

        if (session?.user) {
          console.log('Setting user from initial session:', session.user.id);
          setUser({
            ...session.user,
            role: session.user.user_metadata?.role || 'admin'
          });
        } else {
          setUser(null);
        }
        setIsLoading(false);

        // Listen for auth changes
        const { data: authSubscription } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('Auth state change:', event, session?.user?.id);
            try {
              if (event === 'SIGNED_OUT' || !session?.user) {
                console.log('User signed out or session invalid, clearing user state');
                setUser(null);
              } else if (session?.user) {
                console.log('Setting user from auth state change:', session.user.id);
                setUser({
                  ...session.user,
                  role: session.user.user_metadata?.role || 'admin'
                });
              }
            } catch (error) {
              console.error('Error in auth state change:', error);
              setUser(null);
            }
            setIsLoading(false);
            clearTimeout(timeoutId);
          }
        );

        subscription = authSubscription.subscription;

      } catch (error) {
        console.log('Auth: Supabase client not available, using backend API only');
        setUser(null);
        setIsLoading(false);
      }
    };

    // Add timeout to prevent infinite loading
    timeoutId = setTimeout(() => {
      console.warn('Auth loading timeout reached, setting loading to false');
      setIsLoading(false);
    }, 5000);

    initializeAuth();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
      clearTimeout(timeoutId);
    };
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}