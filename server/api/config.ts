import type { Express } from "express";

export function registerConfigRoutes(app: Express): void {
  // Supabase configuration endpoint for frontend
  app.get('/api/config/supabase', (req, res) => {
    const config = {
      url: process.env.SUPABASE_URL || '',
      anonKey: process.env.SUPABASE_ANON_KEY || ''
    };
    
    // Only return config if both values exist
    if (config.url && config.anonKey) {
      res.json(config);
    } else {
      res.status(404).json({ error: 'Supabase configuration not available' });
    }
  });

  // Health check endpoint for production debugging
  app.get("/api/health", async (req, res) => {
    const { supabaseAdmin } = await import('../supabase');
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      supabase: {
        url: !!process.env.SUPABASE_URL,
        anon_key: !!process.env.SUPABASE_ANON_KEY,
        service_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        admin_client: !!supabaseAdmin
      },
      env_vars: {
        url_length: process.env.SUPABASE_URL?.length || 0,
        service_key_length: process.env.SUPABASE_SERVICE_ROLE_KEY?.length || 0
      }
    });
  });
}