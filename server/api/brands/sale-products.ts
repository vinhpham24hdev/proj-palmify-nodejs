import express from 'express';
import { db } from '../../db';
import { products, categories, brands, productCategories } from '../../../shared/schema';
import { eq, and, gt, isNotNull, desc, asc, sql } from 'drizzle-orm';
import { ShopProduct } from '../../../types/shopProducts';

const router = express.Router();

export interface BrandCategorySaleProductsResponse {
  products: ShopProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  brandInfo: {
    id: number;
    name: string;
    description?: string | null;
  } | null;
  categoryInfo: {
    id: number;
    name: string;
    description?: string | null;
  } | null;
}

// GET /api/brands/:brandId/categories/:categoryId/sale-products
router.get('/:brandId/categories/:categoryId/sale-products', async (req, res) => {
  try {
    const brandId = parseInt(req.params.brandId);
    const categoryId = parseInt(req.params.categoryId);
    
    // Parse query parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortOrder = req.query.sortOrder as string || 'desc';

    const offset = (page - 1) * limit;

    // Validate parameters
    if (isNaN(brandId) || isNaN(categoryId)) {
      return res.status(400).json({
        error: 'Invalid brand ID or category ID',
        message: 'Both brand ID and category ID must be valid numbers'
      });
    }

    // Get brand and category info
    const [brandInfo] = await db
      .select()
      .from(brands)
      .where(eq(brands.id, brandId))
      .limit(1);

    const [categoryInfo] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    // Build where conditions for sale products
    const whereConditions = [
      isNotNull(products.comparePrice),
      gt(products.comparePrice, products.price),
      gt(products.comparePrice, 0),
      eq(products.isActive, true),
      eq(products.brandId, brandId)
    ];

    // Determine sort field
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

    // Get sale products for the specific brand and category
    const saleProductsQuery = db
      .select({
        product: products,
        brandName: brands.name
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(and(...whereConditions));

    // Add category filter using subquery for many-to-many relationship
    const categoryFilter = sql`${products.id} IN (
      SELECT product_id FROM product_categories WHERE category_id = ${categoryId}
    )`;

    const baseQuery = saleProductsQuery.where(categoryFilter);
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...whereConditions))
      .where(categoryFilter);

    const saleProducts = await baseQuery
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const totalResult = await countQuery;
    const total = totalResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    // Get all categories for each product (in case products belong to multiple categories)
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

    // Format response to match ShopProduct interface
    const formattedSaleProducts: ShopProduct[] = saleProducts.map(({ product, brandName }) => {
      const productCategories = categoriesByProduct[product.id] || [];
      
      return {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        comparePrice: product.comparePrice,
        images: product.imageUrl ? [product.imageUrl] : [],
        category: productCategories.length > 0 ? productCategories[0].name : null,
        brand: brandName,
        collection: null,
        isActive: product.isActive,
        stock: product.stockAvailable,
        createdAt: product.createdAt
      };
    });

    const response: BrandCategorySaleProductsResponse = {
      products: formattedSaleProducts,
      total,
      page,
      limit,
      totalPages,
      brandInfo: brandInfo || null,
      categoryInfo: categoryInfo || null
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching brand category sale products:', error);
    res.status(500).json({
      error: 'Failed to fetch brand category sale products',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/brands/:brandId/sale-products - Sale products for a specific brand (all categories)
router.get('/:brandId/sale-products', async (req, res) => {
  try {
    const brandId = parseInt(req.params.brandId);
    
    // Parse query parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortOrder = req.query.sortOrder as string || 'desc';

    const offset = (page - 1) * limit;

    // Validate parameters
    if (isNaN(brandId)) {
      return res.status(400).json({
        error: 'Invalid brand ID',
        message: 'Brand ID must be a valid number'
      });
    }

    // Get brand info
    const [brandInfo] = await db
      .select()
      .from(brands)
      .where(eq(brands.id, brandId))
      .limit(1);

    if (!brandInfo) {
      return res.status(404).json({
        error: 'Brand not found',
        message: `Brand with ID ${brandId} does not exist`
      });
    }

    // Build where conditions for sale products
    const whereConditions = [
      isNotNull(products.comparePrice),
      gt(products.comparePrice, products.price),
      gt(products.comparePrice, 0),
      eq(products.isActive, true),
      eq(products.brandId, brandId)
    ];

    // Determine sort field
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

    // Get sale products for the specific brand
    const saleProducts = await db
      .select({
        product: products,
        brandName: brands.name
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(and(...whereConditions))
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...whereConditions));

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

    // Format response to match ShopProduct interface
    const formattedSaleProducts: ShopProduct[] = saleProducts.map(({ product, brandName }) => {
      const productCategories = categoriesByProduct[product.id] || [];
      
      return {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        comparePrice: product.comparePrice,
        images: product.imageUrl ? [product.imageUrl] : [],
        category: productCategories.length > 0 ? productCategories[0].name : null,
        brand: brandName,
        collection: null,
        isActive: product.isActive,
        stock: product.stockAvailable,
        createdAt: product.createdAt
      };
    });

    const response = {
      products: formattedSaleProducts,
      total,
      page,
      limit,
      totalPages,
      brandInfo
    };

    res.json(response);

  } catch (error) {
    console.error('Error fetching brand sale products:', error);
    res.status(500).json({
      error: 'Failed to fetch brand sale products',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;