import express from 'express';
import { db } from '../../../db';
import { eat365Configs, products, orders, collections, productCollections } from '../../../../shared/schema';
import { eq, and, or, gt } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';

const router = express.Router();

// POST /api/pos/eat365/sync/products - Sync products to Eat 365
router.post<{}, any, any, any>('/sync/products', requireAuth, async (req, res) => {
  try {
    console.log('Starting product sync to Eat 365');
    
    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'Eat 365 integration is not enabled or configured'
      });
    }

    if (!config.syncProducts) {
      return res.status(400).json({
        success: false,
        message: 'Product sync is not enabled in configuration'
      });
    }

    // Get products that are available for Point of Sale
    // This includes products from collections marked for POS or products with inventory > 0
    const allProducts = await db
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
        price: products.price,
        imageUrl: products.imageUrl,
        sku: products.sku,
        inventory: products.inventory,
        isActive: products.isActive,
        categoryId: products.categoryId,
        weight: products.weight,
        dimensions: products.dimensions,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt
      })
      .from(products)
      .leftJoin(productCollections, eq(products.id, productCollections.productId))
      .leftJoin(collections, eq(productCollections.collectionId, collections.id))
      .where(
        and(
          eq(products.isActive, true),
          or(
            eq(collections.pointOfSale, true), // Products in POS-enabled collections
            gt(products.inventory, 0) // Or products with available inventory
          )
        )
      );

    console.log(`Found ${allProducts.length} products to sync`);

    const syncResults = {
      total: allProducts.length,
      synced: 0,
      failed: 0,
      errors: [] as string[]
    };

    // Sync products in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < allProducts.length; i += batchSize) {
      const batch = allProducts.slice(i, i + batchSize);
      
      for (const product of batch) {
        try {
          await syncProductToEat365(config, product);
          syncResults.synced++;
          console.log(`Synced product: ${product.name}`);
        } catch (error: any) {
          syncResults.failed++;
          syncResults.errors.push(`${product.name}: ${error.message}`);
          console.error(`Failed to sync product ${product.name}:`, error.message);
        }
      }
      
      // Small delay between batches
      if (i + batchSize < allProducts.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Update last sync time
    await db
      .update(eat365Configs)
      .set({
        lastSync: new Date(),
        updatedAt: new Date()
      })
      .where(eq(eat365Configs.id, config.id));

    console.log('Product sync completed:', syncResults);

    res.json({
      success: true,
      message: `Product sync completed: ${syncResults.synced} synced, ${syncResults.failed} failed`,
      data: syncResults
    });
    
  } catch (error: any) {
    console.error('Error during product sync:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to sync products to Eat 365',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/sync/orders - Sync orders to Eat 365
router.post<{}, any, any, any>('/sync/orders', requireAuth, async (req, res) => {
  try {
    console.log('Starting order sync to Eat 365');
    
    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config || !config.syncOrders) {
      return res.status(400).json({
        success: false,
        message: 'Order sync is not enabled'
      });
    }

    // Get recent unfulfilled orders (last 24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.fulfillmentStatus, 'unfulfilled'));

    console.log(`Found ${recentOrders.length} orders to sync`);

    const syncResults = {
      total: recentOrders.length,
      synced: 0,
      failed: 0,
      errors: [] as string[]
    };

    for (const order of recentOrders) {
      try {
        await syncOrderToEat365(config, order);
        syncResults.synced++;
        console.log(`Synced order: ${order.orderNumber}`);
      } catch (error: any) {
        syncResults.failed++;
        syncResults.errors.push(`${order.orderNumber}: ${error.message}`);
        console.error(`Failed to sync order ${order.orderNumber}:`, error.message);
      }
    }

    res.json({
      success: true,
      message: `Order sync completed: ${syncResults.synced} synced, ${syncResults.failed} failed`,
      data: syncResults
    });
    
  } catch (error: any) {
    console.error('Error during order sync:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to sync orders to Eat 365',
      error: error.message
    });
  }
});

// Helper function to sync a product to Eat 365
async function syncProductToEat365(config: any, product: any) {
  const apiUrl = config.apiUrl.endsWith('/') ? config.apiUrl.slice(0, -1) : config.apiUrl;
  const endpoint = `${apiUrl}/stores/${config.storeId}/products`;
  
  const productData = {
    external_id: product.id.toString(),
    name: product.name,
    description: product.description,
    price: parseFloat(product.price),
    category: product.categoryId,
    sku: product.sku,
    stock_quantity: product.stockQuantity,
    images: product.imageUrl ? [product.imageUrl] : [],
    active: product.isActive
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(productData)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }

  return await response.json();
}

// Helper function to sync an order to Eat 365
async function syncOrderToEat365(config: any, order: any) {
  const apiUrl = config.apiUrl.endsWith('/') ? config.apiUrl.slice(0, -1) : config.apiUrl;
  const endpoint = `${apiUrl}/stores/${config.storeId}/orders`;
  
  const orderData = {
    external_id: order.id.toString(),
    order_number: order.orderNumber,
    customer_email: order.customerEmail,
    total_amount: parseFloat(order.totalAmount),
    currency: 'USD', // Default currency
    status: 'pending',
    items: [], // Would need to fetch order items separately
    delivery_address: {
      street: order.shippingAddress?.street,
      city: order.shippingAddress?.city,
      state: order.shippingAddress?.state,
      postal_code: order.shippingAddress?.postalCode,
      country: order.shippingAddress?.country,
    },
    created_at: order.createdAt
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderData)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }

  return await response.json();
}

export default router;