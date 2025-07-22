import { createClient } from '@supabase/supabase-js'

// Frontend Supabase client - configuration loaded from backend API
let supabase: any = null;

// Initialize Supabase client by fetching config from backend
async function initializeSupabase() {
  try {
    // Try to fetch configuration from backend
    const response = await fetch('/api/config/supabase');
    
    if (response.ok) {
      const config = await response.json();
      supabase = createClient(config.url, config.anonKey);
      console.log('Frontend Supabase client initialized from backend config');
      return supabase;
    } else {
      throw new Error('Backend Supabase config not available');
    }
  } catch (error) {
    console.log('Frontend running without Supabase client - using backend API only');
    // Create minimal interface for compatibility
    supabase = {
      auth: {
        onAuthStateChange: () => ({ data: { subscription: null } }),
        getSession: () => Promise.resolve({ data: { session: null } }),
        signOut: () => Promise.resolve({ error: null })
      }
    };
    return supabase;
  }
}

// Initialize immediately
const supabasePromise = initializeSupabase();

// Export the initialized client
export { supabase, supabasePromise }