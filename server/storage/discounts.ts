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
import { customersStorage } from './customers';

// Discount Storage Interface
export interface IDiscountsStorage {
  // Discount CRUD operations
  getDiscounts(): Promise<Discount[]>;
  getActiveAutomaticDiscounts(): Promise<Discount[]>;
  getDiscount(id: number): Promise<Discount | undefined>;
  getDiscountByCode(code: string): Promise<Discount | undefined>;
  createDiscount(discount: InsertDiscount): Promise<Discount>;
  updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined>;
  deleteDiscount(id: number): Promise<boolean>;

  // Discount usage tracking
  getDiscountUsages(): Promise<DiscountUsage[]>;
  getDiscountUsage(id: number): Promise<DiscountUsage | undefined>;
  getTotalDiscountUsageCount(discountId: number): Promise<number>;
  getCustomerDiscountUsageCount(discountId: number, customerId: string): Promise<number>;
  getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number>;
  createDiscountUsage(usage: InsertDiscountUsage): Promise<DiscountUsage>;
  updateDiscountUsage(id: number, usageData: Partial<InsertDiscountUsage>): Promise<DiscountUsage | undefined>;
  deleteDiscountUsage(id: number): Promise<boolean>;
}

// Database Implementation
export class DatabaseDiscountsStorage implements IDiscountsStorage {
  // Discount CRUD operations
  async getDiscounts(): Promise<Discount[]> {
    return await db.select().from(discounts);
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

  async getCustomerDiscountUsageCount(discountId: number, customerId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(discountUsages)
      .where(and(
        eq(discountUsages.discountId, discountId),
        eq(discountUsages.customerId, customerId)
      ));
    return result?.count || 0;
  }

  async getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number> {
    // Get customer ID from email first
    const customer = await customersStorage.getCustomerByEmail(customerEmail);
    if (!customer) {
      return 0; // No customer found, no usage
    }
    
    // Use existing method with customer ID
    return this.getCustomerDiscountUsageCount(discountId, customer.id);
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
    return Array.from(this.discounts.values());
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

  async getCustomerDiscountUsageCount(discountId: number, customerId: string): Promise<number> {
    return Array.from(this.discountUsages.values())
      .filter(usage => usage.discountId === discountId && usage.customerId === customerId)
      .length;
  }

  async getCustomerDiscountUsageCountByEmail(customerEmail: string, discountId: number): Promise<number> {
    // Get customer ID from email first
    const customer = await customersStorage.getCustomerByEmail(customerEmail);
    if (!customer) {
      return 0; // No customer found, no usage
    }
    
    // Use existing method with customer ID
    return this.getCustomerDiscountUsageCount(discountId, customer.id);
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