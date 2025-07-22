import * as cron from 'node-cron';
import { db } from '../db';
import { orders, orderItems, products } from '@shared/schema';
import { eq, and, lt, isNotNull, sql } from 'drizzle-orm';

/**
 * Node.js-based Payment Timeout Service for Kubernetes deployment
 * Replaces PostgreSQL pg_cron with Node.js cron jobs
 */
export class NodeTimeoutService {
  private cronJob: cron.ScheduledTask | null = null;
  private isRunning: boolean = false;
  private cleanupInterval: number = 5; // minutes
  private instanceId: string;
  private lastCleanupTime: Date | null = null;

  constructor() {
    this.instanceId = `timeout-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    console.log(`🔄 Node.js Payment Timeout Service initialized (Instance: ${this.instanceId})`);
  }

  /**
   * Start the timeout cleanup service
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️  Timeout service is already running');
      return;
    }

    // Schedule cleanup to run every 5 minutes
    this.cronJob = cron.schedule('*/5 * * * *', async () => {
      await this.executeTimeoutCleanup();
    }, {
      timezone: 'UTC'
    });

    this.isRunning = true;
    console.log('✅ Node.js payment timeout service started (every 5 minutes)');
    
    // Run initial cleanup
    setTimeout(() => {
      this.executeTimeoutCleanup();
    }, 10000); // Wait 10 seconds after startup
  }

  /**
   * Stop the timeout cleanup service
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.destroy();
      this.cronJob = null;
    }
    this.isRunning = false;
    console.log('🛑 Node.js payment timeout service stopped');
  }

  /**
   * Execute payment timeout cleanup using Drizzle ORM
   * Includes distributed lock to prevent multiple instances from running simultaneously
   */
  async executeTimeoutCleanup(): Promise<{ processed: number; inventoryRestored: number }> {
    const startTime = Date.now();
    let ordersProcessed = 0;
    let totalInventoryRestored = 0;

    try {
      // Simple distributed lock using database
      const lockResult = await this.acquireDistributedLock();
      if (!lockResult) {
        console.log('⏭️  Skipping cleanup - another instance is currently processing');
        return { processed: 0, inventoryRestored: 0 };
      }

      console.log(`🕐 Starting payment timeout cleanup (Instance: ${this.instanceId})...`);

      // Find orders that are pending and older than 15 minutes
      const timeoutThreshold = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago
      
      const timeoutOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerId: orders.customerId,
          createdAt: orders.createdAt,
          finalTotal: orders.finalTotal
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId),
            lt(orders.createdAt, timeoutThreshold)
          )
        );

      if (timeoutOrders.length === 0) {
        console.log('📊 No orders pending timeout cleanup');
        return { processed: 0, inventoryRestored: 0 };
      }

      console.log(`🔍 Found ${timeoutOrders.length} orders pending timeout cleanup`);

      // Process each timeout order
      for (const order of timeoutOrders) {
        console.log(`⏰ Processing timeout for order ${order.orderNumber} (ID: ${order.id})`);
        
        // Get order items for inventory restoration
        const items = await db
          .select({
            productId: orderItems.productId,
            quantity: orderItems.quantity
          })
          .from(orderItems)
          .where(
            and(
              eq(orderItems.orderId, order.id),
              isNotNull(orderItems.productId)
            )
          );

        // Restore inventory for each item
        for (const item of items) {
          if (item.productId && item.quantity > 0) {
            // Restore stock quantity
            // Use raw SQL for atomic inventory increment
            await db.execute(sql`
              UPDATE products 
              SET stock_quantity = COALESCE(stock_quantity, 0) + ${item.quantity}
              WHERE id = ${item.productId}
            `);

            console.log(`📦 Restored ${item.quantity} units for product ID ${item.productId}`);
            totalInventoryRestored += item.quantity;
          }
        }

        // Update order status to payment_failed
        await db
          .update(orders)
          .set({
            status: 'payment_failed',
            paymentFailedAt: new Date()
          })
          .where(eq(orders.id, order.id));

        ordersProcessed++;
        console.log(`❌ Order ${order.orderNumber} marked as payment_failed due to timeout`);
      }

      const duration = Date.now() - startTime;
      this.lastCleanupTime = new Date();
      
      console.log(`✅ Payment timeout cleanup completed in ${duration}ms:`);
      console.log(`   📈 Orders processed: ${ordersProcessed}`);
      console.log(`   📦 Inventory units restored: ${totalInventoryRestored}`);

      // Release the distributed lock
      await this.releaseDistributedLock();

      return { processed: ordersProcessed, inventoryRestored: totalInventoryRestored };

    } catch (error) {
      console.error('❌ Error during payment timeout cleanup:', error);
      await this.releaseDistributedLock(); // Ensure lock is released on error
      throw error;
    }
  }

  /**
   * Acquire distributed lock to prevent multiple instances from running cleanup simultaneously
   */
  private async acquireDistributedLock(): Promise<boolean> {
    try {
      // Use a simple database-based lock with 10-minute expiry
      const lockExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
      
      const result = await db.execute(sql`
        INSERT INTO system_settings (key, value, updated_at) 
        VALUES ('payment_timeout_lock', ${this.instanceId}, ${lockExpiry})
        ON CONFLICT (key) DO UPDATE SET 
          value = ${this.instanceId},
          updated_at = ${lockExpiry}
        WHERE system_settings.updated_at < NOW() OR system_settings.value = ${this.instanceId}
        RETURNING value
      `);

      return result.length > 0;
    } catch (error) {
      console.warn('⚠️  Could not acquire distributed lock, proceeding anyway:', error);
      return true; // Fail open for reliability
    }
  }

  /**
   * Release distributed lock
   */
  private async releaseDistributedLock(): Promise<void> {
    try {
      await db.execute(sql`
        DELETE FROM system_settings 
        WHERE key = 'payment_timeout_lock' AND value = ${this.instanceId}
      `);
    } catch (error) {
      console.warn('⚠️  Could not release distributed lock:', error);
    }
  }

  /**
   * Get pending payment timeouts
   */
  async getPendingTimeouts(): Promise<Array<{
    orderId: number;
    orderNumber: string;
    customerId: string | null;
    initiatedAt: string;
    minutesRemaining: number;
    finalTotal: string;
    currency: string;
    itemCount: number;
  }>> {
    try {
      const timeoutWindow = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago

      const pendingOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerId: orders.customerId,
          createdAt: orders.createdAt,
          finalTotal: orders.finalTotal,
          currency: orders.currency
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId),
            lt(orders.createdAt, timeoutWindow)
          )
        );

      const result = [];
      for (const order of pendingOrders) {
        // Calculate minutes remaining
        const createdTime = new Date(order.createdAt!).getTime();
        const currentTime = Date.now();
        const elapsedMinutes = (currentTime - createdTime) / (1000 * 60);
        const minutesRemaining = Math.max(0, 15 - elapsedMinutes);

        // Get item count
        const itemCountResult = await db
          .select({ count: sql<number>`count(*)` })
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        result.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerId: order.customerId,
          initiatedAt: order.createdAt!.toISOString(),
          minutesRemaining: Math.floor(minutesRemaining),
          finalTotal: order.finalTotal?.toString() || '0',
          currency: order.currency || 'HKD',
          itemCount: itemCountResult[0]?.count || 0
        });
      }

      return result;
    } catch (error) {
      console.error('❌ Error getting pending timeouts:', error);
      throw error;
    }
  }

  /**
   * Get timeout statistics
   */
  async getTimeoutStatistics(): Promise<{
    pendingOrders: number;
    totalPendingValue: string;
    avgMinutesRemaining: number;
    ordersDueSoon: number;
  }> {
    try {
      const pendingTimeouts = await this.getPendingTimeouts();
      
      const totalPendingValue = pendingTimeouts.reduce((sum, order) => {
        return sum + parseFloat(order.finalTotal || '0');
      }, 0);

      const avgMinutesRemaining = pendingTimeouts.length > 0
        ? pendingTimeouts.reduce((sum, order) => sum + order.minutesRemaining, 0) / pendingTimeouts.length
        : 0;

      const ordersDueSoon = pendingTimeouts.filter(order => order.minutesRemaining < 5).length;

      return {
        pendingOrders: pendingTimeouts.length,
        totalPendingValue: totalPendingValue.toFixed(2),
        avgMinutesRemaining: Math.round(avgMinutesRemaining * 100) / 100,
        ordersDueSoon
      };
    } catch (error) {
      console.error('❌ Error getting timeout statistics:', error);
      throw error;
    }
  }

  /**
   * Manual cleanup trigger (for testing)
   */
  async triggerCleanup(): Promise<{ processed: number; inventoryRestored: number }> {
    console.log('🔧 Manual cleanup triggered');
    return await this.executeTimeoutCleanup();
  }

  /**
   * Check if service is running
   */
  isServiceRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Get service health information
   */
  getHealthInfo(): {
    running: boolean;
    instanceId: string;
    lastCleanupTime: string | null;
    nextCleanupEstimate: string;
  } {
    const nextCleanup = new Date();
    nextCleanup.setMinutes(nextCleanup.getMinutes() + this.cleanupInterval);
    
    return {
      running: this.isRunning,
      instanceId: this.instanceId,
      lastCleanupTime: this.lastCleanupTime?.toISOString() || null,
      nextCleanupEstimate: nextCleanup.toISOString()
    };
  }
}

// Export singleton instance
export const nodeTimeoutService = new NodeTimeoutService();