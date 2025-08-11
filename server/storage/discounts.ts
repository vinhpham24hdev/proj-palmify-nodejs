import { 
  discounts, 
  Discount, 
  InsertDiscount,
  discountUsages,
  DiscountUsage,
  InsertDiscountUsage
} from '../../shared/schema';
import { db } from '../db';
import { eq, and, sql, isNotNull, isNull, lte, gte, or } from 'drizzle-orm';


// Query options for paginated discounts
export interface DiscountsQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'inactive' | 'expired';
  sortBy?: 'createdAt' | 'name' | 'code' | 'category';
  sortOrder?: 'asc' | 'desc';
}

// Paginated response interface
export interface PaginatedDiscountsResponse {
  discounts: (Discount & { usedCount: number })[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Discount Storage Interface
export interface IDiscountsStorage {
  // Discount CRUD operations
  getDiscounts(): Promise<Discount[]>;
  getDiscountsPaginated(options: DiscountsQueryOptions): Promise<PaginatedDiscountsResponse>;
  getActiveAutomaticDiscounts(): Promise<Discount[]>;
  getActiveDiscounts(): Promise<Discount[]>;
  getDiscount(id: number): Promise<Discount | undefined>;
  getDiscountByCode(code: string): Promise<Discount | undefined>;
  createDiscount(discount: InsertDiscount): Promise<Discount>;
  updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined>;
  deleteDiscount(id: number): Promise<boolean>;

  // Discount usage tracking
  getDiscountUsages(): Promise<DiscountUsage[]>;
  getDiscountUsage(id: number): Promise<DiscountUsage | undefined>;
  getTotalDiscountUsageCount(discountId: number): Promise<number>;
  getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number>;
  createDiscountUsage(usage: InsertDiscountUsage): Promise<DiscountUsage>;
  updateDiscountUsage(id: number, usageData: Partial<InsertDiscountUsage>): Promise<DiscountUsage | undefined>;
  deleteDiscountUsage(id: number): Promise<boolean>;
}

// Database Implementation
export class DatabaseDiscountsStorage implements IDiscountsStorage {
  // Discount CRUD operations
  async getDiscounts(): Promise<Discount[]> {
    return await db.select().from(discounts).orderBy(sql`${discounts.createdAt} DESC`);
  }

  async getDiscountsPaginated(options: DiscountsQueryOptions): Promise<PaginatedDiscountsResponse> {
    const {
      page = 1,
      limit = 20,
      search = '',
      status = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;
    const now = new Date();

    // Build where conditions
    const conditions = [];

    // Search filter
    if (search) {
      conditions.push(
        or(
          sql`${discounts.name} ILIKE ${`%${search}%`}`,
          sql`${discounts.code} ILIKE ${`%${search}%`}`,
          sql`${discounts.description} ILIKE ${`%${search}%`}`
        )
      );
    }

    // Status filter
    if (status === 'active') {
      conditions.push(eq(discounts.isActive, true));
    } else if (status === 'inactive') {
      conditions.push(eq(discounts.isActive, false));
    } else if (status === 'expired') {
      conditions.push(
        and(
          isNotNull(discounts.expiresAt),
          lte(discounts.expiresAt, now)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Build sort order
    const sortColumn = sortBy === 'createdAt' ? discounts.createdAt :
                      sortBy === 'name' ? discounts.name :
                      sortBy === 'code' ? discounts.code :
                      sortBy === 'category' ? discounts.category :
                      discounts.createdAt;

    const orderBy = sortOrder === 'asc' ? sql`${sortColumn} ASC` : sql`${sortColumn} DESC`;

    // Get total count
    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(discounts)
      .where(whereClause);
    
    const total = totalResult[0]?.count || 0;

    // Get paginated discounts
    const discountsList = await db
      .select()
      .from(discounts)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    // Calculate usage counts for each discount
    const discountsWithUsageCount = await Promise.all(
      discountsList.map(async (discount) => {
        const usedCount = await this.getTotalDiscountUsageCount(discount.id);
        return {
          ...discount,
          usedCount
        };
      })
    );

    return {
      discounts: discountsWithUsageCount,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getActiveAutomaticDiscounts(): Promise<Discount[]> {
    const now = new Date();
    return await db.select()
      .from(discounts)
      .where(
        and(
          isNull(discounts.code), // Automatic discounts have no code
          eq(discounts.isActive, true),
          or(
            isNull(discounts.startsAt),
            lte(discounts.startsAt, now)
          ),
          or(
            isNull(discounts.expiresAt),
            gte(discounts.expiresAt, now)
          )
        )
      );
  }

  async getActiveDiscounts(): Promise<Discount[]> {
    const now = new Date();
    return await db.select()
      .from(discounts)
      .where(
        and(
          eq(discounts.isActive, true),
          or(
            isNull(discounts.startsAt),
            lte(discounts.startsAt, now)
          ),
          or(
            isNull(discounts.expiresAt),
            gte(discounts.expiresAt, now)
          )
        )
      );
  }

  async getDiscount(id: number): Promise<Discount | undefined> {
    const [discount] = await db.select().from(discounts).where(eq(discounts.id, id));
    return discount;
  }

  async getDiscountByCode(code: string): Promise<Discount | undefined> {
    const [discount] = await db.select().from(discounts).where(eq(discounts.code, code));
    return discount;
  }

  async createDiscount(discountData: InsertDiscount): Promise<Discount> {
    const [discount] = await db.insert(discounts).values(discountData).returning();
    return discount;
  }

  async updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined> {
    const [discount] = await db
      .update(discounts)
      .set(discountData)
      .where(eq(discounts.id, id))
      .returning();
    return discount;
  }

  async deleteDiscount(id: number): Promise<boolean> {
    const result = await db.delete(discounts).where(eq(discounts.id, id));
    return result.rowCount > 0;
  }

  // Discount usage tracking
  async getDiscountUsages(): Promise<DiscountUsage[]> {
    return await db.select().from(discountUsages);
  }

  async getDiscountUsage(id: number): Promise<DiscountUsage | undefined> {
    const [usage] = await db.select().from(discountUsages).where(eq(discountUsages.id, id));
    return usage;
  }

  async getTotalDiscountUsageCount(discountId: number): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(discountUsages)
      .where(eq(discountUsages.discountId, discountId));
    return result?.count || 0;
  }

  async getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(discountUsages)
      .where(and(
        eq(discountUsages.discountId, discountId),
        eq(discountUsages.customerEmail, customerEmail)
      ));
    return result?.count || 0;
  }

  async createDiscountUsage(usageData: InsertDiscountUsage): Promise<DiscountUsage> {
    const [usage] = await db.insert(discountUsages).values(usageData).returning();
    return usage;
  }

  async updateDiscountUsage(id: number, usageData: Partial<InsertDiscountUsage>): Promise<DiscountUsage | undefined> {
    const [usage] = await db
      .update(discountUsages)
      .set(usageData)
      .where(eq(discountUsages.id, id))
      .returning();
    return usage;
  }

  async deleteDiscountUsage(id: number): Promise<boolean> {
    const result = await db.delete(discountUsages).where(eq(discountUsages.id, id));
    return result.rowCount > 0;
  }
}

// Memory Implementation for testing
export class MemoryDiscountsStorage implements IDiscountsStorage {
  private discounts: Map<number, Discount> = new Map();
  private discountUsages: Map<number, DiscountUsage> = new Map();
  private discountCurrentId = 1;
  private usageCurrentId = 1;

  // Discount CRUD operations
  async getDiscounts(): Promise<Discount[]> {
    return Array.from(this.discounts.values()).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  async getDiscountsPaginated(options: DiscountsQueryOptions): Promise<PaginatedDiscountsResponse> {
    const {
      page = 1,
      limit = 20,
      search = '',
      status = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;
    const now = new Date();

    // Get all discounts and apply filters
    let filteredDiscounts = Array.from(this.discounts.values());

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filteredDiscounts = filteredDiscounts.filter(discount =>
        discount.name.toLowerCase().includes(searchLower) ||
        (discount.code && discount.code.toLowerCase().includes(searchLower)) ||
        (discount.description && discount.description.toLowerCase().includes(searchLower))
      );
    }

    // Status filter
    if (status === 'active') {
      filteredDiscounts = filteredDiscounts.filter(discount => discount.isActive);
    } else if (status === 'inactive') {
      filteredDiscounts = filteredDiscounts.filter(discount => !discount.isActive);
    } else if (status === 'expired') {
      filteredDiscounts = filteredDiscounts.filter(discount => {
        if (!discount.expiresAt) return false;
        return new Date(discount.expiresAt) < now;
      });
    }

    // Sort
    filteredDiscounts.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'code':
          aValue = a.code || '';
          bValue = b.code || '';
          break;
        case 'category':
          aValue = a.category || '';
          bValue = b.category || '';
          break;
        case 'createdAt':
        default:
          aValue = new Date(a.createdAt || '').getTime();
          bValue = new Date(b.createdAt || '').getTime();
          break;
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    const total = filteredDiscounts.length;
    const paginatedDiscounts = filteredDiscounts.slice(offset, offset + limit);

    // Add usage counts
    const discountsWithUsageCount = await Promise.all(
      paginatedDiscounts.map(async (discount) => {
        const usedCount = await this.getTotalDiscountUsageCount(discount.id);
        return {
          ...discount,
          usedCount
        };
      })
    );

    return {
      discounts: discountsWithUsageCount,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getActiveAutomaticDiscounts(): Promise<Discount[]> {
    const now = new Date();
    return Array.from(this.discounts.values()).filter(discount => {
      if (discount.code !== null || !discount.isActive) return false;
      
      if (discount.startsAt && new Date(discount.startsAt) > now) return false;
      if (discount.expiresAt && new Date(discount.expiresAt) < now) return false;
      
      return true;
    });
  }

  async getActiveDiscounts(): Promise<Discount[]> {
    const now = new Date();
    return Array.from(this.discounts.values()).filter(discount => {
      if (!discount.isActive) return false;
      
      if (discount.startsAt && new Date(discount.startsAt) > now) return false;
      if (discount.expiresAt && new Date(discount.expiresAt) < now) return false;
      
      return true;
    });
  }

  async getDiscount(id: number): Promise<Discount | undefined> {
    return this.discounts.get(id);
  }

  async getDiscountByCode(code: string): Promise<Discount | undefined> {
    return Array.from(this.discounts.values()).find(discount => discount.code === code);
  }

  async createDiscount(discountData: InsertDiscount): Promise<Discount> {
    const discount: Discount = {
      id: this.discountCurrentId++,
      ...discountData,
      createdAt: new Date().toISOString()
    };
    this.discounts.set(discount.id, discount);
    return discount;
  }

  async updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined> {
    const existing = this.discounts.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...discountData };
    this.discounts.set(id, updated);
    return updated;
  }

  async deleteDiscount(id: number): Promise<boolean> {
    return this.discounts.delete(id);
  }

  // Discount usage tracking
  async getDiscountUsages(): Promise<DiscountUsage[]> {
    return Array.from(this.discountUsages.values());
  }

  async getDiscountUsage(id: number): Promise<DiscountUsage | undefined> {
    return this.discountUsages.get(id);
  }

  async getTotalDiscountUsageCount(discountId: number): Promise<number> {
    return Array.from(this.discountUsages.values())
      .filter(usage => usage.discountId === discountId)
      .length;
  }

  async getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number> {
    return Array.from(this.discountUsages.values())
      .filter(usage => usage.discountId === discountId && usage.customerEmail === customerEmail)
      .length;
  }

  async createDiscountUsage(usageData: InsertDiscountUsage): Promise<DiscountUsage> {
    const usage: DiscountUsage = {
      id: this.usageCurrentId++,
      ...usageData,
      createdAt: new Date().toISOString()
    };
    this.discountUsages.set(usage.id, usage);
    return usage;
  }

  async updateDiscountUsage(id: number, usageData: Partial<InsertDiscountUsage>): Promise<DiscountUsage | undefined> {
    const existing = this.discountUsages.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...usageData };
    this.discountUsages.set(id, updated);
    return updated;
  }

  async deleteDiscountUsage(id: number): Promise<boolean> {
    return this.discountUsages.delete(id);
  }
}

// Create singleton instances
export const databaseDiscountsStorage = new DatabaseDiscountsStorage();
export const memoryDiscountsStorage = new MemoryDiscountsStorage();

// Export the storage instance based on environment
export const discountsStorage = process.env.NODE_ENV === 'test' 
  ? memoryDiscountsStorage 
  : databaseDiscountsStorage;