import type { ParamsDictionary } from 'express-serve-static-core';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface SupabaseConfigModel {
  url: string;
  anonKey: string;
}

export interface HealthStatusModel {
  status: string;
  timestamp: string;
  database: {
    connected: boolean;
    provider: string;
  };
  supabase: {
    configured: boolean;
    adminClient: boolean;
  };
  services: {
    authentication: boolean;
    storage: boolean;
    payments: boolean;
  };
  environment: string;
}

export interface ConfigErrorResponse {
  error: string;
  message?: string;
}

// ==============================================
// GET /api/config/supabase - Get Supabase configuration (public)
// ==============================================

export interface GetSupabaseConfigParams extends ParamsDictionary {}
export interface GetSupabaseConfigRequestBody {}
export interface GetSupabaseConfigQuery {}
export type GetSupabaseConfigResponse = SupabaseConfigModel | ConfigErrorResponse;

// ==============================================
// GET /api/health - Get health status (public)
// ==============================================

export interface GetHealthParams extends ParamsDictionary {}
export interface GetHealthRequestBody {}
export interface GetHealthQuery {}
export type GetHealthResponse = HealthStatusModel | ConfigErrorResponse;