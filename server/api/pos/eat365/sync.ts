import express from 'express';
import { db } from '../../../db';
import { eat365Configs, products, orders, collections, productCollections } from '../../../../shared/schema';
import { eq, and, or, gt } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';
import tokenManager from './token-manager';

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
        // Get OAuth Bearer token using token manager
        const bearerToken = await tokenManager.getValidToken();

        // Fetch menu using Bearer token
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

    // Return combined data for manual mapping
    res.json({
      success: true,
      data: {
        ourProducts: ourProducts.map(p => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          price: p.price,
          eat365ProductId: p.eat365ProductId,
          isActive: p.isActive,
        })),
        eat365Products,
        mappingStats: {
          totalOurProducts: ourProducts.length,
          totalEat365Products: eat365Products.length,
          mappedProducts: ourProducts.filter(p => p.eat365ProductId).length,
          unmappedProducts: ourProducts.filter(p => !p.eat365ProductId).length,
        }
      }
    });

  } catch (error: any) {
    console.error('Error in products comparison:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products for comparison',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/sync/save-mapping - Save product mapping
router.post<{}, any, { productId: number; eat365ProductId: string }, any>('/sync/save-mapping', requireAuth, async (req, res) => {
  try {
    const { productId, eat365ProductId } = req.body;

    if (!productId || !eat365ProductId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and Eat365 Product ID are required'
      });
    }

    // Update the product with the Eat365 mapping
    const [updatedProduct] = await db
      .update(products)
      .set({
        eat365ProductId: eat365ProductId,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    console.log(`Mapped product ${productId} to Eat365 product ${eat365ProductId}`);

    res.json({
      success: true,
      message: 'Product mapping saved successfully',
      data: {
        productId: updatedProduct.id,
        productName: updatedProduct.name,
        eat365ProductId: updatedProduct.eat365ProductId,
      }
    });

  } catch (error: any) {
    console.error('Error saving product mapping:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save product mapping',
      error: error.message
    });
  }
});

export default router;