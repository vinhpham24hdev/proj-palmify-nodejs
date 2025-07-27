import type {
  IShopOrdersStorage,
  ShopOrder,
  ShopOrderWithDetails,
  CreateShopOrderRequest,
  CreateGuestOrderRequest,
  UpdateShopOrderRequest,
  ShopOrderItem,
  ShopOrderItemWithProduct
} from '../../types/shopOrder';
import type { Order, OrderItem } from '@shared/schema';
import { db } from '../db';
import { orders, orderItems, customers, products, paymentMethods, shippingMethods } from '@shared/schema';
import { eq, desc, like, and, gte, lte } from 'drizzle-orm';

export class DatabaseShopOrdersStorage implements IShopOrdersStorage {
  
  async getOrder(id: number): Promise<ShopOrderWithDetails | null> {
    try {
      const orderResult = await db
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (orderResult.length === 0) {
        return null;
      }

      const order = orderResult[0];

      // Get order items with product details
      const itemsResult = await db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          productId: orderItems.productId,
          quantity: orderItems.quantity,
          unitPrice: orderItems.unitPrice,
          totalPrice: orderItems.totalPrice,
          fulfillmentStatus: orderItems.fulfillmentStatus,
          fulfilledQuantity: orderItems.fulfilledQuantity,
          trackingNumber: orderItems.trackingNumber,
          shippingCarrier: orderItems.shippingCarrier,
          createdAt: orderItems.createdAt,
          product: {
            id: products.id,
            name: products.name,
            sku: products.sku,
            price: products.price,
            comparePrice: products.comparePrice,
            imageUrl: products.imageUrl,
            weight: products.weight,
            weightUnit: products.weightUnit
          }
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, id));

      // Get customer info
      const customerResult = await db
        .select({
          id: customers.id,
          name: customers.name,
          email: customers.email,
          phone: customers.phone
        })
        .from(customers)
        .where(eq(customers.id, order.customerId))
        .limit(1);

      // Get payment method info
      let paymentMethod;
      if (order.paymentMethodId) {
        const paymentMethodResult = await db
          .select()
          .from(paymentMethods)
          .where(eq(paymentMethods.id, order.paymentMethodId))
          .limit(1);
        
        if (paymentMethodResult.length > 0) {
          const pm = paymentMethodResult[0];
          paymentMethod = {
            id: pm.id,
            name: pm.name,
            type: pm.type as "integration" | "manual",
            provider: pm.provider
          };
        }
      }

