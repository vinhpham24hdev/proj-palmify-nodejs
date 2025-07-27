import type { Express, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import {
  GetCustomerMembershipParams,
  GetCustomerMembershipResponse,
  GetCustomerMembershipRequestBody,
  GetCustomerMembershipQuery,
  GetMembershipSummaryParams,
  MembershipSummaryResponse,
  GetMembershipSummaryRequestBody,
  GetMembershipSummaryQuery,
  GetRewardPointsBalanceParams,
  RewardPointsBalanceResponse,
  GetRewardPointsBalanceRequestBody,
  GetRewardPointsBalanceQuery
} from '../../../types/shopMembership';

export function registerMembershipRoutes(app: Express): void {
  
  // Get Customer Membership
  app.get<GetCustomerMembershipParams, GetCustomerMembershipResponse, GetCustomerMembershipRequestBody, GetCustomerMembershipQuery>("/api/shop/membership", customerAuth, async (req: AuthenticatedRequest<GetCustomerMembershipParams, GetCustomerMembershipResponse, GetCustomerMembershipRequestBody, GetCustomerMembershipQuery>, res: Response<GetCustomerMembershipResponse>) => {
    try {
      const customerId = req.user!.id;

      const membership = await shopStorage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership) {
        return res.status(404).json({ 
          success: false,
          message: "Customer membership not found" 
        });
      }
      
      res.json({
        success: true,
        data: membership
      });
    } catch (error) {
      console.error("Error fetching customer membership:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to fetch customer membership" 
      });
    }
  });

  // Get Membership Summary
  app.get<GetMembershipSummaryParams, MembershipSummaryResponse, GetMembershipSummaryRequestBody, GetMembershipSummaryQuery>("/api/shop/membership/summary", customerAuth, async (req: AuthenticatedRequest<GetMembershipSummaryParams, MembershipSummaryResponse, GetMembershipSummaryRequestBody, GetMembershipSummaryQuery>, res: Response<MembershipSummaryResponse>) => {
    try {
      const customerId = req.user!.id;

      // Get customer data with total spent
      const customer = await shopStorage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ 
          success: false,
          message: "Customer not found" 
        });
      }

      // Get current membership
      const membership = await shopStorage.getCustomerMembershipWithLevel(customerId);
      
      // Get all membership levels
      const membershipLevels = await shopStorage.getMembershipLevels();
      
      const currentSpent = customer.totalSpent || 0;
      
      // If no membership exists, return error - all customers should have membership records
      if (!membership) {
        return res.status(404).json({ 
          success: false,
          error: "Customer membership not found",
          message: "Customer does not have a membership record. Please contact support." 
        });
      }
      
      // Calculate next tier information
      let nextTierTarget = 0;
      let remainingToSpend = 0;
      let nextTierName = "";
      let currentTierName = membership?.membershipLevel?.name || "Silver"; // Default to Silver
      let currentTierDiscount = membership?.membershipLevel?.discountPercentage || 0;
      
      if (membershipLevels && membershipLevels.length > 0) {
        // Sort membership levels by minimum spend amount
        const sortedLevels = membershipLevels.sort((a, b) => a.minSpendAmount - b.minSpendAmount);
        
        // If no membership exists, determine tier from spending
        if (!membership) {
          for (const level of sortedLevels) {
            if (currentSpent >= level.minSpendAmount && (!level.maxSpendAmount || currentSpent <= level.maxSpendAmount)) {
              currentTierName = level.name;
              currentTierDiscount = level.discountPercentage;
              break;
            }
          }
        }
        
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
      
      // Return complete membership summary with tier calculations
      res.json({
        success: true,
        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          totalSpent: currentSpent
        },
        currentMembership: membership,
        currentTier: {
          name: currentTierName,
          discountPercentage: currentTierDiscount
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
      });
    } catch (error) {
      console.error("Error fetching membership summary:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to fetch membership summary" 
      });
    }
  });

  // Get Reward Points Balance
  app.get<GetRewardPointsBalanceParams, RewardPointsBalanceResponse, GetRewardPointsBalanceRequestBody, GetRewardPointsBalanceQuery>('/api/shop/reward-points/balance', customerAuth, async (req: AuthenticatedRequest<GetRewardPointsBalanceParams, RewardPointsBalanceResponse, GetRewardPointsBalanceRequestBody, GetRewardPointsBalanceQuery>, res: Response<RewardPointsBalanceResponse>) => {
    try {
      const customerId = req.user!.id;

      // Import rewardPointsService
      const { rewardPointsService } = await import('../../services/rewardPointsService');
      
      const balance = await rewardPointsService.getCustomerPointsBalance(customerId);
      
      res.json({
        success: true,
        customerId,
        totalPoints: balance,
        availablePoints: balance, // For now, all points are available
        expiringPoints: 0, // Could calculate expiring points if needed
        rewardProgram: {
          earningRate: 1, // 1 point per $1 spent
          redemptionRate: 100, // 100 points = $1
          minimumRedemption: 100 // Minimum 100 points to redeem
        }
      });
    } catch (error) {
      console.error("Error fetching reward points balance:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to fetch reward points balance" 
      });
    }
  });
}