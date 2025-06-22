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
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Get user profile with role
        supabase
          .from('profiles')
          .select('role, first_name, last_name, phone')
          .eq('id', session.user.id)
          .single()
          .then(({ data: profile }) => {
            setUser({
              ...session.user,
              role: profile?.role || 'customer',
              firstName: profile?.first_name,
              lastName: profile?.last_name,
              phone: profile?.phone
            });
          });
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          // Get user profile with role
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, first_name, last_name, phone')
            .eq('id', session.user.id)
            .single();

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
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}