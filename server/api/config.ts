import type { Express, Request, Response } from "express";
import {
  GetSupabaseConfigResponse,
  GetHealthResponse
} from '../../types/config';

export function registerConfigRoutes(app: Express): void {
  // Supabase configuration endpoint for frontend
  app.get('/api/config/supabase', (req: Request, res: Response<GetSupabaseConfigResponse>) => {
    const config = {
      url: process.env.SUPABASE_URL || '',
      anonKey: process.env.SUPABASE_ANON_KEY || ''
    };
    
    // Only return config if both values exist
    if (config.url && config.anonKey) {
      res.json(config as GetSupabaseConfigResponse);
    } else {
      res.status(404).json({ error: 'Supabase configuration not available' } as GetSupabaseConfigResponse);
    }
  });

  // Health check endpoint for production debugging
  app.get("/api/health", async (req: Request, res: Response<GetHealthResponse>) => {
    const { getSupabaseAdmin } = await import('../supabase');
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        provider: 'supabase'
      },
      supabase: {
        configured: !!process.env.SUPABASE_URL && !!process.env.SUPABASE_ANON_KEY,
        adminClient: !!getSupabaseAdmin()
      },
      services: {
        authentication: !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        storage: !!process.env.SUPABASE_URL,
        payments: !!process.env.STRIPE_SECRET_KEY
      },
      environment: process.env.NODE_ENV || 'development'
    } as GetHealthResponse);
  });
}