import { eq, desc, sql, asc } from 'drizzle-orm';
import { db } from '../db';
import { 
  membershipLevels, 
  customerMemberships,
  customers,
  InsertMembershipLevel,
  MembershipLevel,
  InsertCustomerMembership,
  CustomerMembership
} from '../../shared/schema';

// Helper function to generate sequential membership number
async function generateSequentialMembershipNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  
  try {
    // Find the highest existing membership number for current year
    const latestMembership = await db
      .select({ membershipNumber: customerMemberships.membershipNumber })
      .from(customerMemberships)
      .where(sql`${customerMemberships.membershipNumber} LIKE ${`${currentYear}%`}`)
      .orderBy(sql`CAST(${customerMemberships.membershipNumber} AS BIGINT) DESC`)
      .limit(1);
    
    let nextSequence = 1;
    
    if (latestMembership.length > 0 && latestMembership[0].membershipNumber) {
      // Extract the sequence number from existing membership number
      const existingNumber = latestMembership[0].membershipNumber;
      const sequencePart = existingNumber.replace(`${currentYear}`, '');
      const lastSequence = parseInt(sequencePart, 10);
      
      if (!isNaN(lastSequence)) {
        nextSequence = lastSequence + 1;
      }
    }
    
    // Format sequence with leading zeros (6 digits)
    const sequenceString = nextSequence.toString().padStart(6, '0');
    return `${currentYear}${sequenceString}`;
    
  } catch (error) {
    console.error('Error generating sequential membership number:', error);
    
    // Fallback to timestamp-based approach if sequence generation fails
    const timestamp = Date.now().toString().slice(-6);
    return `${currentYear}${timestamp}`;
  }
}

// Define the complex type interfaces locally
interface CustomerMembershipWithLevel {
  id: number;
  customerId: string;
  membershipLevelId: number;
  totalSpent: number;
  createdAt: Date | null;
  membershipNumber?: string | null;
  membershipLevel: {
    id: number;
    name: string;
    minSpendAmount: number;
    discountPercentage: number;
    benefits: string[] | null;
    color: string | null;
  } | null;
}

interface CustomerMembershipWithLevelAndCustomer {
  id: number;
  customerId: string;
  membershipLevelId: number;
  totalSpent: number;
  createdAt: Date | null;
  membershipNumber?: string | null;
  customer: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  membershipLevel: {
    id: number;
    name: string;
    minSpendAmount: number;
    discountPercentage: number;
    color: string | null;
  } | null;
}

export interface IMembershipsStorage {
  // Membership Levels
  getMembershipLevels(): Promise<MembershipLevel[]>;
  getMembershipLevel(id: number): Promise<MembershipLevel | undefined>;
  createMembershipLevel(data: InsertMembershipLevel): Promise<MembershipLevel>;
  updateMembershipLevel(id: number, data: Partial<InsertMembershipLevel>): Promise<MembershipLevel | undefined>;
  deleteMembershipLevel(id: number): Promise<boolean>;
  resetMembershipLevels(): Promise<MembershipLevel[]>;
  
  // Customer Memberships
  getCustomerMemberships(): Promise<CustomerMembershipWithLevelAndCustomer[]>;
  getCustomerMembershipWithLevel(customerId: string): Promise<CustomerMembershipWithLevel | null>;
  createCustomerMembership(data: InsertCustomerMembership): Promise<CustomerMembership>;
  updateCustomerMembership(id: number, data: Partial<InsertCustomerMembership>): Promise<CustomerMembership | undefined>;
  deleteCustomerMembership(id: number): Promise<boolean>;
}

export class DatabaseMembershipsStorage implements IMembershipsStorage {
  
  // Membership Levels Methods
  async getMembershipLevels(): Promise<MembershipLevel[]> {
    try {
      const result = await db
        .select()
        .from(membershipLevels)
        .orderBy(asc(membershipLevels.minSpendAmount));
      return result;
    } catch (error) {
      console.error('Error getting membership levels:', error);
      return [];
    }
  }

  async getMembershipLevel(id: number): Promise<MembershipLevel | undefined> {
    try {
      const result = await db
        .select()
        .from(membershipLevels)
        .where(eq(membershipLevels.id, id))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting membership level:', error);
      return undefined;
    }
  }

  async createMembershipLevel(data: InsertMembershipLevel): Promise<MembershipLevel> {
    try {
      const result = await db
        .insert(membershipLevels)
        .values([{
          ...data,
          benefits: data.benefits as string[]
        }])
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating membership level:', error);
      throw error;
    }
  }