      return {
        ...order,
        updatedAt: order.updatedAt || order.createdAt,
        items: itemsResult.map(item => ({
          ...item,
          fulfillmentStatus: (item.fulfillmentStatus as "unfulfilled" | "fulfilled" | "partial") || "unfulfilled",
          product: item.product!
        })),
        customer: customerResult[0] ? {
          id: customerResult[0].id,
          name: customerResult[0].name,
          email: customerResult[0].email,
          phone: customerResult[0].phone || undefined
        } : undefined,
        paymentMethod: paymentMethod ? {
          ...paymentMethod,
          provider: paymentMethod.provider || undefined
        } : undefined
      };
    } catch (error) {
      console.error('Error getting order:', error);
      return null;
    }
  }

  async getOrderByNumber(orderNumber: string): Promise<ShopOrderWithDetails | null> {
    try {
      const orderResult = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber))
        .limit(1);

      if (orderResult.length === 0) {
        return null;
      }

      return this.getOrder(orderResult[0].id);
    } catch (error) {
      console.error('Error getting order by number:', error);
      return null;
    }
  }

  async getCustomerOrders(customerId: string): Promise<ShopOrder[]> {
    try {
      const ordersResult = await db
        .select()
        .from(orders)
        .where(eq(orders.customerId, customerId))
        .orderBy(desc(orders.createdAt));

      return ordersResult.map(order => ({
        ...order,
        updatedAt: order.updatedAt || order.createdAt
      }));
    } catch (error) {
      console.error('Error getting customer orders:', error);
      return [];
    }
  }

  async createOrder(data: CreateShopOrderRequest, customerId: string): Promise<ShopOrderWithDetails> {
    // This method is typically called from within a transaction
    // The actual implementation is in the API layer with transactions
    throw new Error('createOrder should be called through the API layer with transaction support');
  }

  async createGuestOrder(data: CreateGuestOrderRequest): Promise<ShopOrderWithDetails> {
    // This method is typically called from within a transaction
    // The actual implementation is in the API layer with transactions
    throw new Error('createGuestOrder should be called through the API layer with transaction support');
  }

  async updateOrder(id: number, data: UpdateShopOrderRequest): Promise<ShopOrderWithDetails | null> {
    try {
      const updateResult = await db
        .update(orders)
        .set(data)
        .where(eq(orders.id, id))
        .returning();

      if (updateResult.length === 0) {
        return null;
      }

      return this.getOrder(id);
    } catch (error) {
      console.error('Error updating order:', error);
      return null;
    }
  }

  async deleteOrder(id: number): Promise<boolean> {
    try {
      const deleteResult = await db
        .delete(orders)
        .where(eq(orders.id, id))
        .returning();

      return deleteResult.length > 0;
    } catch (error) {
      console.error('Error deleting order:', error);
      return false;
    }
  }

  async searchOrders(query: string): Promise<ShopOrder[]> {
    try {
      const ordersResult = await db
        .select()
        .from(orders)
        .where(
          like(orders.orderNumber, `%${query}%`)
        )
        .orderBy(desc(orders.createdAt))
        .limit(50);

      return ordersResult.map(order => ({
        ...order,
        updatedAt: order.updatedAt || order.createdAt
      }));
    } catch (error) {
      console.error('Error searching orders:', error);
      return [];
    }
  }

  async getOrdersByStatus(status: string): Promise<ShopOrder[]> {
    try {
      const ordersResult = await db
        .select()
        .from(orders)
        .where(eq(orders.status, status))
        .orderBy(desc(orders.createdAt));

      return ordersResult.map(order => ({
        ...order,
        updatedAt: order.updatedAt || order.createdAt
      }));
    } catch (error) {
      console.error('Error getting orders by status:', error);
      return [];
    }
  }

  async getOrdersByDateRange(startDate: Date, endDate: Date): Promise<ShopOrder[]> {
    try {
      const ordersResult = await db
        .select()
        .from(orders)
        .where(
          and(
            gte(orders.createdAt, startDate),
            lte(orders.createdAt, endDate)
          )
        )
        .orderBy(desc(orders.createdAt));

      return ordersResult.map(order => ({
        ...order,
        updatedAt: order.updatedAt || order.createdAt
      }));
    } catch (error) {
      console.error('Error getting orders by date range:', error);
      return [];
    }
  }

  // Additional helper methods for order items
  async getOrderItems(orderId: number): Promise<ShopOrderItemWithProduct[]> {
    try {
      const itemsResult = await db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          productId: orderItems.productId,
          quantity: orderItems.quantity,
          unitPrice: orderItems.unitPrice,
          totalPrice: orderItems.totalPrice,
          fulfillmentStatus: orderItems.fulfillmentStatus,
          fulfilledQuantity: orderItems.fulfilledQuantity,
          trackingNumber: orderItems.trackingNumber,
          shippingCarrier: orderItems.shippingCarrier,
          createdAt: orderItems.createdAt,
          product: {
            id: products.id,
            name: products.name,
            sku: products.sku,
            price: products.price,
            comparePrice: products.comparePrice,
            imageUrl: products.imageUrl,
            weight: products.weight,
            weightUnit: products.weightUnit
          }
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, orderId));

      return itemsResult.map(item => ({
        ...item,
        fulfillmentStatus: (item.fulfillmentStatus as "unfulfilled" | "fulfilled" | "partial") || "unfulfilled",
        product: item.product!
      }));
    } catch (error) {
      console.error('Error getting order items:', error);
      return [];
    }
  }

  async updateOrderItem(itemId: number, data: Partial<ShopOrderItem>): Promise<ShopOrderItem | null> {
    try {
      const updateResult = await db
        .update(orderItems)
        .set(data)
        .where(eq(orderItems.id, itemId))
        .returning();

      if (updateResult[0]) {
        return {
          ...updateResult[0],
          fulfillmentStatus: (updateResult[0].fulfillmentStatus as "unfulfilled" | "fulfilled" | "partial") || "unfulfilled"
        };
      }
      return null;
    } catch (error) {
      console.error('Error updating order item:', error);
      return null;
    }
  }
}

// Export singleton instance
export const shopOrdersStorage = new DatabaseShopOrdersStorage();