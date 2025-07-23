import * as cron from 'node-cron';
import { db } from '../db';
import { orders, orderItems, products, stripeSettings } from '@shared/schema';
import { eq, and, lt, isNotNull, sql } from 'drizzle-orm';
import Stripe from 'stripe';

// Import shared payment success processing
import { PaymentSuccessService } from '../services/paymentSuccessService';
import InventoryService from '../services/inventoryService';
import { paymentMethodsStorage } from '../storage/payments';

/**
 * Payment Timeout Job for Kubernetes deployment
 * Handles automatic cleanup of expired payment intents and inventory restoration
 */
export class PaymentTimeoutJob {
  private cronJob: cron.ScheduledTask | null = null;
  private isRunning: boolean = false;
  private cleanupInterval: number = 5; // minutes
  private instanceId: string;
  private lastCleanupTime: Date | null = null;
  private stripe: Stripe | null = null;

  constructor() {
    this.instanceId = `timeout-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    console.log(`🔄 Payment Timeout Job initialized (Instance: ${this.instanceId})`);
    this.initializeStripe();
  }

  /**
   * Initialize Stripe client from database settings
   */
  private async initializeStripe(): Promise<void> {
    try {
      console.log('🔍 Checking for Stripe configuration in database...');
      
      // Get Stripe configuration from stripe_settings table
      const stripeConfig = await db
        .select({
          secretKey: stripeSettings.secretKey,
          testMode: stripeSettings.testMode
        })
        .from(stripeSettings)
        .limit(1);

      console.log(`📊 Found ${stripeConfig.length} Stripe configuration records`);

      if (stripeConfig.length > 0 && stripeConfig[0].secretKey) {
        const secretKey = stripeConfig[0].secretKey;
        this.stripe = new Stripe(secretKey, {
          apiVersion: '2025-06-30.basil',
        });
        const mode = stripeConfig[0].testMode ? 'test' : 'live';
        console.log(`✅ Stripe client initialized for payment verification (${mode} mode)`);
      } else {
        console.log('⚠️  Stripe not configured in database - payment verification will be skipped');
        console.log('   To configure Stripe, add settings to stripe_settings table');
      }
    } catch (error) {
      if ((error as Error).message && (error as Error).message.includes('SSL')) {
        console.warn('⚠️  Could not initialize Stripe client - SSL connection issue with database');
        console.log('   This usually means the database requires SSL but connection is not configured for it');
        console.log('   Payment timeout job will continue without Stripe verification');
      } else {
        console.warn('⚠️  Could not initialize Stripe client (database connection issue):', (error as Error).message);
        console.log('   Payment timeout job will continue without Stripe verification');
      }
    }
  }

  /**
   * Start the timeout cleanup job
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️  Payment timeout job is already running');
      return;
    }

    // Schedule cleanup to run every 5 minutes
    this.cronJob = cron.schedule('*/5 * * * *', async () => {
      await this.executeCleanup();
    }, {
      timezone: 'UTC'
    });

    this.isRunning = true;
    console.log('✅ Payment timeout job started (every 5 minutes)');
    
    // Run initial cleanup after 10 seconds
    setTimeout(() => {
      this.executeCleanup();
    }, 10000);
  }

  /**
   * Stop the timeout cleanup job
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.destroy();
      this.cronJob = null;
    }
    this.isRunning = false;
    console.log('🛑 Payment timeout job stopped');
  }

  /**
   * Execute payment timeout cleanup with distributed locking
   */
  async executeCleanup(): Promise<{ processed: number; inventoryRestored: number }> {
    const startTime = Date.now();
    let ordersProcessed = 0;
    let totalInventoryRestored = 0;

    try {
      // Simple coordination to prevent overlapping runs
      const lockResult = await this.acquireDistributedLock();
      if (!lockResult) {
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
          finalTotal: orders.finalTotal,
          paymentIntentId: orders.paymentIntentId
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
        await this.releaseDistributedLock();
        return { processed: 0, inventoryRestored: 0 };
      }

      console.log(`🔍 Found ${timeoutOrders.length} orders pending timeout cleanup`);

      // Process each timeout order
      for (const order of timeoutOrders) {
        console.log(`⏰ Processing timeout for order ${order.orderNumber} (ID: ${order.id})`);
        
        // Verify payment status with Stripe before taking action
        const actualPaymentStatus = await this.verifyStripePaymentStatus(order.paymentIntentId);
        
        if (actualPaymentStatus === 'succeeded') {
          // Payment actually succeeded - use shared success processing
          await PaymentSuccessService.processSuccessfulPayment(order.id, order.paymentIntentId);
          console.log(`✅ Order ${order.orderNumber} payment succeeded - processed via shared service`);
          ordersProcessed++;
          continue;
        }
        
        if (actualPaymentStatus === 'processing' || actualPaymentStatus === 'requires_action') {
          // Payment still in progress - extend timeout
          console.log(`⏳ Order ${order.orderNumber} payment still processing - extending timeout`);
          continue;
        }
        
        // Payment failed, canceled, or abandoned - proceed with cleanup
        console.log(`💳 Stripe status: ${actualPaymentStatus} - proceeding with cleanup`);
        
        // Get order details including payment method to determine restoration method
        const orderDetails = await db
          .select({
            paymentMethodId: orders.paymentMethodId
          })
          .from(orders)
          .where(eq(orders.id, order.id))
          .limit(1);

        const paymentMethod = orderDetails.length > 0 && orderDetails[0].paymentMethodId ? 
          await paymentMethodsStorage.getPaymentMethod(orderDetails[0].paymentMethodId) : null;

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

        // Restore inventory based on payment method type
        if (items.length > 0) {
          const inventoryUpdates = items
            .filter(item => item.productId && item.quantity > 0)
            .map(item => ({
              productId: item.productId!,
              quantity: item.quantity,
              orderId: order.id,
              notes: `Payment timeout restoration: ${order.orderNumber}`
            }));

          if (inventoryUpdates.length > 0) {
            if (paymentMethod?.type === 'integration') {
              // For integration payments: move reserved back to available
              await InventoryService.moveReservedToAvailable(inventoryUpdates);
              console.log(`📦 Moved ${inventoryUpdates.length} reserved items back to available for integration payment order ${order.orderNumber}`);
            } else {
              // For manual payments: move reserved back to available (same as integration for timeout)
              await InventoryService.moveReservedToAvailable(inventoryUpdates);
              console.log(`📦 Moved ${inventoryUpdates.length} reserved items back to available for manual payment order ${order.orderNumber}`);
            }
            
            totalInventoryRestored += inventoryUpdates.reduce((sum, update) => sum + update.quantity, 0);
          }
        }

        // Update order status based on actual Stripe status
        const finalStatus = actualPaymentStatus === 'canceled' ? 'canceled' : 'payment_failed';
        await db
          .update(orders)
          .set({
            status: finalStatus
          })
          .where(eq(orders.id, order.id));

        ordersProcessed++;
        console.log(`❌ Order ${order.orderNumber} marked as ${finalStatus} (Stripe: ${actualPaymentStatus})`);
      }

      const duration = Date.now() - startTime;
      this.lastCleanupTime = new Date();
      
      console.log(`✅ Payment timeout cleanup completed in ${duration}ms:`);
      console.log(`   📈 Orders processed: ${ordersProcessed}`);
      console.log(`   📦 Inventory units restored: ${totalInventoryRestored}`);

      // Cleanup completed
      await this.releaseDistributedLock();

      return { processed: ordersProcessed, inventoryRestored: totalInventoryRestored };

    } catch (error) {
      console.error('❌ Error during payment timeout cleanup:', error);
      await this.releaseDistributedLock(); // Cleanup on error
      throw error;
    }
  }

  /**
   * Get pending payment timeouts for monitoring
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
          currency: orders.currency,
          paymentIntentId: orders.paymentIntentId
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
   * Get timeout statistics for monitoring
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
   * Manual cleanup trigger for testing
   */
  async triggerCleanup(): Promise<{ processed: number; inventoryRestored: number }> {
    console.log('🔧 Manual cleanup triggered');
    return await this.executeCleanup();
  }

  /**
   * Check if job is running
   */
  isJobRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Get job health information for monitoring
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

  /**
   * Simple in-memory distributed lock using process coordination
   * For production Kubernetes, use Redis or similar distributed lock service
   */
  private async acquireDistributedLock(): Promise<boolean> {
    // For now, use simple time-based coordination without database dependency
    // In Kubernetes, you can use leader election or Redis for true distributed locking
    const now = Date.now();
    
    // Check if enough time has passed since last cleanup (prevent overlap)
    if (this.lastCleanupTime) {
      const timeSinceLastCleanup = now - this.lastCleanupTime.getTime();
      if (timeSinceLastCleanup < 4 * 60 * 1000) { // Less than 4 minutes
        console.log('⏭️  Skipping cleanup - too soon since last cleanup');
        return false;
      }
    }
    
    return true; // Always acquire lock in single-instance mode
  }

  /**
   * Release distributed lock (no-op for in-memory coordination)
   */
  private async releaseDistributedLock(): Promise<void> {
    // No-op for in-memory coordination
    // In production, this would release Redis lock or similar
  }

  /**
   * Verify payment status with Stripe
   */
  private async verifyStripePaymentStatus(paymentIntentId: string | null): Promise<string> {
    if (!paymentIntentId || !this.stripe) {
      console.log('⚠️  No payment intent ID or Stripe not configured - skipping verification');
      return 'unknown';
    }

    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      console.log(`💳 Stripe status for ${paymentIntentId}: ${paymentIntent.status}`);
      return paymentIntent.status;
    } catch (error) {
      console.error(`❌ Error retrieving payment intent ${paymentIntentId}:`, error);
      return 'unknown';
    }
  }


}

// Export singleton instance
export const paymentTimeoutJob = new PaymentTimeoutJob();