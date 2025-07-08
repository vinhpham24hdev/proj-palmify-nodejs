import { createPostgresTimeoutService, PostgresTimeoutService } from '../services/postgresTimeoutService';

/**
 * Database configuration and timeout service initialization
 * Handles both Supabase and self-hosted PostgreSQL setups
 */

let timeoutService: PostgresTimeoutService | null = null;

export function initializeTimeoutService(): PostgresTimeoutService | null {
  // Check if we're using Supabase (has SUPABASE_URL)
  if (process.env.SUPABASE_URL) {
    console.log('Using Supabase - timeout functions available via RPC');
    return null; // Use Supabase RPC calls directly
  }

  // Self-hosted PostgreSQL setup
  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL;
  
  if (!databaseUrl) {
    console.warn('No database URL found - timeout service not available');
    return null;
  }

  try {
    timeoutService = createPostgresTimeoutService(databaseUrl);
    console.log('PostgreSQL timeout service initialized for self-hosted database');
    return timeoutService;
  } catch (error) {
    console.error('Error initializing PostgreSQL timeout service:', error);
    return null;
  }
}

export function getTimeoutService(): PostgresTimeoutService | null {
  return timeoutService;
}

/**
 * Execute timeout cleanup - works with both Supabase and self-hosted
 */
export async function executeTimeoutCleanup(): Promise<void> {
  if (process.env.SUPABASE_URL) {
    // Use Supabase RPC
    const { supabaseAdmin } = await import('./supabase');
    const { error } = await supabaseAdmin.rpc('handle_payment_timeout_cleanup');
    if (error) {
      throw new Error(error.message);
    }
  } else {
    // Use direct PostgreSQL connection
    const service = getTimeoutService();
    if (!service) {
      throw new Error('Timeout service not initialized');
    }
    await service.executeTimeoutCleanup();
  }
}

/**
 * Get pending timeouts - works with both Supabase and self-hosted
 */
export async function getPendingTimeouts(): Promise<any[]> {
  if (process.env.SUPABASE_URL) {
    // Use Supabase RPC
    const { supabaseAdmin } = await import('./supabase');
    const { data, error } = await supabaseAdmin.rpc('get_pending_payment_timeouts');
    if (error) {
      throw new Error(error.message);
    }
    return data || [];
  } else {
    // Use direct PostgreSQL connection
    const service = getTimeoutService();
    if (!service) {
      throw new Error('Timeout service not initialized');
    }
    return await service.getPendingTimeouts();
  }
}