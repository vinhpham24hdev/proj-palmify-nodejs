import express from 'express';
import { db } from '../../../db';
import { eat365Configs, products } from '../../../../shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';
import tokenManager from './token-manager';

const router = express.Router();

// POST /api/pos/eat365/products/create - Create product in Eat365
router.post<{}, any, any, any>('/products/create', requireAuth, async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category_id,
      sku,
      barcode,
      image_url,
      status = 1, // 1 = active, 0 = inactive
      cost_price,
      weight,
      calories,
      allergens,
      ingredients,
      spice_level,
      preparation_time,
      external_id,
      is_takeout = true,
      is_dine_in = true,
      is_printing_to_kitchen = false,
      is_discount_excluded = false,
      is_recommended = false,
      is_track_quantity = true,
      remaining_quantity = 100,
      takeout_price,
      dine_in_price
    } = req.body;

    console.log('Creating product in Eat365:', { name, price, category_id });

    // Validate required fields
    if (!name || !price || !category_id) {
      console.log('Missing required fields:', { name: !!name, price: !!price, category_id: !!category_id });
      return res.status(400).json({
        success: false,
        message: 'Name, price, and category_id are required fields'
      });
    }

    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'Eat365 integration is not enabled or configured'
      });
    }

    // Get OAuth Bearer token
    const bearerToken = await tokenManager.getValidToken();

    // Prepare product data for Eat365 API based on successful Postman example
    const requestBody = {
      restaurant_code: config.restaurantCode, // Required field
      product: {
        type: 1, // Required field: 1 = regular product
        external_id: external_id || sku || `product_${Date.now()}`,
        category: {
          external_id: category_id // Use the actual category external_id from Eat365
        },
        name: typeof name === 'string' ? { en_US: name } : name,
        description: description ? (typeof description === 'string' ? { en_US: description } : description) : { en_US: name },
        price: {
          dine_in: dine_in_price ? Math.round(parseFloat(dine_in_price) * 100) : Math.round(price * 100),
          takeout: takeout_price ? Math.round(parseFloat(takeout_price) * 100) : Math.round(price * 100)
        },
        cost: cost_price ? Math.round(parseFloat(cost_price) * 100) : Math.round(price * 50), // Default to 50% of price if not provided
        is_takeout: Boolean(is_takeout),
        is_dine_in: Boolean(is_dine_in),
        is_printing_to_kitchen: Boolean(is_printing_to_kitchen),
        is_discount_excluded: Boolean(is_discount_excluded),
        ...(sku && { item_code: sku }),
        ...(barcode && { item_barcode: barcode }),
        ...(image_url && { image_url }),
        product_type: {
          id: 1 // Default product type
        },
        employee_role_enablements: [],
        application_permission: {},
        tax_group_id: 0,
        ordering_platform_permission: {
          is_foodpanda_supported: true,
          is_ubereat_supported: true,
          is_deliveroo_supported: true,
          is_deliverect_supported: true,
          is_grabfood_supported: true
        },
        is_waive_service_charge: true,
        start_time: Date.now(),
        has_end_time: false,
        is_recommended: Boolean(is_recommended),
        is_track_quantity: Boolean(is_track_quantity),
        remaining_quantity: is_track_quantity ? parseInt(remaining_quantity.toString()) || 100 : 100,
        modifier_list: [],
        bundled_item_list: []
      }
    };

    // Create product in Eat365
    const createUrl = `${config.apiUrl}/v2/product/add`;
    
    console.log('Making product creation request to:', createUrl);
    console.log('Request body:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(createUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log('Product creation response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Product creation failed:', response.status, errorText);
      
      let errorMessage = 'Failed to create product in Eat365';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch (e) {
        errorMessage += `: ${errorText.substring(0, 200)}`;
      }

      return res.status(response.status).json({
        success: false,
        message: errorMessage,
        details: errorText.substring(0, 500)
      });
    }

    const responseData = await response.json();
    console.log('Product created successfully:', responseData);

    res.json({
      success: true,
      message: 'Product created successfully in Eat365',
      data: {
        eat365_product_id: responseData.id,
        external_id: responseData.external_id,
        name: responseData.name,
        price: responseData.price,
        category_id: responseData.category_id,
        status: responseData.status,
        created_at: responseData.created_at || new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error creating product in Eat365:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product in Eat365',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/products/sync-from-local - Create Eat365 product from local product
router.post<{}, any, { productId: number; categoryId: number }, any>('/products/sync-from-local', requireAuth, async (req, res) => {
  try {
    const { productId, categoryId } = req.body;

    if (!productId || !categoryId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and Category ID are required'
      });
    }

    // Get local product
    const [localProduct] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!localProduct) {
      return res.status(404).json({
        success: false,
        message: 'Local product not found'
      });
    }

    if (localProduct.eat365ProductId) {
      return res.status(400).json({
        success: false,
        message: 'Product is already synced with Eat365'
      });
    }

    console.log('Syncing local product to Eat365:', localProduct.name);

    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'Eat365 integration is not enabled or configured'
      });
    }

    // Get OAuth Bearer token
    const bearerToken = await tokenManager.getValidToken();

    // Prepare product data - data must be wrapped in 'product' field
    const requestBody = {
      restaurant_code: config.restaurantCode, // Required field
      product: {
        name: { en_US: localProduct.name },
        description: localProduct.description ? { en_US: localProduct.description } : undefined,
        price: {
          takeout: Math.round(localProduct.price * 100),
          dine_in: Math.round(localProduct.price * 100)
        },
        category_id: categoryId,
        status: localProduct.isActive ? 1 : 0,
        type: 1, // Required field: 1 = regular product, 2 = combo, 3 = modifier
        external_id: localProduct.sku || `local_${localProduct.id}`,
        sku: localProduct.sku || undefined,
        weight: localProduct.weight || undefined,
        cost_price: localProduct.costPerItem ? Math.round(localProduct.costPerItem * 100) : undefined
      }
    };

    // Create product in Eat365
    const createUrl = `${config.apiUrl}/v2/product/add`;
    
    const response = await fetch(createUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Product sync failed:', response.status, errorText);
      
      return res.status(response.status).json({
        success: false,
        message: 'Failed to sync product to Eat365',
        details: errorText.substring(0, 500)
      });
    }

    const responseData = await response.json();
    console.log('Product synced successfully:', responseData);

    // Update local product with Eat365 ID
    const [updatedProduct] = await db
      .update(products)
      .set({
        eat365ProductId: responseData.id.toString(),
      })
      .where(eq(products.id, productId))
      .returning();

    res.json({
      success: true,
      message: 'Product synced successfully to Eat365',
      data: {
        local_product_id: updatedProduct.id,
        eat365_product_id: responseData.id,
        external_id: responseData.external_id,
        name: responseData.name,
        mapping_created: true
      }
    });

  } catch (error: any) {
    console.error('Error syncing product to Eat365:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to sync product to Eat365',
      error: error.message
    });
  }
});

