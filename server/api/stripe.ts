import { Express } from 'express';
import { IStorage } from '../storage';
import { adminAuth } from '../middleware/auth';
import Stripe from 'stripe';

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
}