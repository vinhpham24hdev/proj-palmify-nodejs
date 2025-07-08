import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';

interface PendingPayment {
  orderId: number;
  timeoutId: NodeJS.Timeout;
  initiatedAt: Date;
}

class PaymentTimeoutService {
  private pendingPayments = new Map<number, PendingPayment>();
  private readonly TIMEOUT_MINUTES = 15;

  /**
   * Start timeout monitoring for a payment
   */
  startPaymentTimeout(orderId: number): void {
    // Clear existing timeout if any
    this.clearPaymentTimeout(orderId);

    const timeoutId = setTimeout(async () => {
      await this.handlePaymentTimeout(orderId);
    }, this.TIMEOUT_MINUTES * 60 * 1000); // 15 minutes in milliseconds

    this.pendingPayments.set(orderId, {
      orderId,
      timeoutId,
      initiatedAt: new Date(),
    });

    console.log(`Payment timeout started for order ${orderId} - will expire in ${this.TIMEOUT_MINUTES} minutes`);
  }

  /**
   * Clear timeout monitoring (call when payment completes successfully)
   */
  clearPaymentTimeout(orderId: number): void {
    const pending = this.pendingPayments.get(orderId);
    if (pending) {
      clearTimeout(pending.timeoutId);
      this.pendingPayments.delete(orderId);
      console.log(`Payment timeout cleared for order ${orderId}`);
    }
  }

  /**
   * Handle payment timeout - check order status and restore inventory if needed
   */
  private async handlePaymentTimeout(orderId: number): Promise<void> {
    try {
      console.log(`Checking payment timeout for order ${orderId}`);

      // Get current order status
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        console.log(`Order ${orderId} not found during timeout check`);
        return;
      }

      // If order is still pending (not paid), restore inventory and mark as payment_failed
      if (order.status === 'pending') {
        console.log(`Order ${orderId} payment timed out - restoring inventory and updating status`);

        // Restore inventory
        await this.restoreInventoryForOrder(orderId);

        // Update order status to payment_failed with timeout reason
        await ordersStorage.updateOrder(orderId, {
          status: 'payment_failed',
          paymentFailedAt: new Date(),
        });

        console.log(`Order ${orderId} marked as payment_failed due to timeout`);
      } else {
        console.log(`Order ${orderId} status is ${order.status} - no timeout action needed`);
      }

      // Remove from pending payments
      this.pendingPayments.delete(orderId);

    } catch (error) {
      console.error(`Error handling payment timeout for order ${orderId}:`, error);
      // Keep the timeout entry for potential retry
    }
  }

  /**
   * Restore inventory for all items in an order
   */
  private async restoreInventoryForOrder(orderId: number): Promise<void> {
    try {
      const orderItems = await ordersStorage.getOrderItems(orderId);
      
      for (const item of orderItems) {
        if (item.productId && item.quantity > 0) {
          const product = await productsStorage.getProduct(item.productId);
          if (product) {
            const newQuantity = (product.stockQuantity || 0) + item.quantity;
            await productsStorage.updateProduct(item.productId, {
              stockQuantity: newQuantity
            });
            console.log(`Restored inventory for product ${item.productId}: +${item.quantity} units, new total: ${newQuantity}`);
          }
        }
      }
    } catch (error) {
      console.error(`Error restoring inventory for order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Get information about pending payments (for debugging/monitoring)
   */
  getPendingPayments(): Array<{ orderId: number; initiatedAt: Date; timeoutIn: string }> {
    const now = new Date();
    return Array.from(this.pendingPayments.values()).map(pending => {
      const elapsed = now.getTime() - pending.initiatedAt.getTime();
      const remaining = (this.TIMEOUT_MINUTES * 60 * 1000) - elapsed;
      const remainingMinutes = Math.max(0, Math.floor(remaining / (60 * 1000)));
      const remainingSeconds = Math.max(0, Math.floor((remaining % (60 * 1000)) / 1000));

      return {
        orderId: pending.orderId,
        initiatedAt: pending.initiatedAt,
        timeoutIn: `${remainingMinutes}m ${remainingSeconds}s`
      };
    });
  }

  /**
   * Force timeout check for an order (for testing/admin purposes)
   */
  async forceTimeoutCheck(orderId: number): Promise<void> {
    await this.handlePaymentTimeout(orderId);
  }
}

// Create singleton instance
export const paymentTimeoutService = new PaymentTimeoutService();