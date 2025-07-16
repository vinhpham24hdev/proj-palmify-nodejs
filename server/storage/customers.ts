import { 
  customers,
  customerTags,
  referralCodes,
  referrals,
  type Customer,
  type CustomerTag,
  type ReferralCode,
  type Referral,
  type InsertCustomer,
  customerRewardPoints,
  type CustomerRewardPoints,
  type InsertCustomerRewardPoints,
  type CustomerMembershipWithLevel
} from '@shared/schema';
import { eq, desc, sql, asc, and, or, isNull, gt } from 'drizzle-orm';
import { randomUUID } from 'crypto';
// Import the actual database connection
import { db } from '../db';
import type { DrizzleDB } from '../storage';

// Customers storage interface
export interface ICustomersStorage {
  // Customer CRUD operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | null>;
  getCustomerByEmail(email: string): Promise<Customer | null>;
  createCustomer(data: InsertCustomer): Promise<Customer>;
  createCustomerWithId(id: string, data: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | null>;
  deleteCustomer(id: string): Promise<boolean>;
  
  // Customer reward points
  getCustomerRewardPoints(customerId: string): Promise<CustomerRewardPoints | null>;
  getCustomerTotalRewardPoints(customerId: string): Promise<number>;
  createCustomerRewardPoints(data: InsertCustomerRewardPoints): Promise<CustomerRewardPoints>;
  getCustomerRewardPointsHistory(customerId: string): Promise<CustomerRewardPoints[]>;
  deductCustomerRewardPoints(customerId: string, pointsToDeduct: number, description: string, orderId?: number): Promise<boolean>;
  
  // Customer tags
  getCustomerTags(customerId: string): Promise<CustomerTag[]>;
  addTagToCustomer(customerId: string, tagId: number): Promise<CustomerTag>;
  removeTagFromCustomer(customerId: string, tagId: number): Promise<boolean>;
  
  // Customer membership
  getCustomerMembershipWithLevel(customerId: string): Promise<CustomerMembershipWithLevel | null>;
  
  // Customer referrals
  getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | null>;
  generateReferralCode(customerId: string): Promise<string>;
  getReferralCodeByCode(code: string): Promise<ReferralCode | null>;
  getReferralsByReferrer(customerId: string): Promise<Referral[]>;
}

// Database implementation for customers storage
export class DatabaseCustomersStorage implements ICustomersStorage {
  constructor(private db: DrizzleDB) {}

  async getCustomers(): Promise<Customer[]> {
    return await this.db
      .select()
      .from(customers)
      .orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string): Promise<Customer | null> {
    const result = await this.db
      .select()
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1);
    
    return result[0] || null;
  }

  async getCustomerByEmail(email: string): Promise<Customer | null> {
    const result = await this.db
      .select()
      .from(customers)
      .where(eq(customers.email, email))
      .limit(1);
    
    return result[0] || null;
  }

  async createCustomer(data: InsertCustomer): Promise<Customer> {
    // Generate UUID for customer ID since it's a text primary key
    const customerData = {
      ...data,
      id: randomUUID()
    };
    
    const result = await this.db
      .insert(customers)
      .values(customerData)
      .returning();
    
    return result[0];
  }

  async createCustomerWithId(id: string, data: InsertCustomer): Promise<Customer> {
    // Use provided ID (usually Supabase Auth user ID)
    const customerData = {
      ...data,
      id: id
    };
    
    const result = await this.db
      .insert(customers)
      .values(customerData)
      .returning();
    
    return result[0];
  }

  async updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | null> {
    const result = await this.db
      .update(customers)
      .set(data)
      .where(eq(customers.id, id))
      .returning();
    
    return result[0] || null;
  }

  async deleteCustomer(id: string): Promise<boolean> {
    const result = await this.db
      .delete(customers)
      .where(eq(customers.id, id))
      .returning({ id: customers.id });
    
    return result.length > 0;
  }

  async getCustomerRewardPoints(customerId: string): Promise<CustomerRewardPoints | null> {
    const result = await this.db
      .select()
      .from(customerRewardPoints)
      .where(eq(customerRewardPoints.customerId, customerId))
      .limit(1);
    
    return result[0] || null;
  }

