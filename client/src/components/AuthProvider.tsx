import { createContext, useContext, ReactNode } from "react";
import { useAuth as useSupabaseAuth } from "@/hooks/useAuth";
import { supabasePromise } from "@/lib/supabase";

interface User {
  id: string;
  email: string;
  role?: string;
  user_metadata?: any;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { user: supabaseUser, isLoading, isAuthenticated } = useSupabaseAuth();

  const logout = async () => {
    console.log('AuthProvider logout called');
    try {
      const supabase = await supabasePromise;
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Supabase signOut error:', error);
        // Even if signOut fails, clear local session storage
        console.log('Clearing local storage due to signOut error');
        localStorage.clear();
        sessionStorage.clear();
      } else {
        console.log('Supabase signOut successful');
      }
    } catch (error) {
      console.log('Logout: Supabase client not available, clearing local storage');
      localStorage.clear();
      sessionStorage.clear();
    }
  };

  const user = supabaseUser ? {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    role: supabaseUser.user_metadata?.role,
    user_metadata: supabaseUser.user_metadata
  } : null;

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}