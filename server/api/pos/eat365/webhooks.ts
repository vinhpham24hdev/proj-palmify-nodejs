import express from 'express';
import crypto from 'crypto';
import { db } from '../../../db';
import { eat365Configs, products, orders } from '../../../../shared/schema';
import { eq } from 'drizzle-orm';

const router = express.Router();

// POST /api/pos/eat365/webhook - Handle webhooks from Eat 365
router.post<{}, any, any, any>('/webhook', async (req, res) => {
  try {
    console.log('Received Eat 365 webhook:', req.headers, Object.keys(req.body));
    
    // Get configuration to verify webhook secret
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config) {
      console.log('Eat 365 webhook rejected: No active configuration found');
      return res.status(400).json({
        error: 'Eat 365 integration not configured'
      });
    }

    // Verify webhook signature if secret is configured
    if (config.webhookSecret) {
      const signature = req.headers['x-eat365-signature'] as string;
      const expectedSignature = crypto
        .createHmac('sha256', config.webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (!signature || signature !== `sha256=${expectedSignature}`) {
        console.log('Eat 365 webhook rejected: Invalid signature');
        return res.status(401).json({
          error: 'Invalid webhook signature'
        });
      }
    }

    const { event_type, data } = req.body;
    
    console.log(`Processing Eat 365 webhook event: ${event_type}`);

    // Handle different webhook events
    switch (event_type) {
      case 'inventory.updated':
        await handleInventoryUpdate(data);
        break;
        
      case 'order.status_changed':
        await handleOrderStatusChange(data);
        break;
        
      case 'order.created':
        await handleOrderCreated(data);
        break;
        
      case 'product.updated':
        await handleProductUpdate(data);
        break;
        
      default:
        console.log(`Unhandled webhook event type: ${event_type}`);
    }

    // Update last sync time
    await db
      .update(eat365Configs)
      .set({
        lastSync: new Date(),
        updatedAt: new Date()
      })
      .where(eq(eat365Configs.id, config.id));

    res.json({ success: true });
    
  } catch (error: any) {
    console.error('Error processing Eat 365 webhook:', error);
    res.status(500).json({
      error: 'Failed to process webhook',
      message: error.message
    });
  }
});

// Handle inventory update webhook
async function handleInventoryUpdate(data: any) {
  try {
    console.log('Processing inventory update:', data);
    
    const { external_id, stock_quantity } = data;
    
    if (!external_id) {
      throw new Error('Missing external_id in inventory update');
    }

    // Update product inventory
    const result = await db
      .update(products)
      .set({
        stockQuantity: stock_quantity,
        updatedAt: new Date()
      })
      .where(eq(products.id, parseInt(external_id)));

    console.log(`Updated inventory for product ${external_id}: ${stock_quantity}`);
    
  } catch (error: any) {
    console.error('Error handling inventory update:', error);
    throw error;
  }
}

// Handle order status change webhook
async function handleOrderStatusChange(data: any) {
  try {
    console.log('Processing order status change:', data);
    
    const { external_id, status, tracking_number } = data;
    
    if (!external_id) {
      throw new Error('Missing external_id in order status change');
    }

    // Map Eat 365 status to our fulfillment status
    let fulfillmentStatus = 'unfulfilled';
    switch (status) {
      case 'confirmed':
      case 'preparing':
        fulfillmentStatus = 'partial';
        break;
      case 'ready':
      case 'delivered':
        fulfillmentStatus = 'fulfilled';
        break;
      case 'cancelled':
        fulfillmentStatus = 'cancelled';
        break;
    }

    // Update order status
    await db
      .update(orders)
      .set({
        fulfillmentStatus,
        trackingNumber: tracking_number || null,
        updatedAt: new Date()
      })
      .where(eq(orders.id, parseInt(external_id)));

    console.log(`Updated order ${external_id} status to ${fulfillmentStatus}`);
    
  } catch (error: any) {
    console.error('Error handling order status change:', error);
    throw error;
  }
}

// Handle order created webhook (from Eat 365 to our system)
async function handleOrderCreated(data: any) {
  try {
    console.log('Processing order created from Eat 365:', data);
    
    // This would handle orders created directly in Eat 365
    // that need to be synchronized back to our system
    
    const {
      order_number,
      customer_email,
      total_amount,
      currency,
      items,
      delivery_address
    } = data;

    // Create order in our system
    // This is a simplified version - you would need to implement
    // full order creation logic based on your schema
    
    console.log(`Would create order from Eat 365: ${order_number}`);
    
  } catch (error: any) {
    console.error('Error handling order creation:', error);
    throw error;
  }
}

// Handle product update webhook
async function handleProductUpdate(data: any) {
  try {
    console.log('Processing product update:', data);
    
    const { external_id, name, price, active } = data;
    
    if (!external_id) {
      throw new Error('Missing external_id in product update');
    }

    // Update product information
    await db
      .update(products)
      .set({
        name: name || undefined,
        price: price ? price.toString() : undefined,
        status: active ? 'active' : 'inactive',
        updatedAt: new Date()
      })
      .where(eq(products.id, parseInt(external_id)));

    console.log(`Updated product ${external_id} from Eat 365`);
    
  } catch (error: any) {
    console.error('Error handling product update:', error);
    throw error;
  }
}

export default router;