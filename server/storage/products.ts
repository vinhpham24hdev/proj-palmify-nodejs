import { eq, desc, and, sql, or, isNull, like, asc } from 'drizzle-orm';
import { db } from '../db';
import { products, brands, categories, productCategories, type Product, type InsertProduct } from '../../shared/schema';

export interface IProductsStorage {
  // Product CRUD - Simple version for backward compatibility
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(productData: InsertProduct): Promise<Product>;
  updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;
  getProductsByCollection(collectionId: number): Promise<Product[]>;
  getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  
  // Product category management
  createProductCategories(productId: number, categoryIds: number[]): Promise<void>;
  clearProductCategories(productId: number): Promise<void>;
}

class DatabaseProductsStorage implements IProductsStorage {
  // Helper method to add brand names and categories to products
  private async addBrandNamesAndCategoriesToProducts(products: Product[]): Promise<any[]> {
    const brandsResult = await db.select().from(brands);
    const brandMap = new Map(brandsResult.map(b => [b.id, b.name]));
    
    // Get product categories with category names
    const productCategoriesResult = await db
      .select({
        productId: productCategories.productId,
        categoryId: productCategories.categoryId,
        categoryName: categories.name,
      })
      .from(productCategories)
      .leftJoin(categories, eq(productCategories.categoryId, categories.id));
    
    // Group categories by product ID
    const productCategoriesMap = new Map<number, any[]>();
    productCategoriesResult.forEach(pc => {
      if (!productCategoriesMap.has(pc.productId)) {
        productCategoriesMap.set(pc.productId, []);
      }
      productCategoriesMap.get(pc.productId)!.push({
        id: pc.categoryId,
        name: pc.categoryName,
      });
    });
    
    return products.map(product => ({
      ...product,
      brand: product.brandId ? brandMap.get(product.brandId) || null : null,
      categories: productCategoriesMap.get(product.id) || [],
    }));
  }
  async getProducts(): Promise<Product[]> {
    return await this.addBrandNamesAndCategoriesToProducts(
      await db.select().from(products)
    );
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [result] = await db
      .select()
      .from(products)
      .where(eq(products.id, id));
    
    if (!result) return undefined;
    
    // Use helper method to get brand and categories
    const [enrichedProduct] = await this.addBrandNamesAndCategoriesToProducts([result]);
    return enrichedProduct;
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(productData).returning();
    return product;
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    const [product] = await db
      .update(products)
      .set(productData)
      .where(eq(products.id, id))
      .returning();
    return product || undefined;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return result.rowCount > 0;
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    // For now, return all products - collection filtering would require collection relationships
    const result = await db.select().from(products);
    return await this.addBrandNamesAndCategoriesToProducts(result);
  }

  async getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page, limit, search, category, brand, collection, sortBy, sortOrder } = params;
    const offset = (page - 1) * limit;

    let query = db
      .select()
      .from(products);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(products);

    // Apply filters
    const filters = [];
    if (search) {
      filters.push(
        or(
          like(products.name, `%${search}%`),
          like(products.description, `%${search}%`)
        )
      );
    }
    // Category filtering with product_categories table join
    if (category && category !== "__all__") {
      const categoryId = Number(category);
      if (!isNaN(categoryId)) {
        // Join with productCategories table to filter by category
        const categorySubquery = db
          .select({ productId: productCategories.productId })
          .from(productCategories)
          .where(eq(productCategories.categoryId, categoryId));
        
        // Use EXISTS clause to filter products that have the category
        const existsClause = sql`${products.id} IN (${categorySubquery})`;
        filters.push(existsClause);
      }
    }
    if (brand && brand !== "__all__") {
      // Only filter by brand ID since we don't have brands table joined
      if (!isNaN(Number(brand))) {
        filters.push(eq(products.brandId, Number(brand)));
      }
      // If brand is a name string, we would need to join brands table first
      // For now, skip brand name filtering to avoid SQL errors
    }
    if (collection && collection !== "__all__") {
      filters.push(like(products.collections, `%${collection}%`));
    }

    if (filters.length > 0) {
      const whereClause = filters.length === 1 ? filters[0] : and(...filters);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    }

    // Apply sorting
    const orderBy = sortOrder === 'asc' ? asc : desc;
    const sortColumn = sortBy === 'name' ? products.name : 
                      sortBy === 'price' ? products.price : 
                      products.createdAt;
    query = query.orderBy(orderBy(sortColumn));

    // Apply pagination
    query = query.limit(limit).offset(offset);

    const [productsResult, countResult] = await Promise.all([
      query,
      countQuery
    ]);

    const total = countResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      products: await this.addBrandNamesAndCategoriesToProducts(productsResult),
      total,
      page,
      limit,
      totalPages
    };
  }

  async createProductCategories(productId: number, categoryIds: number[]): Promise<void> {
    if (categoryIds.length === 0) return;
    
    const values = categoryIds.map(categoryId => ({
      productId,
      categoryId
    }));
    
    await db.insert(productCategories).values(values);
  }

  async clearProductCategories(productId: number): Promise<void> {
    await db.delete(productCategories).where(eq(productCategories.productId, productId));
  }
}

class MemoryProductsStorage implements IProductsStorage {
  private products: Map<number, Product> = new Map();
  private currentProductId = 1;

  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const product: Product = {
      ...productData,
      id: this.currentProductId++,
      createdAt: new Date(),
    };
    this.products.set(product.id, product);
    return product;
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    const existing = this.products.get(id);
    if (!existing) return undefined;

    const updated: Product = { ...existing, ...productData };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    // For now, return all products - collection filtering would require collection relationships
    return Array.from(this.products.values());
  }

  async getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page, limit, search, category, brand, collection, sortBy, sortOrder } = params;
    let filteredProducts = Array.from(this.products.values());

    // Apply filters
    if (search) {
      const searchLower = search.toLowerCase();
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(searchLower) ||
        (product.description && product.description.toLowerCase().includes(searchLower))
      );
    }
    if (category && category !== "__all__") {
      filteredProducts = filteredProducts.filter(product => product.category === category);
    }
    if (brand && brand !== "__all__") {
      filteredProducts = filteredProducts.filter(product => product.vendor === brand);
    }
    if (collection && collection !== "__all__") {
      filteredProducts = filteredProducts.filter(product => 
        product.collections && product.collections.includes(collection)
      );
    }

    // Apply sorting
    filteredProducts.sort((a, b) => {
      let aValue: any, bValue: any;
      switch (sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'price':
          aValue = a.price || 0;
          bValue = b.price || 0;
          break;
        default:
          aValue = a.createdAt;
          bValue = b.createdAt;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    const total = filteredProducts.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paginatedProducts = filteredProducts.slice(offset, offset + limit);

    return {
      products: paginatedProducts,
      total,
      page,
      limit,
      totalPages
    };
  }

  async createProductCategories(productId: number, categoryIds: number[]): Promise<void> {
    // For memory storage, this would be implemented with in-memory data structures
    // Since we're using database storage, this is just a placeholder
    console.log(`Memory storage: creating product categories for product ${productId}:`, categoryIds);
  }

  async clearProductCategories(productId: number): Promise<void> {
    // For memory storage, this would be implemented with in-memory data structures
    // Since we're using database storage, this is just a placeholder
    console.log(`Memory storage: clearing product categories for product ${productId}`);
  }
}

// Singleton instances
export const productsStorage: IProductsStorage = process.env.DATABASE_URL 
  ? new DatabaseProductsStorage() 
  : new MemoryProductsStorage();