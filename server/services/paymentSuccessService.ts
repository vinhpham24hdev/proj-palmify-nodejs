import { ordersStorage } from '../storage/orders';
import { customersStorage } from '../storage/customers';
import { discountsStorage } from '../storage/discounts';
import { rewardPointsService } from './rewardPointsService';

/**
 * Shared payment success processing logic
 * Used by both Stripe webhook and payment timeout job
 */
export class PaymentSuccessService {

  /**
   * Process successful payment - unified logic for webhook and timeout job
   */
  static async processSuccessfulPayment(orderId: number, paymentIntentId: string | null): Promise<void> {
    try {
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        console.error(`Order ${orderId} not found`);
        return;
      }

      // Update order status to paid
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
              console.log(`Recorded discount usage for discount ${discountId} (${discount.code || discount.name}) on order ${orderId} for customer ${customerEmail}`);
            } else {
              console.warn(`Could not find discount ID for ${discount.code || discount.name} on order ${orderId}`);
            }
          }
        } catch (discountError) {
          console.error('Error recording discount usage:', discountError);
        }
      } else if (customerEmail) {
        // Log for orders without any discount information
        console.log(`Order ${orderId} has no applied discounts - customer: ${customerEmail}`);
      } else {
        console.warn(`Order ${orderId} has no customer email in shipping address`);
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
              console.log(`Updated customer ${order.customerId} totalSpent by ${finalTotalAmount} (new total: ${updatedCustomer.totalSpent})`);
            } else {
              console.warn(`Failed to update totalSpent for customer ${order.customerId}`);
            }

            // Award reward points
            const pointsAwarded = await rewardPointsService.awardPointsForOrder(
              order.customerId, 
              orderId, 
              finalTotalAmount
            );
            if (pointsAwarded) {
              console.log(`Awarded reward points to customer ${order.customerId} for order ${orderId} (finalTotal: ${order.finalTotal})`);
            }
          } else {
            console.log(`No finalTotal found for order ${orderId} - skipping totalSpent update and reward points`);
          }
        } catch (error) {
          console.error('Error updating customer totalSpent or awarding reward points:', error);
        }
      } else {
        console.log(`No customer ID found for order ${orderId} - skipping totalSpent update and reward points`);
      }

      console.log(`Payment successful processing completed for order ${orderId}`);
    } catch (error) {
      console.error(`Error processing successful payment for order ${orderId}:`, error);
      throw error;
    }
  }
}