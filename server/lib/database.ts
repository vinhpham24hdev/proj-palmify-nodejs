import { nodeTimeoutService } from '../services/nodeTimeoutService';

/**
 * Node.js-based timeout service initialization
 * Suitable for Kubernetes deployments without database-level cron dependencies
 */

export async function initializeTimeoutService(): Promise<typeof nodeTimeoutService | null> {
  try {
    console.log('🚀 Initializing Node.js payment timeout service...');
    
    // Start the Node.js cron-based timeout service
    nodeTimeoutService.start();
    
    // Get initial statistics
    const stats = await nodeTimeoutService.getTimeoutStatistics();
    console.log(`📊 Timeout system ready - ${stats.pendingOrders} orders currently pending`);
    console.log('✅ Node.js payment timeout service ready');
    
    return nodeTimeoutService;
  } catch (error) {
    console.error('❌ Failed to initialize Node.js timeout service:', error);
    return null;
  }
}

export function getTimeoutService(): typeof nodeTimeoutService | null {
  return nodeTimeoutService.isServiceRunning() ? nodeTimeoutService : null;
}

/**
 * Execute timeout cleanup using Node.js service
 */
export async function executeTimeoutCleanup(): Promise<void> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Timeout service not initialized or not running');
  }
  
  await service.executeTimeoutCleanup();
}

/**
 * Get pending timeouts using Node.js service
 */
export async function getPendingTimeouts(): Promise<any[]> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Timeout service not initialized or not running');
  }
  
  return await service.getPendingTimeouts();
}