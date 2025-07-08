import { Express } from 'express';
import { adminAuth } from '../middleware/auth';
import Stripe from 'stripe';
import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';
import { stripeStorage } from '../storage/stripe';
import { customersStorage } from '../storage/customers';
import { executeTimeoutCleanup, getPendingTimeouts } from '../lib/database';

// Inventory management functions
async function reserveInventoryForOrder(orderId: number) {
  try {
    // Get order items
    const orderItems = await ordersStorage.getOrderItems(orderId);
    
    for (const item of orderItems) {
      // Get current product inventory
      const product = await productsStorage.getProduct(item.productId);
      if (!product) continue;

      // Calculate new inventory (subtract ordered quantity)
      const newInventory = (product.stockQuantity || 0) - item.quantity;
      
      // Update product inventory (using stock_quantity field)
      await productsStorage.updateProduct(item.productId, {
        stockQuantity: Math.max(0, newInventory) // Prevent negative inventory
      });

      console.log(`Reserved inventory for product ${item.productId}: ${item.quantity} units, new total: ${newInventory}`);
    }
  } catch (error) {
    console.error('Error reserving inventory for order:', orderId, error);
    throw error;
  }
}

async function restoreInventoryForOrder(orderId: number) {
  try {
    // Get order items
    const orderItems = await ordersStorage.getOrderItems(orderId);
    
    for (const item of orderItems) {
      // Get current product inventory
      const product = await productsStorage.getProduct(item.productId);
      if (!product) continue;

      // Calculate restored inventory (add back ordered quantity)
      const restoredInventory = (product.stockQuantity || 0) + item.quantity;
      
      // Update product inventory (using stock_quantity field)
      await productsStorage.updateProduct(item.productId, {
        stockQuantity: restoredInventory
      });

      console.log(`Restored inventory for product ${item.productId}: ${item.quantity} units, new total: ${restoredInventory}`);
    }
  } catch (error) {
    console.error('Error restoring inventory for order:', orderId, error);
    throw error;
  }
}

