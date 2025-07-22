import { createDrizzleTimeoutService, DrizzleTimeoutService } from '../services/drizzleTimeoutService';

/**
 * Drizzle-based timeout service initialization
 * Uses TypeScript/Drizzle ORM instead of raw SQL functions
 */

let timeoutService: DrizzleTimeoutService | null = null;

export async function initializeDrizzleTimeoutService(): Promise<DrizzleTimeoutService | null> {
  if (!process.env.DATABASE_URL) {
    console.warn('⚠️  No DATABASE_URL found - payment timeout service disabled');
    console.log('💡 Set DATABASE_URL=postgresql://user:password@host:port/database');
    return null;
  }

  try {
    console.log('🚀 Initializing Drizzle payment timeout service...');
    timeoutService = createDrizzleTimeoutService();
    await timeoutService.initialize();
    console.log('✅ Drizzle payment timeout service ready');
    return timeoutService;
  } catch (error) {
    console.error('❌ Failed to initialize Drizzle timeout service:', error);
    console.log('💡 Check your DATABASE_URL and ensure PostgreSQL is accessible');
    return null;
  }
}

export function getDrizzleTimeoutService(): DrizzleTimeoutService | null {
  return timeoutService;
}

/**
 * Execute timeout cleanup using Drizzle ORM
 */
export async function executeDrizzleTimeoutCleanup(): Promise<{
  ordersProcessed: number;
  totalInventoryRestored: number;
}> {
  const service = getDrizzleTimeoutService();
  if (!service) {
    throw new Error('Drizzle timeout service not initialized - check DATABASE_URL');
  }
  
  return await service.executeTimeoutCleanup();
}

/**
 * Get pending timeouts using Drizzle ORM
 */
export async function getDrizzlePendingTimeouts(): Promise<any[]> {
  const service = getDrizzleTimeoutService();
  if (!service) {
    throw new Error('Drizzle timeout service not initialized - check DATABASE_URL');
  }

  return await service.getPendingTimeouts();
}

/**
 * Get timeout statistics using Drizzle ORM
 */
export async function getDrizzleTimeoutStatistics(): Promise<{
  pendingOrders: number;
  totalPendingValue: string;
  avgMinutesRemaining: number;
  ordersDueSoon: number;
}> {
  const service = getDrizzleTimeoutService();
  if (!service) {
    throw new Error('Drizzle timeout service not initialized - check DATABASE_URL');
  }

  return await service.getTimeoutStatistics();
}