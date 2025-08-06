import express from 'express';
import { db } from '../../db';
import { products, categories, brands, productCategories } from '../../../shared/schema';
import { eq, and, gt, isNotNull, desc, asc, sql } from 'drizzle-orm';

const router = express.Router();

// Types for sale products response
export interface SaleProduct {
  id: number;
  name: string;
  description: string | null;
  sku: string;
  price: number;
  comparePrice: number;
  discountPercentage: number;
  savingsAmount: number;
  imageUrl: string | null;
  categories: Array<{ id: number; name: string }> | null;
  brandId: number | null;
  brandName: string | null;
  stockAvailable: number;
  trackQuantity: boolean;
  continueSelling: boolean;
  isActive: boolean;
  createdAt: Date | null;
}

export interface SaleProductsResponse {
  products: SaleProduct[];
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
    const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
    const brandId = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;

    const offset = (page - 1) * limit;

    // Build where conditions for sale products
    const whereConditions = [
      isNotNull(products.comparePrice),
      gt(products.comparePrice, products.price),
      gt(products.comparePrice, 0),
      eq(products.isActive, true)
    ];

    // Add brand filter if provided
    if (brandId) {
      whereConditions.push(eq(products.brandId, brandId));
    }

    // Determine sort field (use products table fields only)
    let sortField;
    switch (sortBy) {
      case 'price':
        sortField = products.price;
        break;
      case 'name':
        sortField = products.name;
        break;
      case 'createdAt':
      default:
        sortField = products.createdAt;
        break;
    }

    const orderBy = sortOrder === 'asc' ? asc(sortField) : desc(sortField);

    // Get sale products with brand information first
    let saleProductsQuery = db
      .select({
        product: products,
        brandName: brands.name
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(and(...whereConditions));

    // Add category filter if provided (requires subquery for many-to-many)
    if (categoryId) {
      saleProductsQuery = saleProductsQuery.where(
        sql`${products.id} IN (
          SELECT product_id FROM product_categories WHERE category_id = ${categoryId}
        )`
      );
    }

    const saleProducts = await saleProductsQuery
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    let totalCountQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...whereConditions));

    if (categoryId) {
      totalCountQuery = totalCountQuery.where(
        sql`${products.id} IN (
          SELECT product_id FROM product_categories WHERE category_id = ${categoryId}
        )`
      );
    }

    const totalResult = await totalCountQuery;
    const total = totalResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    // Get categories for each product
    const productIds = saleProducts.map(p => p.product.id);
    const productCategoriesData = productIds.length > 0 ? await db
      .select({
        productId: productCategories.productId,
        categoryId: categories.id,
        categoryName: categories.name
      })
      .from(productCategories)
      .innerJoin(categories, eq(productCategories.categoryId, categories.id))
      .where(sql`${productCategories.productId} IN (${productIds.join(',')})`) : [];

    // Group categories by product ID
    const categoriesByProduct = productCategoriesData.reduce((acc, item) => {
      if (!acc[item.productId]) {
        acc[item.productId] = [];
      }
      acc[item.productId].push({ id: item.categoryId, name: item.categoryName });
      return acc;
    }, {} as Record<number, Array<{ id: number; name: string }>>);

    // Format response
    const formattedSaleProducts: SaleProduct[] = saleProducts.map(({ product, brandName }) => {
      const discountPercentage = Math.round(((product.comparePrice! - product.price) / product.comparePrice!) * 100);
      const savingsAmount = product.comparePrice! - product.price;

      return {
        id: product.id,
        name: product.name,
        description: product.description,
        sku: product.sku,
        price: product.price,
        comparePrice: product.comparePrice!,
        discountPercentage,
        savingsAmount,
        imageUrl: product.imageUrl,
        categories: categoriesByProduct[product.id] || [],
        brandId: product.brandId,
        brandName,
        stockAvailable: product.stockAvailable,
        trackQuantity: product.trackQuantity,
        continueSelling: product.continueSelling,
        isActive: product.isActive,
        createdAt: product.createdAt
      };
    });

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

export default router;