import { Express, Request, Response } from 'express';
import { adminAuth, AuthenticatedRequest } from '../middleware/auth';
import Stripe from 'stripe';
import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';
import { stripeStorage } from '../storage/stripe';
import { customersStorage } from '../storage/customers';
import { executeTimeoutCleanup, getPendingTimeouts } from '../lib/database';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { orders } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import InventoryService from '../services/inventoryService';
import { paymentMethodsStorage } from '../storage/payments';
import { PaymentProcessingService } from '../services/paymentProcessingService';
import {
  GetStripeSettingsParams,
  GetStripeSettingsResponse,
  GetStripeSettingsRequestBody,
  GetStripeSettingsQuery,
  UpdateStripeSettingsParams,
  UpdateStripeSettingsRequestBody,
  UpdateStripeSettingsResponse,
  UpdateStripeSettingsQuery,
  GetPublishableKeyParams,
  GetPublishableKeyRequestBody,
  GetPublishableKeyResponse,
  GetPublishableKeyQuery,
  InitiatePaymentParams,
  InitiatePaymentRequestBody,
  InitiatePaymentResponse,
  InitiatePaymentQuery,
  StripeWebhookParams,
  StripeWebhookRequestBody,
  StripeWebhookResponse,
  StripeWebhookQuery,
  CancelOrderParams,
  CancelOrderRequestBody,
  CancelOrderResponse,
  CancelOrderQuery,
  GetPaymentTimeoutsParams,
  GetPaymentTimeoutsRequestBody,
  GetPaymentTimeoutsResponse,
  GetPaymentTimeoutsQuery,
  PaymentTimeoutCleanupParams,
  PaymentTimeoutCleanupRequestBody,
  PaymentTimeoutCleanupResponse,
  PaymentTimeoutCleanupQuery,
  GetPaymentTimeoutStatsParams,
  GetPaymentTimeoutStatsRequestBody,
  GetPaymentTimeoutStatsResponse,
  GetPaymentTimeoutStatsQuery
} from '../../types/stripe';

// Currency mapping function for Stripe compatibility
function mapCurrencyForStripe(currency?: string): string {
  if (!currency) return 'hkd';
  
  const currencyMap: { [key: string]: string } = {
    'HK': 'hkd',
    'HKD': 'hkd', 
    'USD': 'usd',
    'US': 'usd',
    'GBP': 'gbp',
    'GB': 'gbp',
    'EUR': 'eur',
    'EU': 'eur',
    'AUD': 'aud',
    'AU': 'aud',
    'JPY': 'jpy',
    'JP': 'jpy',
    'CAD': 'cad',
    'CA': 'cad',
    'MO': 'hkd',  // Macau uses HKD
    'MAC': 'hkd'
  };
  
  const upperCurrency = currency.toUpperCase();
  return currencyMap[upperCurrency] || currency.toLowerCase();
}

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
      const productObj = product as unknown as Record<string, unknown>;
      const newInventory = ((productObj.stockAvailable as number) || 0) - item.quantity;
      
      // Update product inventory (using stockAvailable field)
      await productsStorage.updateProduct(item.productId, {
        stockAvailable: Math.max(0, newInventory) // Prevent negative inventory
      } as any);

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
      const productObj = product as unknown as Record<string, unknown>;
      const restoredInventory = ((productObj.stockAvailable as number) || 0) + item.quantity;
      
      // Update product inventory (using stockAvailable field)
      await productsStorage.updateProduct(item.productId, {
        stockAvailable: restoredInventory
      } as any);

      console.log(`Restored inventory for product ${item.productId}: ${item.quantity} units, new total: ${restoredInventory}`);
    }
  } catch (error) {
    console.error('Error restoring inventory for order:', orderId, error);
    throw error;
  }
}