export function registerStripeRoutes(app: Express) {
  // Admin - Get Stripe settings
  app.get('/api/stripe-settings', adminAuth, async (req, res) => {
    try {
      const settings = await stripeStorage.getStripeSettings();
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

      const updatedSettings = await stripeStorage.updateStripeSettings({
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
      const settings = await stripeStorage.getStripeSettings();
      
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
      const { orderId, paymentMethodId } = req.body;
      
      if (!orderId) {
        return res.status(400).json({ error: 'Order ID is required' });
      }
      
      if (!paymentMethodId) {
        return res.status(400).json({ error: 'Payment method ID is required' });
      }

      // Get Stripe settings from database
      const stripeSettings = await stripeStorage.getStripeSettings();
      if (!stripeSettings || !stripeSettings.secretKey) {
        return res.status(500).json({ error: 'Stripe configuration not found' });
      }

      // Initialize Stripe with secret key from database
      const stripe = new Stripe(stripeSettings.secretKey, {
        apiVersion: '2023-10-16',
      });

      // Get order details to calculate amount
      const order = await ordersStorage.getOrder(orderId);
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

      // Get or create Stripe customer for this order
      let stripeCustomerId = null;
      
      if (order.customerId) {
        // Get customer from database to check for existing Stripe customer ID
        const customer = await customersStorage.getCustomer(order.customerId);
        
        if (customer?.stripeCustomerId) {
          // Use existing Stripe customer
          stripeCustomerId = customer.stripeCustomerId;
          console.log('Using existing Stripe customer:', stripeCustomerId);
        } else if (customer?.email) {
          // Create new Stripe customer
          try {
            const stripeCustomer = await stripe.customers.create({
              email: customer.email,
              name: customer.name || `${customer.firstName || ''} ${customer.lastName || ''}`.trim(),
              metadata: {
                customerId: order.customerId,
                orderNumber: order.orderNumber || `ORDER-${orderId}`,
              },
            });
            
            stripeCustomerId = stripeCustomer.id;
            
            // Save Stripe customer ID to database
            await customersStorage.updateCustomer(order.customerId, {
              stripeCustomerId: stripeCustomerId,
            });
            
            console.log('Created new Stripe customer:', stripeCustomerId, 'for email:', customer.email);
          } catch (error) {
            console.error('Error creating Stripe customer:', error);
            // Continue without customer - payment will still work
          }
        }
      }

      // Create PaymentIntent with order details, customer, and payment method
      const paymentIntentOptions: any = {
        amount: amountInCents,
        currency: order.currency?.toLowerCase() || 'hkd',
        payment_method: paymentMethodId,
        confirmation_method: 'manual',
        confirm: true,
        return_url: 'https://your-app.com/return', // This can be configured based on your app
        metadata: {
          orderId: orderId.toString(),
          orderNumber: order.orderNumber || `ORDER-${orderId}`,
          customerId: order.customerId || '',
          paymentMethodId: paymentMethodId,
        },
        description: `Payment for order #${order.orderNumber || orderId}`,
      };

      // Add customer to PaymentIntent if we have one
      if (stripeCustomerId) {
        paymentIntentOptions.customer = stripeCustomerId;
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentOptions);

      // Reserve inventory for this order during payment processing
      // This prevents other customers from purchasing the same items while user is entering OTP
      await reserveInventoryForOrder(orderId);
      console.log(`Inventory reserved for order ${orderId} during payment initiation`);

      // Note: Supabase timeout cleanup function runs automatically via scheduled job
      // No need to start individual timeouts - pg_cron handles this efficiently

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

  // Stripe webhook handler for payment events
  app.post('/api/webhooks/stripe', async (req, res) => {
    const sig = req.headers['stripe-signature'];

    let event;

    try {
      // Get webhook secret from stripe settings
      const stripeSettings = await stripeStorage.getStripeSettings();
      const endpointSecret = stripeSettings?.webhookSecret;

      if (!endpointSecret) {
        console.error('Stripe webhook secret not configured');
        return res.status(400).send('Webhook secret not configured');
      }

      // Verify webhook signature
      event = stripe.webhooks.constructEvent(req.body, sig!, endpointSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return res.status(400).send(`Webhook Error: ${err}`);
    }

    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntentSucceeded = event.data.object;
        await handlePaymentSuccess(paymentIntentSucceeded);
        break;
        
      case 'payment_intent.payment_failed':
        const paymentIntentFailed = event.data.object;
        await handlePaymentFailure(paymentIntentFailed);
        break;
        
      case 'payment_intent.canceled':
        const paymentIntentCanceled = event.data.object;
        await handlePaymentCancellation(paymentIntentCanceled);
        break;
        
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  });

  // Helper function to handle successful payments
  async function handlePaymentSuccess(paymentIntent: any) {
    try {
      const orderId = paymentIntent.metadata?.orderId;
      if (!orderId) {
        console.error('No orderId found in payment intent metadata');
        return;
      }

      // Get order details
      const order = await ordersStorage.getOrder(parseInt(orderId));
      if (!order) {
        console.error(`Order ${orderId} not found`);
        return;
      }

      // Update order status to paid
      await ordersStorage.updateOrder(parseInt(orderId), {
        status: 'paid',
        paymentIntentId: paymentIntent.id,
        paidAt: new Date(),
      });

      // Note: Payment succeeded - Supabase cleanup will skip this order automatically

      // Note: Inventory already reserved during payment initiation
      // No need to reserve again here to prevent double reduction

      console.log(`Payment successful for order ${orderId}, inventory reserved`);
    } catch (error) {
      console.error('Error handling payment success:', error);
    }
  }

  // Helper function to handle failed payments
  async function handlePaymentFailure(paymentIntent: any) {
    try {
      const orderId = paymentIntent.metadata?.orderId;
      if (!orderId) {
        console.error('No orderId found in payment intent metadata');
        return;
      }

      // Update order status to payment failed
      await ordersStorage.updateOrder(parseInt(orderId), {
        status: 'payment_failed',
        paymentIntentId: paymentIntent.id,
        paymentFailedAt: new Date(),
      });

      // Note: Payment failed - Supabase cleanup will skip this order automatically

      // Restore inventory since payment failed (was reserved during initiation)
      await restoreInventoryForOrder(parseInt(orderId));

      console.log(`Payment failed for order ${orderId}, inventory restored`);
    } catch (error) {
      console.error('Error handling payment failure:', error);
    }
  }

  // Helper function to handle payment cancellations
  async function handlePaymentCancellation(paymentIntent: any) {
    try {
      const orderId = paymentIntent.metadata?.orderId;
      if (!orderId) {
        console.error('No orderId found in payment intent metadata');
        return;
      }

      // Update order status to payment failed (treated same as failure)
      await ordersStorage.updateOrder(parseInt(orderId), {
        status: 'payment_failed',
        paymentIntentId: paymentIntent.id,
        paymentFailedAt: new Date(),
      });

      // Note: Payment canceled - Supabase cleanup will skip this order automatically

      // Restore inventory since payment was canceled (was reserved during initiation)
      await restoreInventoryForOrder(parseInt(orderId));

      console.log(`Payment canceled for order ${orderId}, inventory restored`);
    } catch (error) {
      console.error('Error handling payment cancellation:', error);
    }
  }

  // Enhanced order cancellation with inventory management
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

      // Cancel order and restore inventory if it was reserved
      await ordersStorage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      // Restore inventory if order was paid (inventory was reserved)
      if (order.status === 'paid') {
        await restoreInventoryForOrder(orderId);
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

  // Admin endpoint to monitor pending payment timeouts
  app.get('/api/admin/payment-timeouts', adminAuth, async (req, res) => {
    try {
      const data = await getPendingTimeouts();

      res.json({
        success: true,
        pendingPayments: data || [],
        count: data?.length || 0,
        message: data?.length > 0 ? `${data.length} orders pending payment` : 'No pending payments'
      });
    } catch (error) {
      console.error('Error fetching pending payment timeouts:', error);
      res.status(500).json({
        error: 'Failed to fetch pending payment timeouts',
        message: error instanceof Error ? error.message : 'Timeout service not available - check DATABASE_URL'
      });
    }
  });

  // Admin endpoint to force timeout cleanup
  app.post('/api/admin/payment-timeouts/cleanup', adminAuth, async (req, res) => {
    try {
      await executeTimeoutCleanup();

      res.json({
        success: true,
        message: 'Payment timeout cleanup completed successfully'
      });
    } catch (error) {
      console.error('Error running timeout cleanup:', error);
      res.status(500).json({
        error: 'Failed to run timeout cleanup',
        message: error instanceof Error ? error.message : 'Timeout service not available - check DATABASE_URL'
      });
    }
  });

  // Admin endpoint to get timeout statistics
  app.get('/api/admin/payment-timeouts/stats', adminAuth, async (req, res) => {
    try {
      const service = getTimeoutService();
      if (!service) {
        return res.status(503).json({
          error: 'Timeout service not available',
          message: 'Check DATABASE_URL configuration'
        });
      }

      const stats = await service.getTimeoutStatistics();
      res.json({
        success: true,
        statistics: stats
      });
    } catch (error) {
      console.error('Error fetching timeout statistics:', error);
      res.status(500).json({
        error: 'Failed to fetch timeout statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}