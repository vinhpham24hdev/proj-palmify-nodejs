import { createClient } from '@supabase/supabase-js'

// Frontend Supabase client - all authentication flows through backend API
// This client is only used for minimal frontend auth state management

// Get environment variables - optional for Docker deployments
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create client or fallback interface
let supabase: any;

if (supabaseUrl && supabaseAnonKey) {
  // Full Supabase client for development
  supabase = createClient(supabaseUrl, supabaseAnonKey);
  console.log('Frontend Supabase client initialized');
} else {
  // Minimal interface for Docker deployments without frontend env vars
  console.log('Frontend running without Supabase client - using backend API only');
  supabase = {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: null } }),
      getSession: () => Promise.resolve({ data: { session: null } }),
      signOut: () => Promise.resolve({ error: null })
    }
  };
}

export { supabase }