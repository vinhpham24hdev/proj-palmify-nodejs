import { eq, desc, sql, and } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../db';
import { 
  referralCodes, 
  referrals, 
  customers,
  type ReferralCode, 
  type InsertReferralCode,
  type Referral,
  type InsertReferral
} from '@shared/schema';

export interface IReferralsStorage {
  // Referral Codes
  getReferralCodes(): Promise<ReferralCode[]>;
  getReferralCode(id: number): Promise<ReferralCode | undefined>;
  createReferralCode(data: InsertReferralCode): Promise<ReferralCode>;
  updateReferralCode(id: number, data: Partial<InsertReferralCode>): Promise<ReferralCode | undefined>;
  deleteReferralCode(id: number): Promise<boolean>;
  getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | undefined>;
  getReferralCodeByCode(code: string): Promise<ReferralCode | undefined>;
  generateReferralCode(customerId: string): Promise<string>;

  // Referrals
  getReferrals(): Promise<Referral[]>;
  getReferral(id: number): Promise<Referral | undefined>;
  createReferral(data: InsertReferral): Promise<Referral>;
  updateReferral(id: number, data: Partial<InsertReferral>): Promise<Referral | undefined>;
  deleteReferral(id: number): Promise<boolean>;
  getReferralsByReferrer(referrerId: string): Promise<Referral[]>;
  getReferralsByReferred(referredId: string): Promise<Referral[]>;
  getReferralsWithDetails(): Promise<any[]>;
}

export class DatabaseReferralsStorage implements IReferralsStorage {
  // Referral Codes
  async getReferralCodes(): Promise<ReferralCode[]> {
    try {
      const result = await db
        .select()
        .from(referralCodes)
        .orderBy(desc(referralCodes.createdAt));
      return result;
    } catch (error) {
      console.error('Error fetching referral codes:', error);
      throw error;
    }
  }

  async getReferralCode(id: number): Promise<ReferralCode | undefined> {
    try {
      const result = await db
        .select()
        .from(referralCodes)
        .where(eq(referralCodes.id, id))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error fetching referral code:', error);
      throw error;
    }
  }

  async createReferralCode(data: InsertReferralCode): Promise<ReferralCode> {
    try {
      const result = await db
        .insert(referralCodes)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating referral code:', error);
      throw error;
    }
  }

