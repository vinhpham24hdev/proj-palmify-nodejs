import type { Express, Request, Response } from "express";
import {
  // Get Supabase configuration
  GetSupabaseConfigParams, GetSupabaseConfigResponse, GetSupabaseConfigRequestBody, GetSupabaseConfigQuery,
  // Get health status
  GetHealthParams, GetHealthResponse, GetHealthRequestBody, GetHealthQuery
} from '../../types/config';

export function registerConfigRoutes(app: Express): void {
  // Supabase configuration endpoint for frontend
  app.get<GetSupabaseConfigParams, GetSupabaseConfigResponse, GetSupabaseConfigRequestBody, GetSupabaseConfigQuery>('/api/config/supabase', (req: Request<GetSupabaseConfigParams, GetSupabaseConfigResponse, GetSupabaseConfigRequestBody, GetSupabaseConfigQuery>, res: Response<GetSupabaseConfigResponse>) => {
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
  app.get<GetHealthParams, GetHealthResponse, GetHealthRequestBody, GetHealthQuery>("/api/health", async (req: Request<GetHealthParams, GetHealthResponse, GetHealthRequestBody, GetHealthQuery>, res: Response<GetHealthResponse>) => {
    const { supabaseAdmin } = await import('../supabase');
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        provider: 'supabase'
      },
      supabase: {
        configured: !!process.env.SUPABASE_URL && !!process.env.SUPABASE_ANON_KEY,
        adminClient: !!supabaseAdmin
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