import * as cron from 'node-cron';
import { db } from '../db';
import { orders, orderItems, products, stripeSettings } from '@shared/schema';
import { eq, and, lt, isNotNull, sql } from 'drizzle-orm';
import Stripe from 'stripe';

// Import storage modules for success payment processing
import { ordersStorage } from '../storage/orders';
import { customersStorage } from '../storage/customers';  
import { discountsStorage } from '../storage/discounts';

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
      // Get Stripe configuration from stripe_settings table
      const stripeConfig = await db
        .select({
          secretKey: stripeSettings.secretKey,
          testMode: stripeSettings.testMode
        })
        .from(stripeSettings)
        .limit(1);

      if (stripeConfig.length > 0 && stripeConfig[0].secretKey) {
        const secretKey = stripeConfig[0].secretKey;
        this.stripe = new Stripe(secretKey, {
          apiVersion: '2025-06-30.basil',
        });
        const mode = stripeConfig[0].testMode ? 'test' : 'live';
        console.log(`✅ Stripe client initialized for payment verification (${mode} mode)`);
      } else {
        console.log('⚠️  Stripe not configured - payment verification will be skipped');
      }
    } catch (error) {
      console.warn('⚠️  Could not initialize Stripe client:', error);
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
          // Payment actually succeeded - execute full success flow like webhook
          await this.processSuccessfulPayment(order.id, order.paymentIntentId);
          console.log(`✅ Order ${order.orderNumber} payment succeeded - processed like webhook`);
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

  /**
   * Process successful payment - same logic as Stripe webhook
   */
  private async processSuccessfulPayment(orderId: number, paymentIntentId: string | null): Promise<void> {
    try {
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        console.error(`Order ${orderId} not found`);
        return;
      }

      // Update order status to paid (same as webhook)
      await ordersStorage.updateOrder(orderId, {
        status: 'paid',
        paymentIntentId: paymentIntentId,
        paidAt: new Date(),
      });

      // Extract customer email from shipping address
      const customerEmail = order.shippingAddress?.email;
      
      // Record discount usage for successful payment using enhanced order discount details
      if (customerEmail && order.appliedDiscounts && Array.isArray(order.appliedDiscounts)) {
        try {
          for (const discount of order.appliedDiscounts) {
            // Get discount ID by looking up the discount by code or name
            let discountId = discount.id;
            
            if (!discountId && (discount.code || discount.name)) {
              // Look up discount by code or name to get the ID
              const discountEntity = await discountsStorage.getDiscountByCode(discount.code || discount.name);
              if (!discountEntity) {
                // Try finding by name if code lookup failed
                const allDiscounts = await discountsStorage.getDiscounts();
                const foundDiscount = allDiscounts.find(d => d.name === (discount.code || discount.name));
                discountId = foundDiscount?.id;
              } else {
                discountId = discountEntity.id;
              }
            }
            
            if (discountId) {
              await discountsStorage.createDiscountUsage({
                discountId: discountId,
                customerEmail: customerEmail,
                orderId: orderId,
                discountAmount: discount.discountAmount,
                usedAt: new Date()
              });
              console.log(`📊 Recorded discount usage for discount ${discountId} (${discount.code || discount.name}) on order ${orderId} for customer ${customerEmail}`);
            } else {
              console.warn(`⚠️  Could not find discount ID for ${discount.code || discount.name} on order ${orderId}`);
            }
          }
        } catch (discountError) {
          console.error('❌ Error recording discount usage:', discountError);
        }
      } else if (customerEmail) {
        // Log for orders without any discount information
        console.log(`📊 Order ${orderId} has no applied discounts - customer: ${customerEmail}`);
      } else {
        console.warn(`⚠️  Order ${orderId} has no customer email in shipping address`);
      }

      // Update customer totalSpent and award reward points for completed order
      if (order.customerId) {
        try {
          // Use only finalTotal as requested - skip if null or empty
          if (order.finalTotal !== undefined && order.finalTotal !== null && order.finalTotal > 0) {
            const finalTotalAmount = parseFloat(order.finalTotal.toString());
            
            // Update customer's totalSpent
            const updatedCustomer = await customersStorage.updateCustomerTotalSpent(
              order.customerId, 
              finalTotalAmount
            );
            
            if (updatedCustomer) {
              console.log(`💰 Updated customer ${order.customerId} totalSpent by ${finalTotalAmount} (new total: ${updatedCustomer.totalSpent})`);
            } else {
              console.warn(`⚠️  Failed to update totalSpent for customer ${order.customerId}`);
            }

            // Award reward points (using dynamic import to avoid circular dependencies)
            try {
              const { RewardPointsService } = await import('../services/rewardPointsService');
              const rewardPointsService = new RewardPointsService();
              const pointsAwarded = await rewardPointsService.awardPointsForOrder(
                order.customerId, 
                orderId, 
                finalTotalAmount
              );
              if (pointsAwarded) {
                console.log(`🎁 Awarded reward points to customer ${order.customerId} for order ${orderId} (finalTotal: ${order.finalTotal})`);
              }
            } catch (rewardError) {
              console.warn(`⚠️  Could not award reward points for order ${orderId}:`, rewardError);
            }
          } else {
            console.log(`📊 No finalTotal found for order ${orderId} - skipping totalSpent update and reward points`);
          }
        } catch (error) {
          console.error('❌ Error updating customer totalSpent or awarding reward points:', error);
        }
      } else {
        console.log(`📊 No customer ID found for order ${orderId} - skipping totalSpent update and reward points`);
      }

      console.log(`✅ Payment successful processing completed for order ${orderId}`);
    } catch (error) {
      console.error(`❌ Error processing successful payment for order ${orderId}:`, error);
    }
  }
}

// Export singleton instance
export const paymentTimeoutJob = new PaymentTimeoutJob();