  async getCustomerTotalRewardPoints(customerId: string): Promise<number> {
    const result = await this.db
      .select({
        totalPoints: sql<number>`COALESCE(SUM(${customerRewardPoints.points}), 0)`
      })
      .from(customerRewardPoints)
      .where(
        and(
          eq(customerRewardPoints.customerId, customerId),
          eq(customerRewardPoints.isActive, true),
          or(
            isNull(customerRewardPoints.expiryDate),
            gt(customerRewardPoints.expiryDate, new Date())
          )
        )
      );
    
    return Number(result[0]?.totalPoints) || 0;
  }

  async createCustomerRewardPoints(data: InsertCustomerRewardPoints): Promise<CustomerRewardPoints> {
    const [rewardPoints] = await this.db
      .insert(customerRewardPoints)
      .values(data)
      .returning();
    return rewardPoints;
  }

  async getCustomerRewardPointsHistory(customerId: string): Promise<CustomerRewardPoints[]> {
    return await this.db
      .select()
      .from(customerRewardPoints)
      .where(eq(customerRewardPoints.customerId, customerId))
      .orderBy(desc(customerRewardPoints.earnedDate));
  }

  async deductCustomerRewardPoints(customerId: string, pointsToDeduct: number, description: string, orderId?: number): Promise<boolean> {
    // Get available points (ordered by expiry date - use oldest first)
    const availablePoints = await this.db
      .select()
      .from(customerRewardPoints)
      .where(
        and(
          eq(customerRewardPoints.customerId, customerId),
          eq(customerRewardPoints.isActive, true),
          gt(customerRewardPoints.points, 0),
          or(
            isNull(customerRewardPoints.expiryDate),
            gt(customerRewardPoints.expiryDate, new Date())
          )
        )
      )
      .orderBy(customerRewardPoints.expiryDate);

    let remainingToDeduct = pointsToDeduct;
    const deductionRecords = [];

    // Deduct from oldest points first (FIFO)
    for (const pointRecord of availablePoints) {
      if (remainingToDeduct <= 0) break;

      const deductFromThis = Math.min(pointRecord.points, remainingToDeduct);
      const newBalance = pointRecord.points - deductFromThis;

      // Update the existing record
      await this.db
        .update(customerRewardPoints)
        .set({ points: newBalance })
        .where(eq(customerRewardPoints.id, pointRecord.id));

      // Create negative record for tracking
      deductionRecords.push({
        customerId,
        points: -deductFromThis,
        earnedFromOrderId: orderId,
        earnedDate: new Date(),
        expiryDate: null,
        isActive: true,
        description: description
      });

      remainingToDeduct -= deductFromThis;
    }

    // Create deduction records
    if (deductionRecords.length > 0) {
      await this.db
        .insert(customerRewardPoints)
        .values(deductionRecords);
    }

    return remainingToDeduct === 0;
  }

  async getCustomerTags(customerId: string): Promise<CustomerTag[]> {
    return await this.db
      .select()
      .from(customerTags)
      .where(eq(customerTags.customerId, customerId))
      .orderBy(asc(customerTags.tagId));
  }

  async addTagToCustomer(customerId: string, tagId: number): Promise<CustomerTag> {
    const result = await this.db
      .insert(customerTags)
      .values({ customerId, tagId })
      .returning();
    
    return result[0];
  }

  async removeTagFromCustomer(customerId: string, tagId: number): Promise<boolean> {
    const result = await this.db
      .delete(customerTags)
      .where(
        and(
          eq(customerTags.customerId, customerId),
          eq(customerTags.tagId, tagId)
        )
      )
      .returning({ id: customerTags.id });
    
    return result.length > 0;
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<CustomerMembershipWithLevel | null> {
    // This is a complex query that joins multiple tables
    // For now, returning null as placeholder - would need proper implementation
    // based on the actual membership schema structure
    return null;
  }

  async getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | null> {
    const result = await this.db
      .select()
      .from(referralCodes)
      .where(eq(referralCodes.customerId, customerId))
      .limit(1);
    
    return result[0] || null;
  }

  async generateReferralCode(customerId: string): Promise<string> {
    // Generate a random 6-character referral code
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Ensure uniqueness by checking if code already exists
    const existing = await this.getReferralCodeByCode(code);
    if (existing) {
      return this.generateReferralCode(customerId); // Retry with new code
    }
    
    // Create the referral code
    await this.db
      .insert(referralCodes)
      .values({
        code,
        customerId,
        isActive: true,
        usageCount: 0
      });
    
    return code;
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | null> {
    const result = await this.db
      .select()
      .from(referralCodes)
      .where(eq(referralCodes.code, code))
      .limit(1);
    
    return result[0] || null;
  }

  async getReferralsByReferrer(customerId: string): Promise<Referral[]> {
    return await this.db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, customerId))
      .orderBy(desc(referrals.createdAt));
  }
}

