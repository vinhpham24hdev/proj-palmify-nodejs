import { Express } from 'express';
import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';
import { paymentMethodsStorage } from '../storage/payments';
import { marketsStorage } from '../storage/markets';
import { customersStorage } from '../storage/customers';
import { db } from "../db";
import { orders, customers } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import InventoryService from '../services/inventoryService';
import { adminAuth } from '../middleware/auth';
// Removed centralized storage import - using dedicated ordersStorage

export function registerOrdersRoutes(app: Express) {
  // Get all orders with pagination and filtering
  app.get("/api/orders", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;
      const status = req.query.status as string;
      const fulfillmentStatus = req.query.fulfillmentStatus as string;
      
      const ordersResult = await ordersStorage.getOrders({
        page,
        limit,
        search,
        status,
        fulfillmentStatus
      });
      
      // Enhance orders with customer data
      if (Array.isArray(ordersResult)) {
        // Simple array response
        const ordersWithCustomers = await Promise.all(
          ordersResult.map(async (order) => {
            let customer = null;
            if (order.customerId) {
              customer = await customersStorage.getCustomer(order.customerId);
            }
            return { ...order, customer };
          })
        );
        res.json(ordersWithCustomers);
      } else if (ordersResult?.orders) {
        // Paginated response
        const ordersWithCustomers = await Promise.all(
          ordersResult.orders.map(async (order) => {
            let customer = null;
            if (order.customerId) {
              customer = await customersStorage.getCustomer(order.customerId);
            }
            return { ...order, customer };
          })
        );
        res.json({ ...ordersResult, orders: ordersWithCustomers });
      } else {
        res.json(ordersResult);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to get orders" });
    }
  });

  // Get order by ID with complete details
  app.get("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await ordersStorage.getOrder(id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Get order items with product information
      const orderItems = await ordersStorage.getOrderItems(id);
      const orderItemsWithProducts = await Promise.all(
        orderItems.map(async (item) => {
          const product = await productsStorage.getProduct(item.productId);
          return { 
            ...item, 
            product,
            productName: product?.name || `Product ${item.productId}`,
            unitPrice: item.unitPrice || product?.price || 0,
            totalPrice: item.totalPrice || (product?.price || 0) * item.quantity
          };
        })
      );

      // Get payment method information
      let paymentMethod = null;
      if (order.paymentMethodId) {
        paymentMethod = await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId);
      }

      // Get shipping method information - check both regular and market shipping methods
      let shippingMethod = null;
      if (order.shippingMethodId) {
        // First try regular shipping methods
        shippingMethod = await marketsStorage.getShippingMethod(order.shippingMethodId);
        
        // If not found, check market shipping methods
        if (!shippingMethod) {
          const marketMethods = await marketsStorage.getMarketShippingMethods();
          shippingMethod = marketMethods.find((method: any) => method.id === order.shippingMethodId);
        }
      }
      
      // Calculate total items value using compare prices (original prices before discounts)
      const totalItemsValue = orderItemsWithProducts.reduce((sum, item) => {
        const originalPrice = item.product?.comparePrice || item.product?.price || item.unitPrice || 0;
        return sum + (originalPrice * item.quantity);
      }, 0);
      
      // Calculate product discount from compare prices (sale discount)
      const productDiscount = orderItemsWithProducts.reduce((sum, item) => {
        if (item.product?.comparePrice && item.product.comparePrice > (item.product.price || 0)) {
          const itemDiscount = (item.product.comparePrice - item.product.price) * item.quantity;
          return sum + itemDiscount;
        }
        return sum;
      }, 0);
      
      // Extract applied discounts array safely for promotional discounts
      const appliedDiscountsArray = Array.isArray(order.appliedDiscounts) ? order.appliedDiscounts : [];
      const promoDiscount = appliedDiscountsArray.reduce((sum: number, discount: any) => 
        sum + (discount.discountAmount || 0), 0
      );
      
      // Total discount is sum of product discount and promo discount
      const totalDiscount = productDiscount + promoDiscount;

      // Format currency based on shipping address country for mobile compatibility
      const shippingAddr = order.shippingAddress as any;
      const currency = shippingAddr?.country === 'HK' ? 'HK$' : 
                      shippingAddr?.country === 'US' ? '$' : 
                      shippingAddr?.country === 'GB' ? '£' : 
                      shippingAddr?.country === 'AU' ? 'A$' : 
                      shippingAddr?.country === 'MO' ? 'HK$' : '$';

      // Return nested structure matching mobile app expectations and order creation format
      res.json({
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          fulfillmentStatus: order.fulfillmentStatus,
          finalTotal: order.finalTotal,
          customerId: order.customerId,
          paymentMethod: paymentMethod?.name || 'Unknown',
          paymentMethodId: order.paymentMethodId,
          shippingMethodId: order.shippingMethodId,
          createdAt: order.createdAt,
          paidAt: order.paidAt,
          cancelledAt: order.cancelledAt,
          paymentFailedAt: order.paymentFailedAt,
          paymentIntentId: order.paymentIntentId
        },
        calculation: {
          totalItemsValue: totalItemsValue,
          productDiscount: productDiscount, // Sale discount from compare prices
          salesDiscount: productDiscount, // Same as productDiscount for consistency  
          promoDiscount: promoDiscount, // Promotional discounts from appliedDiscounts
          totalDiscount: totalDiscount, // Sum of product + promo discounts
          subtotal: order.subtotalAmount || 0,
          shippingCost: order.shippingAmount || 0,
          taxAmount: order.taxAmount || 0,
          finalTotal: order.finalTotal || 0
        },
        items: orderItemsWithProducts,
        currency: currency,
        shippingAddress: order.shippingAddress,
        billingAddress: order.billingAddress,
        shippingMethod: shippingMethod,
        appliedDiscounts: order.appliedDiscounts || [],
        // Include ignored discounts for completeness
        validatedDiscounts: {
          appliedDiscounts: order.appliedDiscounts || [],
          ignoredDiscounts: order.ignoredDiscounts || []
        }
      });
    } catch (error) {
      console.error("Error fetching order details:", error);
      res.status(500).json({ message: "Failed to get order" });
    }
  });

  // Get order items endpoint
  app.get("/api/orders/:id/items", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const orderItems = await ordersStorage.getOrderItems(id);
      res.json(orderItems);
    } catch (error) {
      console.error("Error fetching order items:", error);
      res.status(500).json({ error: "Failed to fetch order items" });
    }
  });

  // Create order endpoint with proper initial status
  app.post('/api/orders/create', async (req, res) => {
    try {
      const orderData = req.body;

      // Set initial order status for new orders
      const newOrder = {
        ...orderData,
        status: 'pending', // Initial status before payment
        fulfillmentStatus: 'unfulfilled',
        createdAt: new Date(),
      };

      // Create order in storage
      const createdOrder = await ordersStorage.createOrder(newOrder);

      res.json({
        success: true,
        order: createdOrder,
        message: 'Order created successfully with pending status'
      });

    } catch (error) {
      console.error('Error creating order:', error);
      res.status(500).json({
        error: 'Failed to create order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Cancel order endpoint
  app.post('/api/orders/:orderId/cancel', async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Only allow cancellation for unpaid or processing orders
      if (!['pending', 'processing', 'payment_failed'].includes(order.status)) {
        return res.status(400).json({ 
          error: 'Cannot cancel order',
          message: `Orders with status '${order.status}' cannot be cancelled`
        });
      }

      // Release reserved inventory for cancelled order
      try {
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = [];
        for (const item of orderItems) {
          if (item.productId) {
            inventoryUpdates.push({
              productId: item.productId,
              quantity: item.quantity,
              orderId: orderId,
              notes: `Cancellation of order ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          await InventoryService.releaseReservedInventory(inventoryUpdates);
          console.log(`Released reserved inventory for ${inventoryUpdates.length} products in cancelled order ${orderId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not release reserved inventory:", inventoryError);
      }

      // Cancel order
      await ordersStorage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      res.json({ 
        success: true, 
        message: 'Order cancelled successfully',
        orderId,
        status: 'cancelled'
      });

    } catch (error) {
      console.error('Error cancelling order:', error);
      res.status(500).json({ 
        error: 'Failed to cancel order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Update order endpoint
  app.patch("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const orderData = req.body;
      const order = await ordersStorage.updateOrder(id, orderData);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Fulfill order endpoint
  app.post("/api/orders/:id/fulfill", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { trackingNumber, shippingCarrier, notifyCustomer, selectedItems, fulfillQuantities } = req.body;

      // Get order to verify it exists
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Get order items
      const orderItems = await ordersStorage.getOrderItems(orderId);
      
      // Update fulfillment status for selected items (or all items if none specified)
      const itemsToFulfill = selectedItems && selectedItems.length > 0 ? selectedItems : orderItems.map(item => item.id);
      
      for (const itemId of itemsToFulfill) {
        const item = orderItems.find(oi => oi.id === itemId);
        if (item) {
          const fulfillQuantity = fulfillQuantities?.[itemId] || item.quantity;
          
          // Update item fulfillment status
          await ordersStorage.updateOrderItem(itemId, {
            fulfillmentStatus: 'fulfilled',
            fulfilledQuantity: fulfillQuantity,
            trackingNumber: trackingNumber || null,
            shippingCarrier: shippingCarrier || null
          });
        }
      }

      // Check if all items are now fulfilled
      const updatedItems = await ordersStorage.getOrderItems(orderId);
      const allItemsFulfilled = updatedItems.every(item => 
        item.fulfillmentStatus === 'fulfilled' && 
        (item.fulfilledQuantity || 0) >= item.quantity
      );

      // Update order fulfillment status
      const newFulfillmentStatus = allItemsFulfilled ? 'fulfilled' : 'partially_fulfilled';
      await ordersStorage.updateOrder(orderId, {
        fulfillmentStatus: newFulfillmentStatus
      });

      // Finalize inventory for fulfilled items (move from reserved to sold)
      try {
        const inventoryUpdates = [];
        for (const itemId of itemsToFulfill) {
          const item = orderItems.find(oi => oi.id === itemId);
          if (item && item.productId) {
            const fulfillQuantity = fulfillQuantities?.[itemId] || item.quantity;
            inventoryUpdates.push({
              productId: item.productId,
              quantity: fulfillQuantity,
              orderId: orderId,
              notes: `Fulfillment of order ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          // Add admin user ID to inventory updates for fulfillment
          const adminUserId = (req as any).user?.id;
          const updatesWithAdmin = inventoryUpdates.map(update => ({
            ...update,
            adminUserId: adminUserId,
            notes: `${update.notes} - fulfilled by admin`
          }));
          
          await InventoryService.finalizeInventory(updatesWithAdmin);
          console.log(`Finalized inventory for ${inventoryUpdates.length} products in order ${orderId} by admin ${adminUserId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not finalize inventory:", inventoryError);
      }

      // Create fulfillment batch record (if storage supports it)
      try {
        if (ordersStorage.createFulfillmentBatch) {
          await ordersStorage.createFulfillmentBatch({
            orderId,
            trackingNumber: trackingNumber || '',
            shippingCarrier: shippingCarrier || '',
            fulfilledAt: new Date(),
            itemIds: itemsToFulfill,
            notifyCustomer: notifyCustomer || false
          });
        }
      } catch (batchError) {
        console.warn("Could not create fulfillment batch:", batchError);
      }

      res.json({
        success: true,
        message: "Order fulfilled successfully",
        orderId,
        fulfillmentStatus: newFulfillmentStatus,
        trackingNumber,
        shippingCarrier,
        fulfilledItems: itemsToFulfill.length
      });

    } catch (error) {
      console.error("Error fulfilling order:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to fulfill order",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get fulfillment batches endpoint
  app.get("/api/orders/:id/fulfillment-batches", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      
      // Check if order exists
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Return empty array if no fulfillment batch support
      // In a full implementation, this would query fulfillment_batches table
      res.json([]);
    } catch (error) {
      console.error("Error fetching fulfillment batches:", error);
      res.status(500).json({ message: "Failed to get fulfillment batches" });
    }
  });

  // Manual payment confirmation endpoint
  app.post("/api/orders/:id/confirm-payment", adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const adminUserId = (req as any).user?.id; // Get admin user ID from authenticated request
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Verify this is a manual payment order that's pending
      const paymentMethod = await paymentMethodsStorage.getPaymentMethod((order as any).paymentMethodId);
      if (!paymentMethod || paymentMethod.type !== 'manual') {
        return res.status(400).json({ 
          error: 'Invalid payment method',
          message: 'This endpoint is only for manual payment methods'
        });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ 
          error: 'Invalid order status',
          message: `Order status is '${order.status}'. Only pending orders can be confirmed.`
        });
      }

      // Update order status to paid
      await ordersStorage.updateOrder(orderId, {
        status: 'paid',
        paidAt: new Date(),
      });

      console.log(`Manual payment confirmed for order ${orderId} (${order.orderNumber}) by admin ${adminUserId}`);

      res.json({
        success: true,
        message: 'Payment confirmed successfully',
        orderId,
        status: 'paid'
      });

    } catch (error) {
      console.error('Error confirming manual payment:', error);
      res.status(500).json({ 
        error: 'Failed to confirm payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Manual payment rejection endpoint
  app.post("/api/orders/:id/reject-payment", adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const adminUserId = (req as any).user?.id; // Get admin user ID from authenticated request
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Verify this is a manual payment order that's pending
      const paymentMethod = await paymentMethodsStorage.getPaymentMethod((order as any).paymentMethodId);
      if (!paymentMethod || paymentMethod.type !== 'manual') {
        return res.status(400).json({ 
          error: 'Invalid payment method',
          message: 'This endpoint is only for manual payment methods'
        });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ 
          error: 'Invalid order status',
          message: `Order status is '${order.status}'. Only pending orders can be rejected.`
        });
      }

      // Release reserved inventory for rejected payment order
      try {
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = [];
        for (const item of orderItems) {
          if (item.productId) {
            inventoryUpdates.push({
              productId: item.productId,
              quantity: item.quantity,
              orderId: orderId,
              adminUserId: adminUserId, // Track which admin rejected the payment
              notes: `Manual payment rejection for order ${order.orderNumber} by admin`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          await InventoryService.releaseReservedInventory(inventoryUpdates);
          console.log(`Released reserved inventory for ${inventoryUpdates.length} products in rejected payment order ${orderId} by admin ${adminUserId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not release reserved inventory:", inventoryError);
      }

      // Update order status to payment_failed
      await ordersStorage.updateOrder(orderId, {
        status: 'payment_failed',
        failedAt: new Date(),
      });

      console.log(`Manual payment rejected for order ${orderId} (${order.orderNumber}) by admin ${adminUserId}`);

      res.json({
        success: true,
        message: 'Payment rejection processed successfully',
        orderId,
        status: 'payment_failed'
      });

    } catch (error) {
      console.error('Error rejecting manual payment:', error);
      res.status(500).json({ 
        error: 'Failed to reject payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Delete order endpoint
  app.delete("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await ordersStorage.deleteOrder(id);
      if (!success) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting order:", error);
      res.status(500).json({ message: "Failed to delete order" });
    }
  });
}