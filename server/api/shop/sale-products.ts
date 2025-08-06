import express from 'express';
import { db } from '../../db';
import { products, categories, brands, productCategories } from '../../../shared/schema';
import { eq, and, gt, isNotNull, desc, asc, sql, inArray } from 'drizzle-orm';

const router = express.Router();

// Import standard shop product types
import { ShopProduct } from '../../../types/shopProducts';

export interface SaleProductsResponse {
  products: ShopProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// GET /api/shop/sale-products - Get all products on sale
router.get('/', async (req, res) => {
  try {
    // Parse query parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortOrder = req.query.sortOrder as string || 'desc';
    const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;

    const offset = (page - 1) * limit;

    // Build base query for sale products (simplified)
    let baseQuery = db
      .select({
        product: products,
        brandName: brands.name
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(and(
        isNotNull(products.comparePrice),
        gt(products.comparePrice, products.price),
        gt(products.comparePrice, 0),
        eq(products.isActive, true),
        ...(brandId ? [eq(products.brandId, brandId)] : [])
      ));

    // Apply ordering with enhanced sort options
    let orderField;
    let orderDirection;
    
    switch (sortBy) {
      case 'price':
      case 'price_low_to_high':
        orderField = products.price;
        orderDirection = asc(orderField);
        break;
      case 'price_high_to_low':
        orderField = products.price;
        orderDirection = desc(orderField);
        break;
      case 'name':
        orderField = products.name;
        orderDirection = sortOrder === 'asc' ? asc(orderField) : desc(orderField);
        break;
      case 'new':
      case 'newest':
        orderField = products.createdAt;
        orderDirection = desc(orderField);
        break;
      case 'createdAt':
      default:
        orderField = products.createdAt;
        orderDirection = sortOrder === 'asc' ? asc(orderField) : desc(orderField);
        break;
    }

    // Get sale products with pagination
    const saleProducts = await baseQuery
      .orderBy(orderDirection)
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalCountQuery = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(
        isNotNull(products.comparePrice),
        gt(products.comparePrice, products.price),
        gt(products.comparePrice, 0),
        eq(products.isActive, true),
        ...(brandId ? [eq(products.brandId, brandId)] : [])
      ));

    const total = Number(totalCountQuery[0]?.count) || 0;
    const totalPages = Math.ceil(total / limit);

    // Format response to match ShopProduct interface
    const formattedSaleProducts: ShopProduct[] = saleProducts.map(({ product, brandName }) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      comparePrice: product.comparePrice,
      images: product.imageUrl ? [product.imageUrl] : [],
      category: null, // Will be enhanced later
      brand: brandName,
      collection: null,
      isActive: product.isActive,
      stock: product.stockAvailable,
      createdAt: product.createdAt
    }));

    const response: SaleProductsResponse = {
      products: formattedSaleProducts,
      total,
      page,
      limit,
      totalPages
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching sale products:', error);
    res.status(500).json({
      error: 'Failed to fetch sale products',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/shop/sale-products/stats - Get sale products statistics
router.get('/stats', async (req, res) => {
  try {
    // Get total sale products count
    const totalSaleProductsQuery = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(
        isNotNull(products.comparePrice),
        gt(products.comparePrice, products.price),
        gt(products.comparePrice, 0),
        eq(products.isActive, true)
      ));

    const totalSaleProducts = totalSaleProductsQuery[0]?.count || 0;

    // Get average discount percentage
    const avgDiscountQuery = await db
      .select({
        avgDiscount: sql<number>`AVG(((compare_price - price) / compare_price) * 100)`
      })
      .from(products)
      .where(and(
        isNotNull(products.comparePrice),
        gt(products.comparePrice, products.price),
        gt(products.comparePrice, 0),
        eq(products.isActive, true)
      ));

    const avgDiscountPercentage = Math.round(avgDiscountQuery[0]?.avgDiscount || 0);

    // Get highest discount product
    const highestDiscountQuery = await db
      .select({
        id: products.id,
        name: products.name,
        price: products.price,
        comparePrice: products.comparePrice,
        discountPercentage: sql<number>`((compare_price - price) / compare_price) * 100`
      })
      .from(products)
      .where(and(
        isNotNull(products.comparePrice),
        gt(products.comparePrice, products.price),
        gt(products.comparePrice, 0),
        eq(products.isActive, true)
      ))
      .orderBy(desc(sql`((compare_price - price) / compare_price) * 100`))
      .limit(1);

    const highestDiscountProduct = highestDiscountQuery[0] || null;

    res.json({
      totalSaleProducts,
      avgDiscountPercentage,
      highestDiscountProduct: highestDiscountProduct ? {
        ...highestDiscountProduct,
        discountPercentage: Math.round(highestDiscountProduct.discountPercentage)
      } : null
    });

  } catch (error) {
    console.error('Error fetching sale products stats:', error);
    res.status(500).json({
      error: 'Failed to fetch sale products statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/shop/sale-products/categories - Get categories that have products on sale
router.get('/categories', async (req, res) => {
  try {
    // Get categories that have products on sale using direct SQL query for better performance
    const saleCategories = await db.execute(sql`
      SELECT DISTINCT c.id, c.name, c.description, c.image_url, c.is_active, c.created_at
      FROM categories c
      JOIN product_categories pc ON c.id = pc.category_id
      JOIN products p ON p.id = pc.product_id
      WHERE p.compare_price IS NOT NULL 
        AND p.compare_price > p.price 
        AND p.compare_price > 0
        AND p.is_active = true
      ORDER BY c.name
    `);
    
    // Transform database field names to camelCase for mobile app compatibility
    const formattedCategories = saleCategories.rows.map((category: any) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      imageUrl: category.image_url,
      isActive: category.is_active,
      createdAt: category.created_at
    }));
    
    res.json(formattedCategories);
  } catch (error) {
    console.error("Error getting sale product categories:", error);
    res.status(500).json({ 
      error: "Failed to fetch sale product categories",
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;