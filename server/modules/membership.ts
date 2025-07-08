import { storage } from '../storage';
import type { MembershipLevel } from '../../shared/schema';

export interface MembershipSummary {
  customer: {
    id: string;
    name: string;
    email: string;
    totalSpent: number;
  };
  currentMembership: any;
  currentTier: {
    name: string;
    discountPercentage: number;
  };
  nextTier: {
    name: string;
    target: number;
    remainingToSpend: number;
  };
  membershipLevels: MembershipLevel[];
  calculations: {
    currentSpent: number;
    nextTierTarget: number;
    remainingToSpend: number;
    hasNextTier: boolean;
  };
}

export class MembershipService {
  
  async getMembershipSummary(customerId: string): Promise<MembershipSummary> {
    // Get customer data with total spent
    const customer = await storage.getCustomer(customerId);
    if (!customer) {
      throw new Error("Customer not found");
    }

    // Get current membership
    const membership = await storage.getCustomerMembershipWithLevel(customerId);
    
    // Get all membership levels
    const membershipLevels = await storage.getMembershipLevels();
    
    const currentSpent = customer.totalSpent || 0;
    
    // Calculate next tier information
    let nextTierTarget = 0;
    let remainingToSpend = 0;
    let nextTierName = "";
    let currentTierName = membership?.membershipLevel?.name || "Bronze";
    
    if (membershipLevels && membershipLevels.length > 0) {
      // Sort membership levels by minimum spend amount
      const sortedLevels = membershipLevels.sort((a, b) => a.minSpendAmount - b.minSpendAmount);
      
      // Find next tier based on current spending
      for (let i = 0; i < sortedLevels.length; i++) {
        const level = sortedLevels[i];
        
        if (currentSpent < level.minSpendAmount) {
          nextTierTarget = level.minSpendAmount;
          remainingToSpend = level.minSpendAmount - currentSpent;
          nextTierName = level.name;
          break;
        } else if (level.maxSpendAmount && currentSpent <= level.maxSpendAmount) {
          // Customer is in current tier, show next tier
          if (i + 1 < sortedLevels.length) {
            const nextLevel = sortedLevels[i + 1];
            nextTierTarget = nextLevel.minSpendAmount;
            remainingToSpend = nextLevel.minSpendAmount - currentSpent;
            nextTierName = nextLevel.name;
          }
          break;
        }
      }
    }
    
    return {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        totalSpent: currentSpent
      },
      currentMembership: membership,
      currentTier: {
        name: currentTierName,
        discountPercentage: membership?.membershipLevel?.discountPercentage || 0
      },
      nextTier: {
        name: nextTierName,
        target: nextTierTarget,
        remainingToSpend: remainingToSpend
      },
      membershipLevels: membershipLevels,
      calculations: {
        currentSpent,
        nextTierTarget,
        remainingToSpend,
        hasNextTier: remainingToSpend > 0
      }
    };
  }

  async getMembershipWithLevel(customerId: string) {
    return await storage.getCustomerMembershipWithLevel(customerId);
  }
}

export const membershipService = new MembershipService();