export function registerStripeRoutes(app: Express) {
  // Admin - Get Stripe settings
  app.get<GetStripeSettingsParams, GetStripeSettingsResponse, GetStripeSettingsRequestBody, GetStripeSettingsQuery>('/api/stripe-settings', adminAuth, async (req: AuthenticatedRequest<GetStripeSettingsParams, GetStripeSettingsResponse, GetStripeSettingsRequestBody, GetStripeSettingsQuery>, res: Response<GetStripeSettingsResponse>) => {
    try {
      const settings = await stripeStorage.getStripeSettings();
      if (!settings) {
        return res.status(404).json({ error: 'Stripe settings not found' } as GetStripeSettingsResponse);
      }
      res.json(settings as GetStripeSettingsResponse);
    } catch (error) {
      console.error('Error fetching Stripe settings:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe settings' } as GetStripeSettingsResponse);
    }
  });

  // Admin - Update Stripe settings
  app.patch<UpdateStripeSettingsParams, UpdateStripeSettingsResponse, UpdateStripeSettingsRequestBody, UpdateStripeSettingsQuery>('/api/stripe-settings', adminAuth, async (req: AuthenticatedRequest<UpdateStripeSettingsParams, UpdateStripeSettingsResponse, UpdateStripeSettingsRequestBody, UpdateStripeSettingsQuery>, res: Response<UpdateStripeSettingsResponse>) => {
    try {
      const { 
        publishableKey, 
        secretKey, 
        testMode, 
        webhookSecret,
        livePublishableKey,
        liveSecretKey,
        liveWebhookSecret
      } = req.body;
      
      // Validate current mode requirements
      const currentKeys = testMode 
        ? { publishable: publishableKey, secret: secretKey }
        : { publishable: livePublishableKey, secret: liveSecretKey };

      if (!currentKeys.publishable || !currentKeys.secret) {
        const mode = testMode ? 'test' : 'live';
        return res.status(400).json({ 
          error: `${mode.charAt(0).toUpperCase() + mode.slice(1)} mode publishable key and secret key are required` 
        } as UpdateStripeSettingsResponse);
      }

      const updatedSettings = await stripeStorage.updateStripeSettings({
        publishableKey: publishableKey || '',
        secretKey: secretKey || '',
        testMode: testMode || false,
        webhookSecret: webhookSecret || '',
        livePublishableKey: livePublishableKey || '',
        liveSecretKey: liveSecretKey || '',
        liveWebhookSecret: liveWebhookSecret || ''
      });

      res.json(updatedSettings as UpdateStripeSettingsResponse);
    } catch (error) {
      console.error('Error updating Stripe settings:', error);
      res.status(500).json({ error: 'Failed to update Stripe settings' } as UpdateStripeSettingsResponse);
    }
  });

  // Public - Get Stripe publishable key (no auth required for frontend payment processing)
  app.get<GetPublishableKeyParams, GetPublishableKeyResponse, GetPublishableKeyRequestBody, GetPublishableKeyQuery>('/api/stripe/publishable-key', async (req: Request<GetPublishableKeyParams, GetPublishableKeyResponse, GetPublishableKeyRequestBody, GetPublishableKeyQuery>, res: Response<GetPublishableKeyResponse>) => {
    try {
      const settings = await stripeStorage.getStripeSettings();
      
      if (!settings || !settings.publishableKey) {
        return res.status(404).json({ error: 'Stripe configuration not found' } as GetPublishableKeyResponse);
      }
      
      // Only return the publishable key and test mode - never expose secret key
      res.json({
        publishableKey: settings.publishableKey,
        testMode: settings.testMode
      } as GetPublishableKeyResponse);
    } catch (error) {
      console.error('Error fetching Stripe publishable key:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe configuration' } as GetPublishableKeyResponse);
    }
  });

  // Helper function to calculate order amount in cents
  const calculateOrderAmount = (order: unknown): number => {
    const orderObj = order as Record<string, unknown>;
    if (!orderObj.finalTotal) {
      throw new Error(`Order ${orderObj.id} missing required finalTotal field`);
    }
    
    const amount = parseFloat(orderObj.finalTotal.toString());
    
    if (isNaN(amount) || amount <= 0) {
      throw new Error(`Order ${orderObj.id} has invalid finalTotal: ${orderObj.finalTotal}`);
    }
    
    console.log(`Order ${orderObj.id} total calculation:`, {
      finalTotal: orderObj.finalTotal,
      amountInCents: Math.round(amount * 100)
    });
    
    // Convert to cents for Stripe (multiply by 100)
    return Math.round(amount * 100);
  };

  // Helper function to get or create Stripe customer
  const getOrCreateStripeCustomer = async (stripe: unknown, order: unknown): Promise<string | null> => {
    const orderObj = order as Record<string, unknown>;
    if (!orderObj.customerId) return null;

    const customer = await customersStorage.getCustomer(orderObj.customerId as string);
    if (!customer) return null;

    // Return existing Stripe customer ID
    if (customer.stripeCustomerId) {
      return customer.stripeCustomerId;
    }

    // Create new Stripe customer if email exists
    if (customer.email) {
      try {
        const stripeObj = stripe as { customers: { create: (data: unknown) => Promise<{ id: string }> } };
        const stripeCustomer = await stripeObj.customers.create({
          email: customer.email,
          name: customer.name || `${customer.firstName || ''} ${customer.lastName || ''}`.trim(),
          metadata: {
            customerId: orderObj.customerId as string,
            orderNumber: (orderObj.orderNumber as string) || `ORDER-${orderObj.id}`,
          },
        });

        // Save Stripe customer ID to database
        await customersStorage.updateCustomer(orderObj.customerId as string, {
          stripeCustomerId: stripeCustomer.id,
        } as any);

        return stripeCustomer.id;
      } catch (error) {
        console.error('Error creating Stripe customer:', error);
        return null;
      }
    }

    return null;
  };

  // Clean payment initiation endpoint - creates PaymentIntent for mobile clients
  app.post<InitiatePaymentParams, InitiatePaymentResponse, InitiatePaymentRequestBody, InitiatePaymentQuery>('/api/payments/initiate', async (req: Request<InitiatePaymentParams, InitiatePaymentResponse, InitiatePaymentRequestBody, InitiatePaymentQuery>, res: Response<InitiatePaymentResponse>) => {
    try {
      const { orderId, paymentMethodId } = req.body;
      
      // Validate required parameters
      if (!orderId) {
        return res.status(400).json({ 
          error: 'Missing required parameter: orderId'
        } as InitiatePaymentResponse);
      }

      // Get Stripe configuration
      const stripeSettings = await stripeStorage.getStripeSettings();
      if (!stripeSettings?.secretKey) {
        return res.status(500).json({ error: 'Stripe configuration not found' } as InitiatePaymentResponse);
      }

      const stripe = new Stripe(stripeSettings.secretKey, { apiVersion: '2025-06-30.basil' });

      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' } as InitiatePaymentResponse);
      }

      // Calculate payment amount
      const amountInCents = calculateOrderAmount(order);
      
      // Get or create Stripe customer
      const stripeCustomerId = await getOrCreateStripeCustomer(stripe, order);

      // Prepare metadata including discount information if available
      const metadata: Record<string, string> = {
        orderId: orderId.toString(),
        orderNumber: order.orderNumber || `ORDER-${orderId}`,
        customerId: order.customerId || '',
      };

      // Add enhanced discount metadata from order's applied discounts
      try {
        if (order.appliedDiscounts && Array.isArray(order.appliedDiscounts) && order.appliedDiscounts.length > 0) {
          metadata.hasDiscounts = 'true';
          
          // Calculate total discount amount from applied discounts
          const totalDiscountAmount = order.appliedDiscounts.reduce((sum, discount) => 
            sum + (discount.discountAmount || 0), 0);
          metadata.discountAmount = totalDiscountAmount.toString();
          
          metadata.appliedDiscountsCount = order.appliedDiscounts.length.toString();
          
          // Store applied discounts for webhook processing
          metadata.appliedDiscounts = JSON.stringify(order.appliedDiscounts);
          
          // Add individual discount codes for easier reference
          const discountCodes = order.appliedDiscounts.map(d => d.code).filter(Boolean);
          if (discountCodes.length > 0) {
            metadata.discountCodes = discountCodes.join(', ');
          }
        }
      } catch (error) {
        console.error('Error preparing discount metadata:', error);
      }

      // Create PaymentIntent with conditional confirmation
      const paymentIntentData: Record<string, unknown> = {
        amount: amountInCents,
        currency: mapCurrencyForStripe(order.currency || 'HKD'),
        metadata,
        description: `Payment for order #${order.orderNumber || orderId}`,
      };

      if (stripeCustomerId) {
        paymentIntentData.customer = stripeCustomerId;
      }

      // Only confirm immediately if payment method is provided
      if (paymentMethodId) {
        paymentIntentData.payment_method = paymentMethodId;
        paymentIntentData.confirm = true;
        paymentIntentData.confirmation_method = 'automatic';
        paymentIntentData.return_url = 'https://your-app.com/payment/return';
      } else {
        // For mobile clients that will attach payment method later
        paymentIntentData.confirmation_method = 'manual';
      }

      const stripeObj = stripe as { paymentIntents: { create: (data: unknown) => Promise<{ id: string; status: string; client_secret: string }> } };
      const paymentIntent = await stripeObj.paymentIntents.create(paymentIntentData);

      // Update order with PaymentIntent ID for tracking and webhook processing
      try {
        await ordersStorage.updateOrder(orderId, {
          paymentIntentId: paymentIntent.id
        });
      } catch (error) {
        console.error('Error updating order with PaymentIntent ID:', error);
        // Continue with payment creation even if database update fails
      }

      // Handle inventory for integration payments during payment processing
      const paymentMethod = order.paymentMethodId ? 
        await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId) : null;

      if (paymentMethod?.type === 'integration') {
        // For integration payments: move available stock to reserved
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = orderItems
          .filter(item => item.productId && item.quantity > 0)
          .map(item => ({
            productId: item.productId!,
            quantity: item.quantity,
            orderId: orderId,
            notes: `Integration payment initiated: ${order.orderNumber}`
          }));

        if (inventoryUpdates.length > 0) {
          await InventoryService.decreaseAvailableIncreaseReserved(inventoryUpdates);
          console.log(`Moved ${inventoryUpdates.length} available items to reserved for integration payment order ${orderId}`);
        }
      }
      // For manual payments, inventory is handled during fulfillment, not during payment initiation

      console.log(`PaymentIntent created with status: ${paymentIntent.status}`);

      // If payment succeeded immediately, update order status to paid and finalize inventory
      if (paymentIntent.status === 'succeeded') {
        try {
          console.log(`PaymentIntent ${paymentIntent.id} succeeded immediately, updating order ${orderId} to paid status`);
          
          // Use direct SQL to avoid timestamp issues with Drizzle ORM
          const updateResult = await db
            .update(orders)
            .set({ 
              status: 'paid',
              paidAt: sql`now()`
            })
            .where(eq(orders.id, orderId))
            .returning();
          
          console.log(`Order ${orderId} automatically marked as paid (PaymentIntent succeeded immediately)`, updateResult);

          // Use centralized PaymentProcessingService for immediate success
          if (paymentMethod?.type === 'integration') {
            await PaymentProcessingService.handlePaymentSuccess(orderId, paymentIntent.id);
            console.log(`Processed immediate payment success for order ${orderId} using centralized service`);
          }
        } catch (error) {
          console.error('Error updating order status to paid:', error);
          // Continue even if status update fails - webhook will handle it
        }
      }

      // Build response object
      const response: Record<string, unknown> = {
        amount: amountInCents,
        currency: mapCurrencyForStripe(order.currency || 'HKD'),
        payment_intent_id: paymentIntent.id,
        status: paymentIntent.status
      };

      // Only return client_secret if payment is not successful
      if (paymentIntent.status !== 'succeeded') {
        response.client_secret = paymentIntent.client_secret;
      }

      res.json(response as InitiatePaymentResponse);

    } catch (error) {
      console.error('Payment initiation failed:', error);
      res.status(500).json({ 
        error: 'Failed to initiate payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      } as InitiatePaymentResponse);
    }
  });

  // Stripe webhook handler for payment events
  app.post<StripeWebhookParams, StripeWebhookResponse, StripeWebhookRequestBody, StripeWebhookQuery>('/api/webhooks/stripe', async (req: Request<StripeWebhookParams, StripeWebhookResponse, StripeWebhookRequestBody, StripeWebhookQuery>, res: Response<StripeWebhookResponse>) => {
    const sig = req.headers['stripe-signature'];

    let event;

    try {
      // Get Stripe settings including webhook secret
      const stripeSettings = await stripeStorage.getStripeSettings();
      const endpointSecret = stripeSettings?.webhookSecret;

      if (!endpointSecret) {
        console.error('Stripe webhook secret not configured');
        return res.status(400).json({ error: 'Webhook secret not configured' } as StripeWebhookResponse);
      }

      // Initialize Stripe with secret key for webhook verification
      if (!stripeSettings?.secretKey) {
        console.error('Stripe secret key not configured');
        return res.status(400).json({ error: 'Stripe secret key not configured' } as StripeWebhookResponse);
      }

      const stripe = new Stripe(stripeSettings.secretKey);

      // Verify webhook signature
      const stripeObj = stripe as { webhooks: { constructEvent: (body: unknown, sig: string, secret: string) => unknown } };
      const sigStr = Array.isArray(sig) ? sig[0] : sig;
      event = stripeObj.webhooks.constructEvent(req.body, sigStr!, endpointSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return res.status(400).json({ error: `Webhook Error: ${err}` } as StripeWebhookResponse);
    }

    // Handle the event using centralized payment processing service
    const eventObj = event as Record<string, unknown>;
    switch (eventObj.type) {
      case 'payment_intent.succeeded':
        const dataSucceeded = (eventObj.data as Record<string, unknown>);
        const paymentIntentSucceeded = (dataSucceeded.object as Record<string, unknown>);
        const metadataSucceeded = (paymentIntentSucceeded.metadata as Record<string, unknown>);
        const orderIdSucceeded = metadataSucceeded?.orderId as string;
        if (orderIdSucceeded) {
          await PaymentProcessingService.handlePaymentSuccess(parseInt(orderIdSucceeded), paymentIntentSucceeded.id as string);
        } else {
          console.error('No orderId found in payment intent metadata for succeeded payment');
        }
        break;
        
      case 'payment_intent.payment_failed':
        const dataFailed = (eventObj.data as Record<string, unknown>);
        const paymentIntentFailed = (dataFailed.object as Record<string, unknown>);
        const metadataFailed = (paymentIntentFailed.metadata as Record<string, unknown>);
        const orderIdFailed = metadataFailed?.orderId as string;
        if (orderIdFailed) {
          const lastError = (paymentIntentFailed.last_payment_error as Record<string, unknown>);
          await PaymentProcessingService.handlePaymentFailure(parseInt(orderIdFailed), (lastError?.message as string) || 'Payment failed');
        } else {
          console.error('No orderId found in payment intent metadata for failed payment');
        }
        break;
        
      case 'payment_intent.canceled':
        const dataCanceled = (eventObj.data as Record<string, unknown>);
        const paymentIntentCanceled = (dataCanceled.object as Record<string, unknown>);
        const metadataCanceled = (paymentIntentCanceled.metadata as Record<string, unknown>);
        const orderIdCanceled = metadataCanceled?.orderId as string;
        if (orderIdCanceled) {
          await PaymentProcessingService.handlePaymentCancellation(parseInt(orderIdCanceled), 'Payment cancelled by customer');
        } else {
          console.error('No orderId found in payment intent metadata for cancelled payment');
        }
        break;
        
      default:
        console.log(`Unhandled event type ${eventObj.type}`);
    }

    res.json({ received: true } as StripeWebhookResponse);
  });





  // Enhanced order cancellation with inventory management
  app.post<CancelOrderParams, CancelOrderResponse, CancelOrderRequestBody, CancelOrderQuery>('/api/orders/:orderId/cancel', async (req: Request<CancelOrderParams, CancelOrderResponse, CancelOrderRequestBody, CancelOrderQuery>, res: Response<CancelOrderResponse>) => {
    try {
      const orderId = parseInt(req.params.orderId);
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' } as CancelOrderResponse);
      }

      // Only allow cancellation for unpaid or processing orders
      if (!['pending', 'processing', 'payment_failed'].includes(order.status)) {
        return res.status(400).json({ 
          error: 'Cannot cancel order',
          message: `Orders with status '${order.status}' cannot be cancelled`
        } as CancelOrderResponse);
      }

      // Cancel order and restore inventory if it was reserved
      await ordersStorage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
      } as any);

      // Restore inventory if order was paid (inventory was reserved)
      if (order.status === 'paid') {
        await restoreInventoryForOrder(orderId);
      }

      res.json({ 
        success: true, 
        message: 'Order cancelled successfully',
        orderId,
        status: 'cancelled'
      } as CancelOrderResponse);

    } catch (error) {
      console.error('Error cancelling order:', error);
      res.status(500).json({ 
        error: 'Failed to cancel order',
        message: error instanceof Error ? error.message : 'Unknown error'
      } as CancelOrderResponse);
    }
  });

  // Admin endpoint to monitor pending payment timeouts
  app.get<GetPaymentTimeoutsParams, GetPaymentTimeoutsResponse, GetPaymentTimeoutsRequestBody, GetPaymentTimeoutsQuery>('/api/admin/payment-timeouts', adminAuth, async (req: AuthenticatedRequest<GetPaymentTimeoutsParams, GetPaymentTimeoutsResponse, GetPaymentTimeoutsRequestBody, GetPaymentTimeoutsQuery>, res: Response<GetPaymentTimeoutsResponse>) => {
    try {
      const data = await getPendingTimeouts();

      res.json({
        success: true,
        pendingPayments: data || [],
        count: data?.length || 0,
        message: data?.length > 0 ? `${data.length} orders pending payment` : 'No pending payments'
      } as GetPaymentTimeoutsResponse);
    } catch (error) {
      console.error('Error fetching pending payment timeouts:', error);
      res.status(500).json({
        error: 'Failed to fetch pending payment timeouts',
        message: error instanceof Error ? error.message : 'Timeout service not available - check DATABASE_URL'
      } as GetPaymentTimeoutsResponse);
    }
  });

  // Admin endpoint to force timeout cleanup
  app.post<PaymentTimeoutCleanupParams, PaymentTimeoutCleanupResponse, PaymentTimeoutCleanupRequestBody, PaymentTimeoutCleanupQuery>('/api/admin/payment-timeouts/cleanup', adminAuth, async (req: AuthenticatedRequest<PaymentTimeoutCleanupParams, PaymentTimeoutCleanupResponse, PaymentTimeoutCleanupRequestBody, PaymentTimeoutCleanupQuery>, res: Response<PaymentTimeoutCleanupResponse>) => {
    try {
      await executeTimeoutCleanup();

      res.json({
        success: true,
        message: 'Payment timeout cleanup completed successfully'
      } as PaymentTimeoutCleanupResponse);
    } catch (error) {
      console.error('Error running timeout cleanup:', error);
      res.status(500).json({
        error: 'Failed to run timeout cleanup',
        message: error instanceof Error ? error.message : 'Timeout service not available - check DATABASE_URL'
      } as PaymentTimeoutCleanupResponse);
    }
  });

  // Admin endpoint to get timeout statistics
  app.get<GetPaymentTimeoutStatsParams, GetPaymentTimeoutStatsResponse, GetPaymentTimeoutStatsRequestBody, GetPaymentTimeoutStatsQuery>('/api/admin/payment-timeouts/stats', adminAuth, async (req: AuthenticatedRequest<GetPaymentTimeoutStatsParams, GetPaymentTimeoutStatsResponse, GetPaymentTimeoutStatsRequestBody, GetPaymentTimeoutStatsQuery>, res: Response<GetPaymentTimeoutStatsResponse>) => {
    try {
      // Note: getTimeoutService is not available in the current architecture
      // Return basic timeout statistics instead
      const pendingPayments = await getPendingTimeouts();
      const stats = {
        totalPendingPayments: pendingPayments?.length || 0,
        lastChecked: new Date().toISOString(),
        isEnabled: true
      };
      res.json({
        success: true,
        statistics: stats
      } as GetPaymentTimeoutStatsResponse);
    } catch (error) {
      console.error('Error fetching timeout statistics:', error);
      res.status(500).json({
        error: 'Failed to fetch timeout statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      } as GetPaymentTimeoutStatsResponse);
    }
  });
}