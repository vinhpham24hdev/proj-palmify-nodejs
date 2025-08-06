import { db } from '../db';
import { products, Product, productCategories } from '../../shared/schema';
import { eq, and, gt, isNotNull, desc, asc, sql, inArray } from 'drizzle-orm';

export type SortBy = 'price' | 'price_low_to_high' | 'price_high_to_low' | 'name' | 'new' | 'newest' | 'createdAt';
export type SortOrder = 'asc' | 'desc';

export interface SaleProductsFilters {
  page: number;
  limit: number;
  sortBy: SortBy;
  sortOrder: SortOrder;
  brandId?: number;
  categoryId?: number;
}

export interface SaleProductsResult {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CategoryWithSales {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export class SaleProductsStorage {
  /**
   * Get products that are on sale (comparePrice > price)
   */
  async getSaleProducts(filters: SaleProductsFilters): Promise<SaleProductsResult> {
    const { page, limit, sortBy, sortOrder, brandId, categoryId } = filters;
    const offset = (page - 1) * limit;

    // Build where conditions for sale products
    const whereConditions = [
      isNotNull(products.comparePrice),
      gt(products.comparePrice, products.price),
      gt(products.comparePrice, 0),
      eq(products.isActive, true)
    ];

    if (brandId !== undefined) {
      whereConditions.push(eq(products.brandId, brandId));
    }

    // Add category filter if provided (requires subquery for many-to-many)
    if (categoryId !== undefined) {
      const productsInCategory = await db
        .select({ productId: productCategories.productId })
        .from(productCategories)
        .where(eq(productCategories.categoryId, categoryId));
      
      const productIds = productsInCategory.map(p => p.productId);
      if (productIds.length > 0) {
        whereConditions.push(inArray(products.id, productIds));
      } else {
        // No products in this category, return empty result
        return {
          products: [],
          total: 0,
          page,
          limit,
          totalPages: 0
        };
      }
    }

    // Determine sort field and direction
    const { orderField, orderDirection } = this.getSortConfiguration(sortBy, sortOrder);

    // Get sale products with pagination
    const saleProducts = await db
      .select({ product: products })
      .from(products)
      .where(and(...whereConditions))
      .orderBy(orderDirection)
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const totalCountQuery = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...whereConditions));

    const total = Number(totalCountQuery[0]?.count) || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      products: saleProducts.map(({ product }) => product),
      total,
      page,
      limit,
      totalPages
    };
  }

  /**
   * Get categories that contain products on sale
   */
  async getCategoriesWithSaleProducts(): Promise<CategoryWithSales[]> {
    const result = await db.execute(sql`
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
    
    return result.rows.map((category: any): CategoryWithSales => ({
      id: category.id,
      name: category.name,
      description: category.description,
      imageUrl: category.image_url,
      isActive: category.is_active,
      createdAt: category.created_at
    }));
  }

  /**
   * Configure sorting options for sale products
   */
  private getSortConfiguration(sortBy: SortBy, sortOrder: SortOrder) {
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

    return { orderField, orderDirection };
  }
}

export const saleProductsStorage = new SaleProductsStorage();