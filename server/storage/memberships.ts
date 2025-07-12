import { eq, desc, sql } from 'drizzle-orm';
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

export interface IMembershipsStorage {
  // Membership Levels
  getMembershipLevels(): Promise<MembershipLevel[]>;
  getMembershipLevel(id: number): Promise<MembershipLevel | undefined>;
  createMembershipLevel(data: InsertMembershipLevel): Promise<MembershipLevel>;
  updateMembershipLevel(id: number, data: Partial<InsertMembershipLevel>): Promise<MembershipLevel | undefined>;
  deleteMembershipLevel(id: number): Promise<boolean>;
  resetMembershipLevels(): Promise<MembershipLevel[]>;
  
  // Customer Memberships
  getCustomerMemberships(): Promise<any[]>;
  getCustomerMembershipWithLevel(customerId: string): Promise<any>;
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
        .orderBy(membershipLevels.minSpending);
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
        .values(data)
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
        .set(data)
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
          minSpending: 0,
          discountPercentage: 0,
          rewardPointsMultiplier: 1,
          benefits: ["Access to exclusive products"],
          color: "#CD7F32"
        },
        {
          name: "Silver",
          minSpending: 500,
          discountPercentage: 5,
          rewardPointsMultiplier: 1.5,
          benefits: ["5% discount on all purchases", "1.5x reward points", "Priority customer support"],
          color: "#C0C0C0"
        },
        {
          name: "Gold",
          minSpending: 1500,
          discountPercentage: 10,
          rewardPointsMultiplier: 2,
          benefits: ["10% discount on all purchases", "2x reward points", "Free shipping", "Early access to sales"],
          color: "#FFD700"
        },
        {
          name: "Platinum",
          minSpending: 5000,
          discountPercentage: 15,
          rewardPointsMultiplier: 3,
          benefits: ["15% discount on all purchases", "3x reward points", "Free shipping", "Exclusive member events", "Personal shopping assistant"],
          color: "#E5E4E2"
        }
      ];

      const result = await db
        .insert(membershipLevels)
        .values(defaultLevels)
        .returning();

      return result;
    } catch (error) {
      console.error('Error resetting membership levels:', error);
      throw error;
    }
  }

  // Customer Memberships Methods
  async getCustomerMemberships(): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: customerMemberships.id,
          customerId: customerMemberships.customerId,
          membershipLevelId: customerMemberships.membershipLevelId,
          totalSpending: customerMemberships.totalSpending,
          joinedAt: customerMemberships.joinedAt,
          customer: {
            id: customers.id,
            name: customers.name,
            email: customers.email
          },
          membershipLevel: {
            id: membershipLevels.id,
            name: membershipLevels.name,
            minSpending: membershipLevels.minSpending,
            discountPercentage: membershipLevels.discountPercentage,
            rewardPointsMultiplier: membershipLevels.rewardPointsMultiplier,
            color: membershipLevels.color
          }
        })
        .from(customerMemberships)
        .leftJoin(customers, eq(customerMemberships.customerId, customers.id))
        .leftJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
        .orderBy(desc(customerMemberships.totalSpending));

      return result;
    } catch (error) {
      console.error('Error getting customer memberships:', error);
      return [];
    }
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<any> {
    try {
      const result = await db
        .select({
          id: customerMemberships.id,
          customerId: customerMemberships.customerId,
          membershipLevelId: customerMemberships.membershipLevelId,
          totalSpending: customerMemberships.totalSpending,
          joinedAt: customerMemberships.joinedAt,
          membershipLevel: {
            id: membershipLevels.id,
            name: membershipLevels.name,
            minSpending: membershipLevels.minSpending,
            discountPercentage: membershipLevels.discountPercentage,
            rewardPointsMultiplier: membershipLevels.rewardPointsMultiplier,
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
      const result = await db
        .insert(customerMemberships)
        .values(data)
        .returning();
      return result[0];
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