// GET /api/pos/eat365/products/categories - Get Eat365 categories for product creation
router.get<{}, any, any, any>('/products/categories', requireAuth, async (req, res) => {
  try {
    console.log('Fetching Eat365 categories');

    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .where(eq(eat365Configs.enabled, true))
      .limit(1);

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'Eat365 integration is not enabled or configured'
      });
    }

    // Get OAuth Bearer token
    const bearerToken = await tokenManager.getValidToken();

    // Fetch categories from Eat365
    const categoriesUrl = `${config.apiUrl}/v2/menu/get?restaurant_code=${config.restaurantCode}`;
    
    const response = await fetch(categoriesUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to fetch categories:', response.status, errorText);
      
      return res.status(response.status).json({
        success: false,
        message: 'Failed to fetch categories from Eat365'
      });
    }

    const menuData = await response.json();
    
    const categories = (menuData.category_list || []).map((category: any) => ({
      id: category.id,
      external_id: category.external_id,
      name: category.name?.en_US || category.name?.zh_TW || 'Unknown Category',
      status: category.status,
      product_count: category.product_list ? category.product_list.length : 0
    }));

    res.json({
      success: true,
      message: 'Categories fetched successfully',
      data: {
        categories,
        total_categories: categories.length
      }
    });

  } catch (error: any) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

export default router;