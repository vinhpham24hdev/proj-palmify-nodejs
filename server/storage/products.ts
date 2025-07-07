import { 
  products, Product, InsertProduct,
  collections
} from "@shared/schema";
import { db, pool } from "../db";
import { eq, and, sql, isNotNull } from "drizzle-orm";

// Products Storage Interface
export interface IProductsStorage {
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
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
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;
}

// Memory-based Products Storage
export class MemoryProductsStorage implements IProductsStorage {
  private products = new Map<number, Product>();
  private productCurrentId = 1;

  constructor() {
    // Initialize with sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample products data for development
    this.createProduct({
      name: "Sample Product 1",
      description: "A sample product for testing",
      sku: "SP-001",
      price: 29.99,
      comparePrice: 39.99,
      costPerItem: 15.00,
      stockQuantity: 100,
      trackQuantity: true,
      chargeTax: true,
      continueSelling: false,
      category: "Electronics",
      subcategory: "Gadgets",
      type: "Physical",
      vendor: "Sample Vendor",
      collections: "Featured",
      tags: "sample,test",
      imageUrl: null,
      imageGallery: [],
      variants: [],
      isPhysicalProduct: true,
      weight: 1.0,
      weightUnit: "lb",
      isActive: true
    });
  }

  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const id = this.productCurrentId++;
    const now = new Date();
    const product: Product = { ...productData, id, createdAt: now };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;

    const updatedProduct = { ...product, ...productData };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    // For memory storage, we'll need to simulate collection lookup
    // This is a simplified implementation
    return Array.from(this.products.values()).filter(product => 
      product.collections && product.collections.includes(`Collection${collectionId}`)
    );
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
    let filteredProducts = Array.from(this.products.values());

    // Apply filters
    if (params.search) {
      const search = params.search.toLowerCase();
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(search) ||
        (product.description && product.description.toLowerCase().includes(search)) ||
        (product.sku && product.sku.toLowerCase().includes(search))
      );
    }

    if (params.category) {
      filteredProducts = filteredProducts.filter(product =>
        product.category === params.category
      );
    }

    if (params.brand) {
      filteredProducts = filteredProducts.filter(product =>
        product.vendor === params.brand
      );
    }

    if (params.collection) {
      filteredProducts = filteredProducts.filter(product =>
        product.collections && product.collections.includes(params.collection)
      );
    }

    // Apply sorting
    filteredProducts.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (params.sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'price':
          aValue = a.price;
          bValue = b.price;
          break;
        case 'stockQuantity':
          aValue = a.stockQuantity;
          bValue = b.stockQuantity;
          break;
        case 'createdAt':
        default:
          aValue = a.createdAt;
          bValue = b.createdAt;
          break;
      }

      if (params.sortOrder === 'desc') {
        return bValue > aValue ? 1 : -1;
      } else {
        return aValue > bValue ? 1 : -1;
      }
    });

    // Apply pagination
    const total = filteredProducts.length;
    const totalPages = Math.ceil(total / params.limit);
    const startIndex = (params.page - 1) * params.limit;
    const endIndex = startIndex + params.limit;
    const products = filteredProducts.slice(startIndex, endIndex);

    return {
      products,
      total,
      page: params.page,
      limit: params.limit,
      totalPages
    };
  }
}

// Database-based Products Storage
export class DatabaseProductsStorage implements IProductsStorage {
  
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.isActive, true));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    try {
      // First get the collection name by ID
      const [collection] = await db.select().from(collections).where(eq(collections.id, collectionId));
      if (!collection) {
        return [];
      }

      // Then find products that have this collection name in their collections field
      const productList = await db.select().from(products).where(and(
        eq(products.isActive, true),
        isNotNull(products.collections)
      ));
      
      return productList.filter(product => {
        if (!product.collections) return false;
        // Handle both string and array formats
        if (typeof product.collections === 'string') {
          return product.collections.includes(collection.name);
        }
        if (Array.isArray(product.collections)) {
          return product.collections.includes(collection.name);
        }
        return false;
      });
    } catch (error) {
      console.error('Error in getProductsByCollection:', error);
      return [];
    }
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
    try {
      // Build base query with filters
      let baseQuery = db.select().from(products);
      const conditions: any[] = [eq(products.isActive, true)];

      // Search filter
      if (params.search) {
        const searchTerm = `%${params.search.toLowerCase()}%`;
        conditions.push(
          sql`(
            LOWER(${products.name}) LIKE ${searchTerm} OR 
            LOWER(${products.description}) LIKE ${searchTerm} OR
            LOWER(${products.sku}) LIKE ${searchTerm}
          )`
        );
      }

      // Category filter
      if (params.category) {
        conditions.push(eq(products.category, params.category));
      }

      // Brand filter (vendor)
      if (params.brand) {
        conditions.push(eq(products.vendor, params.brand));
      }

      // Collection filter
      if (params.collection) {
        conditions.push(
          sql`${products.collections} LIKE ${`%${params.collection}%`}`
        );
      }

      // Apply all conditions
      if (conditions.length > 0) {
        baseQuery = baseQuery.where(and(...conditions));
      }

      // Get total count
      const countQuery = db
        .select({ count: sql<number>`count(*)` })
        .from(products)
        .where(and(...conditions));
      
      const [{ count: total }] = await countQuery;

      // Apply sorting
      let orderBy;
      const direction = params.sortOrder === 'desc' ? sql`DESC` : sql`ASC`;
      
      switch (params.sortBy) {
        case 'name':
          orderBy = sql`${products.name} ${direction}`;
          break;
        case 'price':
          orderBy = sql`${products.price} ${direction}`;
          break;
        case 'stockQuantity':
          orderBy = sql`${products.stockQuantity} ${direction}`;
          break;
        case 'createdAt':
        default:
          orderBy = sql`${products.createdAt} ${direction}`;
          break;
      }

      // Apply pagination and sorting
      const offset = (params.page - 1) * params.limit;
      const finalQuery = baseQuery
        .orderBy(orderBy)
        .limit(params.limit)
        .offset(offset);

      const productsList = await finalQuery;
      const totalPages = Math.ceil(total / params.limit);

      return {
        products: productsList,
        total,
        page: params.page,
        limit: params.limit,
        totalPages
      };
    } catch (error) {
      console.error('Error in getProductsWithPagination:', error);
      return {
        products: [],
        total: 0,
        page: params.page,
        limit: params.limit,
        totalPages: 0
      };
    }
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
}

// Singleton instances
export const productsStorage: IProductsStorage = process.env.DATABASE_URL 
  ? new DatabaseProductsStorage()
  : new MemoryProductsStorage();