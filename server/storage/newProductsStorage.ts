import { db } from '../db';
import { products, Product, productCategories } from '../../shared/schema';
import { eq, and, gte, desc, asc, sql, inArray } from 'drizzle-orm';

export type NewProductsSortBy = 'createdAt' | 'name' | 'price' | 'newest';
export type NewProductsSortOrder = 'asc' | 'desc';

export interface NewProductsFilters {
  page: number;
  limit: number;
  sortBy: NewProductsSortBy;
  sortOrder: NewProductsSortOrder;
  brandId?: number;
  categoryId?: number;
}

export interface NewProductsResult {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class NewProductsStorage {
  /**
   * Get products uploaded within the last month
   */
  async getNewProducts(filters: NewProductsFilters): Promise<NewProductsResult> {
    const { page, limit, sortBy, sortOrder, brandId, categoryId } = filters;
    const offset = (page - 1) * limit;

    // Calculate date 1 month ago
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    // Build where conditions for new products (last month)
    const whereConditions = [
      gte(products.createdAt, oneMonthAgo),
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

    // Get new products with pagination
    const newProducts = await db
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
      products: newProducts.map(({ product }) => product),
      total,
      page,
      limit,
      totalPages
    };
  }

  /**
   * Configure sorting options for new products
   */
  private getSortConfiguration(sortBy: NewProductsSortBy, sortOrder: NewProductsSortOrder) {
    let orderField;
    let orderDirection;
    
    switch (sortBy) {
      case 'price':
        orderField = products.price;
        orderDirection = sortOrder === 'asc' ? asc(orderField) : desc(orderField);
        break;
      case 'name':
        orderField = products.name;
        orderDirection = sortOrder === 'asc' ? asc(orderField) : desc(orderField);
        break;
      case 'newest':
      case 'createdAt':
      default:
        orderField = products.createdAt;
        orderDirection = sortOrder === 'asc' ? asc(orderField) : desc(orderField);
        break;
    }

    return { orderField, orderDirection };
  }
}

export const newProductsStorage = new NewProductsStorage();