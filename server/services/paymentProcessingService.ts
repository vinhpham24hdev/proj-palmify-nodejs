import { db } from '../db';
import { orders, customers } from '../../shared/schema';
import { eq, sql } from 'drizzle-orm';
import { InventoryService } from './inventoryService';
import { ordersStorage } from '../storage/orders';
import { customersStorage } from '../storage/customers';
import { paymentMethodsStorage } from '../storage/payments';
import { discountsStorage } from '../storage/discounts';
import { rewardPointsService } from './rewardPointsService';

export class PaymentProcessingService {
  /**
   * Centralized payment success handler
   * Processes successful payments for any integration payment method (Stripe, PayPal, etc.)
   */
  static async handlePaymentSuccess(orderId: number, paymentReference?: string): Promise<void> {
    try {
      console.log(`🎉 Processing payment success for order ${orderId}`);
      
      // Execute all database operations within a single transaction
      await db.transaction(async (tx) => {
        // Get order details
        const order = await ordersStorage.getOrder(orderId);
        if (!order) {
          throw new Error(`Order ${orderId} not found`);
        }

        // Get payment method details
        const paymentMethod = order.paymentMethodId ? 
          await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId) : null;

        if (!paymentMethod) {
          throw new Error(`Payment method not found for order ${orderId}`);
        }

        // Only process integration payment methods
        if (paymentMethod.type !== 'integration') {
          console.log(`Skipping payment success processing for manual payment method: ${paymentMethod.name}`);
          return;
        }

        // Update order status to paid within transaction
        await tx
          .update(orders)
          .set({ 
            status: 'paid',
            paidAt: sql`now()`,
            paymentReference: paymentReference
          })
          .where(eq(orders.id, orderId));

        console.log(`✅ Order ${orderId} marked as paid`);

        // Finalize inventory (move reserved to sold)
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = orderItems
          .filter(item => item.productId && item.quantity > 0)
          .map(item => ({
            productId: item.productId!,
            quantity: item.quantity,
            orderId: orderId,
            notes: `Payment succeeded: ${order.orderNumber} (${paymentMethod.name})`
          }));

        if (inventoryUpdates.length > 0) {
          await InventoryService.moveReservedToSold(inventoryUpdates);
          console.log(`📦 Finalized inventory: moved ${inventoryUpdates.length} reserved items to sold for order ${orderId}`);
        }

        // Record discount usage for applied discounts
        if (order.appliedDiscounts && Array.isArray(order.appliedDiscounts)) {
          for (const appliedDiscount of order.appliedDiscounts) {
            if (appliedDiscount.id) {
              // Note: Discount usage recording will be handled by webhook or external system
              console.log(`💰 Applied discount ${appliedDiscount.id} (${appliedDiscount.code || appliedDiscount.name}) on order ${orderId}`);
            }
          }
        }

        // Update customer total spent within transaction
        if (order.customerId && order.finalTotal) {
          await tx
            .update(customers)
            .set({
              totalSpent: sql`${customers.totalSpent} + ${order.finalTotal}`
            })
            .where(eq(customers.id, order.customerId));
          console.log(`💳 Updated customer ${order.customerId} totalSpent by ${order.finalTotal}`);

          // Award reward points (this service handles its own transactions)
          await rewardPointsService.awardPointsForOrder(order.customerId, order.finalTotal, orderId);
          console.log(`🎁 Awarded reward points to customer ${order.customerId} for order ${orderId} (finalTotal: ${order.finalTotal})`);
        }
      });

      console.log(`✅ Payment success processing completed for order ${orderId}`);

    } catch (error) {
      console.error(`❌ Error processing payment success for order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Centralized payment failure handler
   * Processes failed payments for any integration payment method (Stripe, PayPal, etc.)
   */
  static async handlePaymentFailure(orderId: number, reason?: string): Promise<void> {
    try {
      console.log(`❌ Processing payment failure for order ${orderId}, reason: ${reason || 'Unknown'}`);
      
      // Execute all database operations within a single transaction
      await db.transaction(async (tx) => {
        // Get order details
        const order = await ordersStorage.getOrder(orderId);
        if (!order) {
          throw new Error(`Order ${orderId} not found`);
        }

        // Get payment method details
        const paymentMethod = order.paymentMethodId ? 
          await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId) : null;

        if (!paymentMethod) {
          throw new Error(`Payment method not found for order ${orderId}`);
        }

        // Only process integration payment methods
        if (paymentMethod.type !== 'integration') {
          console.log(`Skipping payment failure processing for manual payment method: ${paymentMethod.name}`);
          return;
        }

        // Update order status to payment_failed within transaction
        await tx
          .update(orders)
          .set({ 
            status: 'payment_failed',
            paymentFailedAt: sql`now()`
          })
          .where(eq(orders.id, orderId));

        console.log(`💔 Order ${orderId} marked as payment failed`);

        // Restore inventory (move reserved back to available)
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = orderItems
          .filter(item => item.productId && item.quantity > 0)
          .map(item => ({
            productId: item.productId!,
            quantity: item.quantity,
            orderId: orderId,
            notes: `Payment failed: ${order.orderNumber} (${paymentMethod.name}) - ${reason || 'Unknown reason'}`
          }));

        if (inventoryUpdates.length > 0) {
          await InventoryService.moveReservedToAvailable(inventoryUpdates);
          console.log(`📦 Restored inventory: moved ${inventoryUpdates.length} reserved items back to available for order ${orderId}`);
        }
      });

      console.log(`✅ Payment failure processing completed for order ${orderId}`);

    } catch (error) {
      console.error(`❌ Error processing payment failure for order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Centralized payment cancellation handler
   * Processes cancelled payments for any integration payment method (Stripe, PayPal, etc.)
   */
  static async handlePaymentCancellation(orderId: number, reason?: string): Promise<void> {
    try {
      console.log(`🚫 Processing payment cancellation for order ${orderId}, reason: ${reason || 'Customer cancelled'}`);
      
      // Execute all database operations within a single transaction
      await db.transaction(async (tx) => {
        // Get order details
        const order = await ordersStorage.getOrder(orderId);
        if (!order) {
          throw new Error(`Order ${orderId} not found`);
        }

        // Get payment method details
        const paymentMethod = order.paymentMethodId ? 
          await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId) : null;

        if (!paymentMethod) {
          throw new Error(`Payment method not found for order ${orderId}`);
        }

        // Only process integration payment methods
        if (paymentMethod.type !== 'integration') {
          console.log(`Skipping payment cancellation processing for manual payment method: ${paymentMethod.name}`);
          return;
        }

        // Update order status to cancelled within transaction
        await tx
          .update(orders)
          .set({ 
            status: 'cancelled',
            cancelledAt: sql`now()`
          })
          .where(eq(orders.id, orderId));

        console.log(`🚫 Order ${orderId} marked as cancelled`);

        // Restore inventory (move reserved back to available)
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = orderItems
          .filter(item => item.productId && item.quantity > 0)
          .map(item => ({
            productId: item.productId!,
            quantity: item.quantity,
            orderId: orderId,
            notes: `Payment cancelled: ${order.orderNumber} (${paymentMethod.name}) - ${reason || 'Customer cancelled'}`
          }));

        if (inventoryUpdates.length > 0) {
          await InventoryService.moveReservedToAvailable(inventoryUpdates);
          console.log(`📦 Restored inventory: moved ${inventoryUpdates.length} reserved items back to available for order ${orderId}`);
        }
      });

      console.log(`✅ Payment cancellation processing completed for order ${orderId}`);

    } catch (error) {
      console.error(`❌ Error processing payment cancellation for order ${orderId}:`, error);
      throw error;
    }
  }
}