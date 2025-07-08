import { Express } from 'express';
import { IStorage } from '../storage';
import { adminAuth } from '../middleware/auth';
import Stripe from 'stripe';

// Inventory management functions
async function reserveInventoryForOrder(storage: IStorage, orderId: number) {
  try {
    // Get order items
    const orderItems = await storage.getOrderItems(orderId);
    
    for (const item of orderItems) {
      // Get current product inventory
      const product = await storage.getProduct(item.productId);
      if (!product) continue;

      // Calculate new inventory (subtract ordered quantity)
      const newInventory = (product.stockQuantity || 0) - item.quantity;
      
      // Update product inventory (using stock_quantity field)
      await storage.updateProduct(item.productId, {
        stockQuantity: Math.max(0, newInventory) // Prevent negative inventory
      });

      console.log(`Reserved inventory for product ${item.productId}: ${item.quantity} units, new total: ${newInventory}`);
    }
  } catch (error) {
    console.error('Error reserving inventory for order:', orderId, error);
    throw error;
  }
}

async function restoreInventoryForOrder(storage: IStorage, orderId: number) {
  try {
    // Get order items
    const orderItems = await storage.getOrderItems(orderId);
    
    for (const item of orderItems) {
      // Get current product inventory
      const product = await storage.getProduct(item.productId);
      if (!product) continue;

      // Calculate restored inventory (add back ordered quantity)
      const restoredInventory = (product.stockQuantity || 0) + item.quantity;
      
      // Update product inventory (using stock_quantity field)
      await storage.updateProduct(item.productId, {
        stockQuantity: restoredInventory
      });

      console.log(`Restored inventory for product ${item.productId}: ${item.quantity} units, new total: ${restoredInventory}`);
    }
  } catch (error) {
    console.error('Error restoring inventory for order:', orderId, error);
    throw error;
  }
}