  async updateMembershipLevel(id: number, data: Partial<InsertMembershipLevel>): Promise<MembershipLevel | undefined> {
    try {
      const result = await db
        .update(membershipLevels)
        .set({
          name: data.name,
          description: data.description,
          minSpendAmount: data.minSpendAmount,
          maxSpendAmount: data.maxSpendAmount,
          discountPercentage: data.discountPercentage,
          color: data.color,
          icon: data.icon,
          benefits: data.benefits as string[] | undefined,
          cardImageUrl: data.cardImageUrl,
          isActive: data.isActive,
          sortOrder: data.sortOrder,
          updatedAt: new Date()
        })
        .where(eq(membershipLevels.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error updating membership level:', error);
      return undefined;
    }
  }

  async deleteMembershipLevel(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(membershipLevels)
        .where(eq(membershipLevels.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error('Error deleting membership level:', error);
      return false;
    }
  }

  async resetMembershipLevels(): Promise<MembershipLevel[]> {
    try {
      // Delete all existing levels
      await db.delete(membershipLevels);

      // Create default membership levels
      const defaultLevels: InsertMembershipLevel[] = [
        {
          name: "Bronze",
          minSpendAmount: 0,
          discountPercentage: 0,
          benefits: ["Access to exclusive products"],
          color: "#CD7F32"
        },
        {
          name: "Silver",
          minSpendAmount: 500,
          discountPercentage: 5,
          benefits: ["5% discount on all purchases", "Priority customer support"],
          color: "#C0C0C0"
        },
        {
          name: "Gold",
          minSpendAmount: 1500,
          discountPercentage: 10,
          benefits: ["10% discount on all purchases", "Free shipping", "Early access to sales"],
          color: "#FFD700"
        },
        {
          name: "Platinum",
          minSpendAmount: 5000,
          discountPercentage: 15,
          benefits: ["15% discount on all purchases", "Free shipping", "Exclusive member events", "Personal shopping assistant"],
          color: "#E5E4E2"
        }
      ];

      const result = await db
        .insert(membershipLevels)
        .values(defaultLevels.map(level => ({
          ...level,
          benefits: level.benefits as string[]
        })))
        .returning();

      return result;
    } catch (error) {
      console.error('Error resetting membership levels:', error);
      throw error;
    }
  }

  // Customer Memberships Methods
  async getCustomerMemberships(): Promise<CustomerMembershipWithLevelAndCustomer[]> {
    try {
      const result = await db
        .select({
          id: customerMemberships.id,
          customerId: customerMemberships.customerId,
          membershipLevelId: customerMemberships.membershipLevelId,
          totalSpent: customerMemberships.totalSpent,
          createdAt: customerMemberships.createdAt,
          membershipNumber: customerMemberships.membershipNumber,
          customer: {
            id: customers.id,
            name: customers.name,
            email: customers.email
          },
          membershipLevel: {
            id: membershipLevels.id,
            name: membershipLevels.name,
            minSpendAmount: membershipLevels.minSpendAmount,
            discountPercentage: membershipLevels.discountPercentage,
            color: membershipLevels.color
          }
        })
        .from(customerMemberships)
        .leftJoin(customers, eq(customerMemberships.customerId, customers.id))
        .leftJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
        .orderBy(desc(customerMemberships.totalSpent));

      return result;
    } catch (error) {
      console.error('Error getting customer memberships:', error);
      return [];
    }
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<CustomerMembershipWithLevel | null> {
    try {
      const result = await db
        .select({
          id: customerMemberships.id,
          customerId: customerMemberships.customerId,
          membershipLevelId: customerMemberships.membershipLevelId,
          totalSpent: customerMemberships.totalSpent,
          createdAt: customerMemberships.createdAt,
          membershipNumber: customerMemberships.membershipNumber,
          membershipLevel: {
            id: membershipLevels.id,
            name: membershipLevels.name,
            minSpendAmount: membershipLevels.minSpendAmount,
            discountPercentage: membershipLevels.discountPercentage,
            benefits: membershipLevels.benefits,
            color: membershipLevels.color
          }
        })
        .from(customerMemberships)
        .leftJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
        .where(eq(customerMemberships.customerId, customerId))
        .limit(1);

      return result[0] || null;
    } catch (error) {
      console.error('Error getting customer membership with level:', error);
      return null;
    }
  }

  async createCustomerMembership(data: InsertCustomerMembership): Promise<CustomerMembership> {
    try {
      // Use database transaction to ensure thread-safety for sequential number generation
      const result = await db.transaction(async (tx) => {
        // Generate sequential membership number if not provided
        const membershipNumber = data.membershipNumber || await generateSequentialMembershipNumber();
        
        const insertResult = await tx
          .insert(customerMemberships)
          .values([{
            ...data,
            membershipNumber
          }])
          .returning();
        
        return insertResult[0];
      });
      
      return result;
    } catch (error) {
      console.error('Error creating customer membership:', error);
      throw error;
    }
  }

  async updateCustomerMembership(id: number, data: Partial<InsertCustomerMembership>): Promise<CustomerMembership | undefined> {
    try {
      const result = await db
        .update(customerMemberships)
        .set(data)
        .where(eq(customerMemberships.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error updating customer membership:', error);
      return undefined;
    }
  }

  async deleteCustomerMembership(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(customerMemberships)
        .where(eq(customerMemberships.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error('Error deleting customer membership:', error);
      return false;
    }
  }
}

// Create singleton instance
export const membershipsStorage = new DatabaseMembershipsStorage();