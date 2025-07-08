import { createPostgresTimeoutService, PostgresTimeoutService } from '../services/postgresTimeoutService';

/**
 * Direct PostgreSQL timeout service initialization
 * Works with any PostgreSQL 12+ database instance
 */

let timeoutService: PostgresTimeoutService | null = null;

export async function initializeTimeoutService(): Promise<PostgresTimeoutService | null> {
  // Get database URL from environment variables
  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL;
  
  if (!databaseUrl) {
    console.warn('⚠️  No DATABASE_URL found - payment timeout service disabled');
    console.log('💡 Set DATABASE_URL=postgresql://user:password@host:port/database');
    return null;
  }

  try {
    console.log('🚀 Initializing PostgreSQL payment timeout service...');
    timeoutService = createPostgresTimeoutService(databaseUrl);
    await timeoutService.initialize();
    console.log('✅ PostgreSQL payment timeout service ready');
    return timeoutService;
  } catch (error) {
    console.error('❌ Failed to initialize PostgreSQL timeout service:', error);
    console.log('💡 Check your DATABASE_URL and ensure PostgreSQL is accessible');
    return null;
  }
}

export function getTimeoutService(): PostgresTimeoutService | null {
  return timeoutService;
}

/**
 * Execute timeout cleanup using direct PostgreSQL connection
 */
export async function executeTimeoutCleanup(): Promise<void> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Timeout service not initialized - check DATABASE_URL');
  }
  
  await service.executeTimeoutCleanup();
}

/**
 * Get pending timeouts using direct PostgreSQL connection
 */
export async function getPendingTimeouts(): Promise<any[]> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Timeout service not initialized - check DATABASE_URL');
  }
  
  return await service.getPendingTimeouts();
}