export function registerStripeRoutes(app: Express, storage: IStorage) {
  // Admin - Get Stripe settings
  app.get('/api/stripe-settings', adminAuth, async (req, res) => {
    try {
      const settings = await storage.getStripeSettings();
      if (!settings) {
        return res.status(404).json({ error: 'Stripe settings not found' });
      }
      res.json(settings);
    } catch (error) {
      console.error('Error fetching Stripe settings:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe settings' });
    }
  });

  // Admin - Update Stripe settings
  app.patch('/api/stripe-settings', adminAuth, async (req, res) => {
    try {
      const { publishableKey, secretKey, testMode } = req.body;
      
      // Validate required fields
      if (!publishableKey || !secretKey) {
        return res.status(400).json({ error: 'Publishable key and secret key are required' });
      }

      const updatedSettings = await storage.updateStripeSettings({
        publishableKey,
        secretKey,
        testMode: testMode || false
      });

      res.json(updatedSettings);
    } catch (error) {
      console.error('Error updating Stripe settings:', error);
      res.status(500).json({ error: 'Failed to update Stripe settings' });
    }
  });

  // Public - Get Stripe publishable key (no auth required for frontend payment processing)
  app.get('/api/stripe/publishable-key', async (req, res) => {
    try {
      const settings = await storage.getStripeSettings();
      
      if (!settings || !settings.publishableKey) {
        return res.status(404).json({ error: 'Stripe configuration not found' });
      }
      
      // Only return the publishable key and test mode - never expose secret key
      res.json({
        publishableKey: settings.publishableKey,
        testMode: settings.testMode
      });
    } catch (error) {
      console.error('Error fetching Stripe publishable key:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe configuration' });
    }
  });

  // Payment initiation endpoint - creates Stripe PaymentIntent for an order
  app.post('/api/payments/initiate', async (req, res) => {
    try {
      const { orderId } = req.body;
      
      if (!orderId) {
        return res.status(400).json({ error: 'Order ID is required' });
      }

      // Get Stripe settings from database
      const stripeSettings = await storage.getStripeSettings();
      if (!stripeSettings || !stripeSettings.secretKey) {
        return res.status(500).json({ error: 'Stripe configuration not found' });
      }

      // Initialize Stripe with secret key from database
      const stripe = new Stripe(stripeSettings.secretKey, {
        apiVersion: '2023-10-16',
      });

      // Get order details to calculate amount
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Convert order total to cents (Stripe requires amounts in smallest currency unit)
      // Try to get order total from various fields, with fallbacks
      let orderTotal = 0;
      
      // Parse order total from different possible fields
      if (order.finalTotal && !isNaN(parseFloat(order.finalTotal))) {
        orderTotal = parseFloat(order.finalTotal);
      } else if (order.total && !isNaN(parseFloat(order.total))) {
        orderTotal = parseFloat(order.total);
      } else if (order.subtotal && !isNaN(parseFloat(order.subtotal))) {
        orderTotal = parseFloat(order.subtotal);
      } else {
        // For demo purposes, use a default test amount
        orderTotal = 25.99;
      }
      
      const amountInCents = Math.round(orderTotal * 100);
      
      console.log('Payment initiation:', { orderId, orderTotal, amountInCents });

      // Create PaymentIntent with order details
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: order.currency?.toLowerCase() || 'hkd',
        metadata: {
          orderId: orderId.toString(),
          orderNumber: order.orderNumber || `ORDER-${orderId}`,
          customerEmail: order.customerEmail || '',
        },
        description: `Payment for order #${order.orderNumber || orderId}`,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      // Return client_secret for frontend payment processing
      res.json({
        client_secret: paymentIntent.client_secret,
        amount: amountInCents,
        currency: order.currency?.toLowerCase() || 'hkd',
      });

    } catch (error) {
      console.error('Error creating payment intent:', error);
      res.status(500).json({ 
        error: 'Failed to initiate payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Order status management for payment processing
  // Update order status after payment success
  app.post('/api/payments/confirm', async (req: Request, res: Response) => {
    try {
      const { orderId, paymentIntentId, status } = req.body;

      if (!orderId || !paymentIntentId || !status) {
        return res.status(400).json({ 
          error: 'Missing required fields: orderId, paymentIntentId, status' 
        });
      }

      // Get order details
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Update order status based on payment result
      if (status === 'succeeded') {
        // Payment successful - update order status and reserve inventory
        await storage.updateOrder(orderId, {
          status: 'paid',
          paymentIntentId: paymentIntentId,
          paidAt: new Date(),
        });

        // Reserve inventory for paid orders
        await reserveInventoryForOrder(storage, orderId);

        res.json({ 
          success: true, 
          message: 'Order payment confirmed and inventory reserved',
          orderId,
          status: 'paid'
        });

      } else if (status === 'requires_payment_method' || status === 'canceled') {
        // Payment failed - update order status but don't touch inventory
        await storage.updateOrder(orderId, {
          status: 'payment_failed',
          paymentIntentId: paymentIntentId,
          paymentFailedAt: new Date(),
        });

        res.json({ 
          success: true, 
          message: 'Order marked as payment failed',
          orderId,
          status: 'payment_failed'
        });

      } else {
        // Other payment statuses (processing, requires_action, etc.)
        await storage.updateOrder(orderId, {
          status: 'processing',
          paymentIntentId: paymentIntentId,
        });

        res.json({ 
          success: true, 
          message: 'Order status updated to processing',
          orderId,
          status: 'processing'
        });
      }

    } catch (error) {
      console.error('Error confirming payment:', error);
      res.status(500).json({ 
        error: 'Failed to confirm payment status',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Cancel order and restore inventory
  app.post('/api/orders/:orderId/cancel', async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      
      // Get order details
      const order = await storage.getOrder(orderId);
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

      // Cancel order and restore inventory if it was reserved
      await storage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      // Restore inventory if order was paid (inventory was reserved)
      if (order.status === 'paid') {
        await restoreInventoryForOrder(storage, orderId);
      }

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

  // Create order endpoint with proper initial status
  app.post('/api/orders/create', async (req: Request, res: Response) => {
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
      const createdOrder = await storage.createOrder(newOrder);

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
}