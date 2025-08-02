import express from 'express';
import { db } from '../../../db';
import { eat365Configs, products, orders, collections, productCollections } from '../../../../shared/schema';
import { eq, and, or, gt } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';

const router = express.Router();

// GET /api/pos/eat365/sync/products-compare - Get products from both systems for manual mapping
router.get<{}, any, any, any>('/sync/products-compare', requireAuth, async (req, res) => {
  try {
    console.log('Fetching products for manual mapping comparison');
    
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

    // Get our products (active ones suitable for POS)
    const ourProducts = await db
      .select()
      .from(products)
      .where(eq(products.isActive, true));

    // Get Eat365 products via API call
    let eat365Products: Array<{
      id: string;
      name: string;
      sku: string;
      price: number;
    }> = [];

    try {
      // Get configuration to retrieve API credentials
      const [config] = await db
        .select()
        .from(eat365Configs)
        .limit(1);

      if (config?.apiKey && config?.storeId && config?.restaurantCode) {
        // Step 1: Get OAuth Bearer token - try multiple endpoint formats
        const possibleTokenUrls = [
          `${config.apiUrl}/oauth/token`,
          `${config.apiUrl}/o/oauth2/token`,
          `${config.apiUrl}/token`,
          `${config.apiUrl}/auth/token`
        ];
        
        let tokenResponse;
        let tokenUrl;
        
        for (const url of possibleTokenUrls) {
          tokenUrl = url;
          console.log('Trying OAuth endpoint:', tokenUrl);
          console.log('Using Store ID (client_id):', config.storeId);
          
          try {
            // Try JSON format first
            tokenResponse = await fetch(tokenUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                grant_type: 'client_credentials',
                client_id: config.storeId,
                client_secret: config.apiKey,
              }),
            });
            
            console.log(`OAuth response from ${tokenUrl}:`, tokenResponse.status);
            
            if (tokenResponse.ok) {
              console.log('Found working OAuth endpoint:', tokenUrl);
              break;
            }
            
            // If JSON didn't work, try form-encoded
            tokenResponse = await fetch(tokenUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: config.storeId,
                client_secret: config.apiKey,
              }),
            });
            
            console.log(`OAuth form response from ${tokenUrl}:`, tokenResponse.status);
            
            if (tokenResponse.ok) {
              console.log('Found working OAuth endpoint with form encoding:', tokenUrl);
              break;
            }
            
          } catch (error) {
            console.log(`Failed to reach ${tokenUrl}:`, error.message);
            continue;
          }
        }

        console.log('OAuth response status:', tokenResponse.status);
        console.log('OAuth response headers:', Object.fromEntries(tokenResponse.headers.entries()));

        if (!tokenResponse.ok) {
          const responseText = await tokenResponse.text();
          console.warn('OAuth failed with status:', tokenResponse.status);
          console.warn('OAuth response body:', responseText);
          throw new Error(`OAuth authentication failed: ${tokenResponse.status} - ${responseText.substring(0, 200)}`);
        }

        const responseText = await tokenResponse.text();
        console.log('OAuth response body:', responseText.substring(0, 500));
        
        let tokenData;
        try {
          tokenData = JSON.parse(responseText);
        } catch (e) {
          console.error('Failed to parse OAuth response as JSON:', responseText.substring(0, 200));
          throw new Error('OAuth endpoint returned invalid JSON response');
        }
        const bearerToken = tokenData.access_token;

        if (!bearerToken) {
          console.warn('No access token received from OAuth');
          throw new Error('No access token received');
        }

        // Step 2: Fetch menu using Bearer token
        const menuUrl = `${config.apiUrl}/menu/get?restaurant_code=${config.restaurantCode}`;
        
        console.log('Making menu request to:', menuUrl);
        console.log('Using Bearer token:', bearerToken ? 'Present' : 'Missing');
        
        const menuResponse = await fetch(menuUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${bearerToken}`,
            'Content-Type': 'application/json',
          },
        });

        console.log('Menu response status:', menuResponse.status);
        console.log('Menu response headers:', Object.fromEntries(menuResponse.headers.entries()));

        if (menuResponse.ok) {
          const menuResponseText = await menuResponse.text();
          console.log('Menu response body (first 500 chars):', menuResponseText.substring(0, 500));
          
          let menuData;
          try {
            menuData = JSON.parse(menuResponseText);
          } catch (e) {
            console.error('Failed to parse menu response as JSON:', menuResponseText.substring(0, 200));
            throw new Error('Menu API returned invalid JSON response');
          }
          
          // Extract products from the category list
          if (menuData.category_list && Array.isArray(menuData.category_list)) {
            eat365Products = menuData.category_list.flatMap((category: any) => 
              (category.product_list || []).map((product: any) => ({
                id: product.external_id || product.id.toString(),
                name: product.name?.en_US || product.name?.zh_TW || 'Unknown Product',
                sku: product.external_id || product.id.toString(),
                price: (product.price?.takeout || product.price?.dine_in || 0) / 100, // Convert cents to dollars
              }))
            );
            
            console.log(`Fetched ${eat365Products.length} products from Eat365`);
          }
        } else {
          const errorText = await menuResponse.text();
          console.warn('Failed to fetch Eat365 menu:', menuResponse.status, menuResponse.statusText);
          console.warn('Menu error response:', errorText.substring(0, 200));
        }
      } else {
        console.warn('Eat365 API credentials not fully configured - need apiKey, storeId, and restaurantCode');
      }
    } catch (error) {
      console.error('Error fetching Eat365 products:', error);
    }

    res.json({
      success: true,
      data: {
        ourProducts: ourProducts.map(p => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          price: p.price,
          stockAvailable: p.stockAvailable,
          eat365ProductId: p.eat365ProductId,
          imageUrl: p.imageUrl
        })),
        eat365Products,
        mappings: ourProducts
          .filter(p => p.eat365ProductId)
          .map(p => ({
            ourProductId: p.id,
            eat365ProductId: p.eat365ProductId
          }))
      }
    });
    
  } catch (error: any) {
    console.error('Error fetching products for comparison:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products for comparison',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/sync/save-mapping - Save manual product mappings
router.post<{}, any, any, any>('/sync/save-mapping', requireAuth, async (req, res) => {
  try {
    console.log('Saving manual product mappings');
    
    const mappings = req.body.mappings as Array<{
      ourProductId: number;
      eat365ProductId: string;
    }>;

    if (!Array.isArray(mappings)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid mappings format'
      });
    }

    // Save each mapping
    for (const mapping of mappings) {
      await db
        .update(products)
        .set({ 
          eat365ProductId: mapping.eat365ProductId || null
        })
        .where(eq(products.id, mapping.ourProductId));
    }

    console.log(`Saved ${mappings.length} product mappings`);

    res.json({
      success: true,
      message: `Successfully saved ${mappings.length} product mappings`
    });
    
  } catch (error: any) {
    console.error('Error saving product mappings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save product mappings',
      error: error.message
    });
  }
});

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
    // This includes products from collections marked for POS or products with available stock
    const allProducts = await db
      .select()
      .from(products)
      .leftJoin(productCollections, eq(products.id, productCollections.productId))
      .leftJoin(collections, eq(productCollections.collectionId, collections.id))
      .where(
        and(
          eq(products.isActive, true),
          or(
            eq(collections.pointOfSale, true), // Products in POS-enabled collections
            gt(products.stockAvailable, 0) // Or products with available stock
          )
        )
      );

    console.log(`Found ${allProducts.length} products to sync`);
    
    // Extract products from the join result
    const productsToSync = allProducts.map(result => result.products);

    const syncResults = {
      total: productsToSync.length,
      synced: 0,
      failed: 0,
      errors: [] as string[]
    };

    // Sync products in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < productsToSync.length; i += batchSize) {
      const batch = productsToSync.slice(i, i + batchSize);
      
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
      if (i + batchSize < productsToSync.length) {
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