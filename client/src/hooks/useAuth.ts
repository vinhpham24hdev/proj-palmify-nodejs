import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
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
    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Auth session error:', error);
        setUser(null);
        setIsLoading(false);
        return;
      }

      if (session?.user) {
        // Get user profile with role
        supabase
          .from('profiles')
          .select('role, first_name, last_name, phone')
          .eq('id', session.user.id)
          .single()
          .then(({ data: profile, error: profileError }) => {
            if (profileError) {
              console.error('Profile fetch error:', profileError);
            }
            setUser({
              ...session.user,
              role: profile?.role || 'customer',
              firstName: profile?.first_name,
              lastName: profile?.last_name,
              phone: profile?.phone
            });
            setIsLoading(false);
          })
          .catch((err: any) => {
            console.error('Profile fetch failed:', err);
            setUser({
              ...session.user,
              role: 'customer'
            });
            setIsLoading(false);
          });
      } else {
        setUser(null);
        setIsLoading(false);
      }
    }).catch((err) => {
      console.error('Session fetch failed:', err);
      setUser(null);
      setIsLoading(false);
    });

    // Add timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      console.warn('Auth loading timeout reached, setting loading to false');
      setIsLoading(false);
    }, 5000);

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        try {
          if (session?.user) {
            // Get user profile with role
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('role, first_name, last_name, phone')
              .eq('id', session.user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error in auth state change:', profileError);
            }

            setUser({
              ...session.user,
              role: profile?.role || 'customer',
              firstName: profile?.first_name,
              lastName: profile?.last_name,
              phone: profile?.phone
            });
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error('Error in auth state change:', error);
          setUser(null);
        }
        setIsLoading(false);
        clearTimeout(timeoutId);
      }
    );

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}