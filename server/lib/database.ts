import { paymentTimeoutJob } from '../jobs/paymentTimeoutJob';

/**
 * Payment timeout job initialization for Kubernetes deployments
 * Uses Node.js cron jobs instead of database-level scheduling
 */

export async function initializeTimeoutService(): Promise<typeof paymentTimeoutJob | null> {
  try {
    console.log('🚀 Initializing payment timeout job...');
    
    // Start the payment timeout job
    paymentTimeoutJob.start();
    
    // Get initial statistics
    const stats = await paymentTimeoutJob.getTimeoutStatistics();
    console.log(`📊 Payment timeout system ready - ${stats.pendingOrders} orders currently pending`);
    console.log('✅ Payment timeout job ready');
    
    return paymentTimeoutJob;
  } catch (error) {
    console.error('❌ Failed to initialize payment timeout job:', error);
    return null;
  }
}

export function getTimeoutService(): typeof paymentTimeoutJob | null {
  return paymentTimeoutJob.isJobRunning() ? paymentTimeoutJob : null;
}

/**
 * Execute timeout cleanup using payment timeout job
 */
export async function executeTimeoutCleanup(): Promise<void> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Payment timeout job not initialized or not running');
  }
  
  await service.executeCleanup();
}

/**
 * Get pending timeouts using payment timeout job
 */
export async function getPendingTimeouts(): Promise<any[]> {
  const service = getTimeoutService();
  if (!service) {
    throw new Error('Payment timeout job not initialized or not running');
  }
  
  return await service.getPendingTimeouts();
}