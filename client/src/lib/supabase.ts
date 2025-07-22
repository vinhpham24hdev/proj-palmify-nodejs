import { createClient } from '@supabase/supabase-js'

// Get environment variables with fallback values for Docker deployment
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xcveowawyurxedgyfpni.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjdmVvd2F3eXVyeGVkZ3lmcG5pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA1OTM1NDAsImV4cCI6MjA2NjE2OTU0MH0.9AXCDH5zvzO7cYKAAWBUgNVqrLU16Bdvra7ZeJkuZA0'

console.log('Supabase config:', {
  url: supabaseUrl ? 'configured' : 'missing',
  key: supabaseAnonKey ? 'configured' : 'missing'
});

// Only log errors if both are missing (complete misconfiguration)
if (!supabaseUrl && !supabaseAnonKey) {
  console.error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured');
  console.log('Using fallback Supabase configuration for Docker deployment');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)