// Memory implementation for customers storage
export class MemoryCustomersStorage implements ICustomersStorage {
  private customers: Map<string, Customer> = new Map();
  private customerTags: Map<string, CustomerTag[]> = new Map();
  private referralCodes: Map<string, ReferralCode> = new Map();
  private referrals: Map<string, Referral[]> = new Map();
  private customerRewardPoints: Map<string, CustomerRewardPoints> = new Map();

  async getCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values()).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  async getCustomer(id: string): Promise<Customer | null> {
    return this.customers.get(id) || null;
  }

  async getCustomerByEmail(email: string): Promise<Customer | null> {
    for (const customer of this.customers.values()) {
      if (customer.email === email) {
        return customer;
      }
    }
    return null;
  }

  async createCustomer(data: InsertCustomer): Promise<Customer> {
    const customer: Customer = {
      ...data,
      id: data.id || crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    this.customers.set(customer.id, customer);
    return customer;
  }

  async createCustomerWithId(id: string, data: InsertCustomer): Promise<Customer> {
    const customer: Customer = {
      ...data,
      id: id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    this.customers.set(customer.id, customer);
    return customer;
  }

  async updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | null> {
    const existing = this.customers.get(id);
    if (!existing) return null;
    
    const updated: Customer = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString()
    };
    
    this.customers.set(id, updated);
    return updated;
  }

  async deleteCustomer(id: string): Promise<boolean> {
    const deleted = this.customers.delete(id);
    if (deleted) {
      // Clean up related data
      this.customerTags.delete(id);
      this.referrals.delete(id);
      this.customerRewardPoints.delete(id);
      
      // Remove referral codes
      for (const [code, referralCode] of this.referralCodes.entries()) {
        if (referralCode.customerId === id) {
          this.referralCodes.delete(code);
        }
      }
    }
    return deleted;
  }

  async getCustomerRewardPoints(customerId: string): Promise<CustomerRewardPoints | null> {
    return this.customerRewardPoints.get(customerId) || null;
  }

  async getCustomerTags(customerId: string): Promise<CustomerTag[]> {
    return this.customerTags.get(customerId) || [];
  }

  async addTagToCustomer(customerId: string, tagId: number): Promise<CustomerTag> {
    const customerTag: CustomerTag = {
      id: Date.now(),
      customerId,
      tagId,
      createdAt: new Date().toISOString()
    };
    
    const existing = this.customerTags.get(customerId) || [];
    existing.push(customerTag);
    this.customerTags.set(customerId, existing);
    
    return customerTag;
  }

  async removeTagFromCustomer(customerId: string, tagId: number): Promise<boolean> {
    const existing = this.customerTags.get(customerId) || [];
    const filtered = existing.filter(ct => ct.tagId !== tagId);
    
    if (filtered.length < existing.length) {
      this.customerTags.set(customerId, filtered);
      return true;
    }
    
    return false;
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<CustomerMembershipWithLevel | null> {
    // Memory implementation placeholder - would need proper membership data
    return null;
  }

  async getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | null> {
    for (const referralCode of this.referralCodes.values()) {
      if (referralCode.customerId === customerId) {
        return referralCode;
      }
    }
    return null;
  }

  async generateReferralCode(customerId: string): Promise<string> {
    let code: string;
    do {
      code = Math.random().toString(36).substring(2, 8).toUpperCase();
    } while (this.referralCodes.has(code));
    
    const referralCode: ReferralCode = {
      id: Date.now(),
      code,
      customerId,
      isActive: true,
      usageCount: 0,
      createdAt: new Date().toISOString()
    };
    
    this.referralCodes.set(code, referralCode);
    return code;
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | null> {
    return this.referralCodes.get(code) || null;
  }

  async getReferralsByReferrer(customerId: string): Promise<Referral[]> {
    return (this.referrals.get(customerId) || []).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }
}

// Singleton instances  
export const customersStorage: ICustomersStorage = 
  process.env.NODE_ENV === 'production' || process.env.DATABASE_URL 
    ? new DatabaseCustomersStorage(db)
    : new MemoryCustomersStorage();

export default customersStorage;