  async updateReferralCode(id: number, data: Partial<InsertReferralCode>): Promise<ReferralCode | undefined> {
    try {
      const result = await db
        .update(referralCodes)
        .set(data)
        .where(eq(referralCodes.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error updating referral code:', error);
      throw error;
    }
  }

  async deleteReferralCode(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(referralCodes)
        .where(eq(referralCodes.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error('Error deleting referral code:', error);
      throw error;
    }
  }

  async getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | undefined> {
    try {
      const result = await db
        .select()
        .from(referralCodes)
        .where(eq(referralCodes.customerId, customerId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error fetching referral code by customer:', error);
      throw error;
    }
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    try {
      const result = await db
        .select()
        .from(referralCodes)
        .where(eq(referralCodes.code, code))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error fetching referral code by code:', error);
      throw error;
    }
  }

  async generateReferralCode(customerId: string): Promise<string> {
    try {
      console.log('Starting referral code generation for customer:', customerId);
      
      // Get referral settings to use prefix and length
      let settings = null;
      try {
        // Direct database query to avoid circular imports  
        const result = await this.db.select({
          codePrefix: this.schema.referralSettings.codePrefix,
          codeLength: this.schema.referralSettings.codeLength
        }).from(this.schema.referralSettings).limit(1);
        if (result.length > 0) {
          settings = result[0];
          console.log('Loaded referral settings from DB:', settings);
        } else {
          console.log('No referral settings found in database, using defaults');
        }
      } catch (error) {
        console.log('Could not load referral settings, using defaults. Error:', error.message);
      }
      
      const codePrefix = settings?.codePrefix || 'REF';
      const totalCodeLength = settings?.codeLength || 8;
      const randomPartLength = Math.max(1, totalCodeLength - codePrefix.length);
      
      console.log(`Generating code with prefix "${codePrefix}" and ${randomPartLength} random chars`);
      
      // Generate random part
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      
      // Keep generating until we find a unique code
      let attempts = 0;
      const maxAttempts = 100;
      
      do {
        // Build code with prefix + random part
        let randomPart = '';
        for (let i = 0; i < randomPartLength; i++) {
          randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        code = codePrefix + randomPart;
        
        console.log('Generated code attempt', attempts + 1, ':', code);
        
        const existing = await this.getReferralCodeByCode(code);
        if (!existing) {
          console.log('Code is unique, creating referral code...');
          // Create the referral code
          const newCode = await this.createReferralCode({
            customerId,
            code,
            isActive: true,
            usageCount: 0
          });
          console.log('Successfully created referral code:', newCode);
          return code;
        } else {
          console.log('Code already exists, trying again...');
        }
        
        attempts++;
      } while (attempts < maxAttempts);
      
      throw new Error('Unable to generate unique referral code after ' + maxAttempts + ' attempts');
    } catch (error) {
      console.error('Error generating referral code:', error);
      throw error;
    }
  }

  // Referrals
  async getReferrals(): Promise<Referral[]> {
    try {
      const result = await db
        .select()
        .from(referrals)
        .orderBy(desc(referrals.createdAt));
      return result;
    } catch (error) {
      console.error('Error fetching referrals:', error);
      throw error;
    }
  }

  async getReferral(id: number): Promise<Referral | undefined> {
    try {
      const result = await db
        .select()
        .from(referrals)
        .where(eq(referrals.id, id))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error fetching referral:', error);
      throw error;
    }
  }

  async createReferral(data: InsertReferral): Promise<Referral> {
    try {
      const result = await db
        .insert(referrals)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating referral:', error);
      throw error;
    }
  }

  async updateReferral(id: number, data: Partial<InsertReferral>): Promise<Referral | undefined> {
    try {
      const result = await db
        .update(referrals)
        .set(data)
        .where(eq(referrals.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error updating referral:', error);
      throw error;
    }
  }

  async deleteReferral(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(referrals)
        .where(eq(referrals.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error('Error deleting referral:', error);
      throw error;
    }
  }

  async getReferralsByReferrer(referrerId: string): Promise<Referral[]> {
    try {
      const result = await db
        .select()
        .from(referrals)
        .where(eq(referrals.referrerId, referrerId))
        .orderBy(desc(referrals.createdAt));
      return result;
    } catch (error) {
      console.error('Error fetching referrals by referrer:', error);
      throw error;
    }
  }

  async getReferralsByReferred(referredId: string): Promise<Referral[]> {
    try {
      const result = await db
        .select()
        .from(referrals)
        .where(eq(referrals.referredId, referredId))
        .orderBy(desc(referrals.createdAt));
      return result;
    } catch (error) {
      console.error('Error fetching referrals by referred:', error);
      throw error;
    }
  }

  async getReferralsWithDetails(): Promise<any[]> {
    try {
      const referrerAlias = alias(customers, 'referrer');
      const referredAlias = alias(customers, 'referred');
      
      const result = await db
        .select({
          referral: referrals,
          referrer: referrerAlias,
          referred: referredAlias
        })
        .from(referrals)
        .leftJoin(referrerAlias, eq(referrals.referrerId, referrerAlias.id))
        .leftJoin(referredAlias, eq(referrals.referredId, referredAlias.id))
        .orderBy(desc(referrals.createdAt));

      return result.map(item => ({
        ...item.referral,
        referrer: item.referrer,
        referred: item.referred
      }));
    } catch (error) {
      console.error('Error fetching referrals with details:', error);
      throw error;
    }
  }
}

export class MemoryReferralsStorage implements IReferralsStorage {
  private referralCodes = new Map<number, ReferralCode>();
  private referrals = new Map<number, Referral>();
  private currentReferralCodeId = 1;
  private currentReferralId = 1;

  constructor() {
    // Initialize with some sample data
    this.createReferralCode({
      customerId: "customer-1",
      code: "WELCOME10",
      isActive: true,
      usageCount: 5
    });
    
    this.createReferralCode({
      customerId: "customer-2", 
      code: "FRIEND20",
      isActive: true,
      usageCount: 2
    });
  }

  // Referral Codes
  async getReferralCodes(): Promise<ReferralCode[]> {
    return Array.from(this.referralCodes.values()).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  async getReferralCode(id: number): Promise<ReferralCode | undefined> {
    return this.referralCodes.get(id);
  }

  async createReferralCode(data: InsertReferralCode): Promise<ReferralCode> {
    const id = this.currentReferralCodeId++;
    const referralCode: ReferralCode = {
      id,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.referralCodes.set(id, referralCode);
    return referralCode;
  }

  async updateReferralCode(id: number, data: Partial<InsertReferralCode>): Promise<ReferralCode | undefined> {
    const existing = this.referralCodes.get(id);
    if (!existing) return undefined;
    
    const updated: ReferralCode = {
      ...existing,
      ...data,
      updatedAt: new Date()
    };
    this.referralCodes.set(id, updated);
    return updated;
  }

  async deleteReferralCode(id: number): Promise<boolean> {
    return this.referralCodes.delete(id);
  }

  async getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | undefined> {
    for (const code of this.referralCodes.values()) {
      if (code.customerId === customerId) {
        return code;
      }
    }
    return undefined;
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    for (const referralCode of this.referralCodes.values()) {
      if (referralCode.code === code) {
        return referralCode;
      }
    }
    return undefined;
  }

  async generateReferralCode(customerId: string): Promise<string> {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    
    let attempts = 0;
    const maxAttempts = 100;
    
    do {
      code = '';
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      
      const existing = await this.getReferralCodeByCode(code);
      if (!existing) {
        await this.createReferralCode({
          customerId,
          code,
          isActive: true,
          usageCount: 0
        });
        return code;
      }
      
      attempts++;
    } while (attempts < maxAttempts);
    
    throw new Error('Unable to generate unique referral code');
  }

  // Referrals
  async getReferrals(): Promise<Referral[]> {
    return Array.from(this.referrals.values()).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  async getReferral(id: number): Promise<Referral | undefined> {
    return this.referrals.get(id);
  }

  async createReferral(data: InsertReferral): Promise<Referral> {
    const id = this.currentReferralId++;
    const referral: Referral = {
      id,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.referrals.set(id, referral);
    return referral;
  }

  async updateReferral(id: number, data: Partial<InsertReferral>): Promise<Referral | undefined> {
    const existing = this.referrals.get(id);
    if (!existing) return undefined;
    
    const updated: Referral = {
      ...existing,
      ...data,
      updatedAt: new Date()
    };
    this.referrals.set(id, updated);
    return updated;
  }

  async deleteReferral(id: number): Promise<boolean> {
    return this.referrals.delete(id);
  }

  async getReferralsByReferrer(referrerId: string): Promise<Referral[]> {
    const allReferrals = await this.getReferrals();
    return allReferrals.filter(referral => referral.referrerId === referrerId);
  }

  async getReferralsByReferred(referredId: string): Promise<Referral[]> {
    const allReferrals = await this.getReferrals();
    return allReferrals.filter(referral => referral.referredId === referredId);
  }

  async getReferralsWithDetails(): Promise<any[]> {
    // For memory storage, return referrals without customer details
    const allReferrals = await this.getReferrals();
    return allReferrals.map(referral => ({
      ...referral,
      referrer: null,
      referred: null
    }));
  }
}

// Create singleton instance
const referralsStorage = process.env.NODE_ENV === 'test' 
  ? new MemoryReferralsStorage() 
  : new DatabaseReferralsStorage();

export { referralsStorage };