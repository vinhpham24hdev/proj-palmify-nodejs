import { db } from '../db';
import { orders, orderItems, products } from '@shared/schema';
import { eq, and, isNotNull, lt, sql, desc, count, sum } from 'drizzle-orm';

/**
 * Drizzle-based Payment Timeout Service
 * Replaces SQL functions with TypeScript/Drizzle ORM logic
 */
export class DrizzleTimeoutService {
  private isInitialized: boolean = false;

  constructor() {
    this.isInitialized = true;
  }

  /**
   * Initialize the service (for consistency with PostgresTimeoutService interface)
   */
  async initialize(): Promise<void> {
    if (!this.isInitialized) {
      this.isInitialized = true;
    }
    console.log('✅ Drizzle timeout service initialized');
  }

  /**
   * Execute payment timeout cleanup using Drizzle ORM
   * Replaces the handle_payment_timeout_cleanup() SQL function
   */
  async executeTimeoutCleanup(): Promise<{
    ordersProcessed: number;
    totalInventoryRestored: number;
  }> {
    try {
      let ordersProcessed = 0;
      let totalInventoryRestored = 0;

      // Find orders that are still pending and have been initiated more than 15 minutes ago
      const timeoutOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId), // Payment was initiated
            sql`${orders.createdAt} < NOW() - INTERVAL '15 minutes'`
          )
        );

      console.log(`🔍 Found ${timeoutOrders.length} orders to timeout`);

      // Process each timeout order
      for (const timeoutOrder of timeoutOrders) {
        console.log(`⏰ Processing payment timeout for order ${timeoutOrder.id} (${timeoutOrder.orderNumber}), created at ${timeoutOrder.createdAt}`);

        // Get order items for this order
        const orderItemsToRestore = await db
          .select({
            productId: orderItems.productId,
            quantity: orderItems.quantity,
          })
          .from(orderItems)
          .where(
            and(
              eq(orderItems.orderId, timeoutOrder.id),
              isNotNull(orderItems.productId)
            )
          );

        // Restore inventory for all items in this order
        for (const orderItem of orderItemsToRestore) {
          if (orderItem.productId && orderItem.quantity > 0) {
            // Restore inventory using Drizzle
            const updateResult = await db
              .update(products)
              .set({
                stockQuantity: sql`COALESCE(stock_quantity, 0) + ${orderItem.quantity}`,
              })
              .where(eq(products.id, orderItem.productId))
              .returning({ id: products.id, newStock: products.stockQuantity });

            if (updateResult.length > 0) {
              console.log(`📦 Restored ${orderItem.quantity} units for product ${orderItem.productId} (order ${timeoutOrder.id})`);
              totalInventoryRestored += orderItem.quantity;
            }
          }
        }

        // Update order status to payment_failed
        await db
          .update(orders)
          .set({
            status: 'payment_failed',
            paymentFailedAt: new Date(),
          })
          .where(eq(orders.id, timeoutOrder.id));

        ordersProcessed++;
        console.log(`❌ Order ${timeoutOrder.id} marked as payment_failed due to timeout`);
      }

      // Log completion summary
      console.log(`✅ Payment timeout cleanup completed: ${ordersProcessed} orders processed, ${totalInventoryRestored} inventory units restored`);

      return {
        ordersProcessed,
        totalInventoryRestored,
      };
    } catch (error) {
      console.error('❌ Error executing Drizzle timeout cleanup:', error);
      throw error;
    }
  }

  /**
   * Get pending payment timeouts using Drizzle ORM
   * Replaces the get_pending_payment_timeouts() SQL function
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
      // Get pending orders within timeout window
      const pendingOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerId: orders.customerId,
          createdAt: orders.createdAt,
          finalTotal: orders.finalTotal,
          currency: orders.currency,
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId), // Payment was initiated
            sql`${orders.createdAt} > NOW() - INTERVAL '15 minutes'` // Still within timeout window
          )
        )
        .orderBy(orders.createdAt);

      // Get item counts for each order
      const results = [];
      for (const order of pendingOrders) {
        const itemCountResult = await db
          .select({
            count: count(),
          })
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        const itemCount = itemCountResult[0]?.count || 0;

        // Calculate minutes remaining
        const createdTime = new Date(order.createdAt || new Date()).getTime();
        const currentTime = new Date().getTime();
        const minutesElapsed = (currentTime - createdTime) / (1000 * 60);
        const minutesRemaining = Math.max(0, 15 - Math.floor(minutesElapsed));

        results.push({
          orderId: order.id,
          orderNumber: order.orderNumber || '',
          customerId: order.customerId,
          initiatedAt: (order.createdAt || new Date()).toISOString(),
          minutesRemaining,
          finalTotal: order.finalTotal?.toString() || '0',
          currency: order.currency || 'HKD',
          itemCount: Number(itemCount),
        });
      }

      return results;
    } catch (error) {
      console.error('❌ Error getting pending timeouts:', error);
      throw error;
    }
  }

  /**
   * Get timeout statistics using Drizzle ORM
   * Replaces the get_timeout_statistics() SQL function
   */
  async getTimeoutStatistics(): Promise<{
    pendingOrders: number;
    totalPendingValue: string;
    avgMinutesRemaining: number;
    ordersDueSoon: number;
  }> {
    try {
      // Get basic statistics
      const statsResult = await db
        .select({
          count: count(),
          totalValue: sum(orders.finalTotal),
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId),
            sql`${orders.createdAt} > NOW() - INTERVAL '15 minutes'`
          )
        );

      // Get detailed data for remaining calculations
      const pendingOrders = await db
        .select({
          createdAt: orders.createdAt,
          finalTotal: orders.finalTotal,
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, 'pending'),
            isNotNull(orders.paymentIntentId),
            sql`${orders.createdAt} > NOW() - INTERVAL '15 minutes'`
          )
        );

      let totalMinutesRemaining = 0;
      let ordersDueSoon = 0;

      for (const order of pendingOrders) {
        const createdTime = new Date(order.createdAt || new Date()).getTime();
        const currentTime = new Date().getTime();
        const minutesElapsed = (currentTime - createdTime) / (1000 * 60);
        const minutesRemaining = Math.max(0, 15 - minutesElapsed);

        totalMinutesRemaining += minutesRemaining;

        if (minutesRemaining < 5) {
          ordersDueSoon++;
        }
      }

      const pendingOrdersCount = Number(statsResult[0]?.count || 0);
      const avgMinutesRemaining = pendingOrdersCount > 0 ? totalMinutesRemaining / pendingOrdersCount : 0;

      return {
        pendingOrders: pendingOrdersCount,
        totalPendingValue: statsResult[0]?.totalValue?.toString() || '0',
        avgMinutesRemaining: Math.round(avgMinutesRemaining * 100) / 100,
        ordersDueSoon,
      };
    } catch (error) {
      console.error('❌ Error getting timeout statistics:', error);
      throw error;
    }
  }

  /**
   * Schedule automatic cleanup (placeholder - actual scheduling would need external scheduler)
   */
  async scheduleCleanup(): Promise<void> {
    console.log('📅 Drizzle timeout service ready - external scheduling required for automatic cleanup');
    console.log('💡 Consider using node-cron, bull-queue, or similar for production scheduling');
  }
}

/**
 * Create and export a singleton instance
 */
export function createDrizzleTimeoutService(): DrizzleTimeoutService {
  return new DrizzleTimeoutService();
}