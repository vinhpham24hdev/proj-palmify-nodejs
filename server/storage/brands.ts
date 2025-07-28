import type { Brand, InsertBrand, Product } from "../../shared/schema";
import { db } from "../db";
import { brands, products, productCategories } from "../../shared/schema";
import { eq, and, sql } from "drizzle-orm";

export interface BrandProductsQueryOptions {
  page?: number;
  limit?: number;
  categoryId?: number;
}

export interface PaginatedBrandProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  brandId: number;
  categoryId?: number;
}

export interface IBrandsStorage {
  getBrands(): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(brand: InsertBrand): Promise<Brand>;
  updateBrand(id: number, updates: Partial<InsertBrand>): Promise<Brand | undefined>;
  deleteBrand(id: number): Promise<boolean>;
  getBrandProducts(brandId: number, options?: BrandProductsQueryOptions): Promise<PaginatedBrandProductsResponse>;
}

export class DatabaseBrandsStorage implements IBrandsStorage {
  async getBrands(): Promise<Brand[]> {
    const result = await db.select().from(brands).orderBy(brands.name);
    return result;
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const result = await db.select().from(brands).where(eq(brands.id, id));
    return result[0] || undefined;
  }

  async createBrand(brand: InsertBrand): Promise<Brand> {
    const result = await db.insert(brands).values(brand).returning();
    return result[0];
  }

  async updateBrand(id: number, updates: Partial<InsertBrand>): Promise<Brand | undefined> {
    const result = await db
      .update(brands)
      .set(updates)
      .where(eq(brands.id, id))
      .returning();
    return result[0] || undefined;
  }

  async deleteBrand(id: number): Promise<boolean> {
    const result = await db.delete(brands).where(eq(brands.id, id));
    return result.rowCount > 0;
  }

  async getBrandProducts(brandId: number, options?: BrandProductsQueryOptions): Promise<PaginatedBrandProductsResponse> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;
    const categoryId = options?.categoryId;

    // Build base query conditions
    let whereConditions: any[] = [eq(products.brandId, brandId)];
    
    // Add category filter if provided
    if (categoryId) {
      // Join with productCategories to filter by category
      const categoryFilterQuery = db
        .select({ productId: productCategories.productId })
        .from(productCategories)
        .where(eq(productCategories.categoryId, categoryId));
      
      whereConditions.push(
        sql`${products.id} IN ${categoryFilterQuery}`
      );
    }

    const whereClause = whereConditions.length === 1 
      ? whereConditions[0] 
      : and(...whereConditions);

    // Get total count
    const countQuery = db
      .select({ count: sql<string>`count(*)` })
      .from(products)
      .where(whereClause);
    
    const [{ count: totalString }] = await countQuery;
    const total = parseInt(totalString, 10);

    // Get paginated products
    const paginatedProducts = await db
      .select()
      .from(products)
      .where(whereClause)
      .limit(limit)
      .offset(offset)
      .orderBy(products.name);

    return {
      products: paginatedProducts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      brandId,
      categoryId
    };
  }
}

// Create singleton instance
export const brandsStorage = new DatabaseBrandsStorage();