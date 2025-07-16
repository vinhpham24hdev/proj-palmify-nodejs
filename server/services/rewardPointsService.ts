import { db } from '../db';
import { rewardPointsSettings, customerRewardPoints, customers, orders } from '../../shared/schema';
import { eq, and, sum, isNull, or, lt } from 'drizzle-orm';

export interface PointCalculation {
  pointsToEarn: number;
  eligibleAmount: number;
}

export interface RedemptionValidation {
  isValid: boolean;
  error?: string;
  discountAmount?: number;
  pointsToRedeem?: number;
}

export interface CustomerPointsSummary {
  totalPoints: number;
  availablePoints: number;
  expiredPoints: number;
  pendingExpiry: number;
  transactions: CustomerPointTransaction[];
}

export interface CustomerPointTransaction {
  id: number;
  points: number;
  type: 'earned' | 'redeemed' | 'expired';
  orderId?: number;
  description: string;
  date: string;
  expiryDate?: string;
}

class RewardPointsService {
  
  /**
   * Get current reward points settings
   */
  async getSettings() {
    const [settings] = await db.select().from(rewardPointsSettings).limit(1);
    return settings;
  }

  /**
   * Calculate points to be earned for an order amount
   */
  async calculatePointsForOrder(orderAmount: number): Promise<PointCalculation> {
    const settings = await this.getSettings();
    
    if (!settings || !settings.isActive) {
      return { pointsToEarn: 0, eligibleAmount: 0 };
    }

    // Calculate points based on earn rate
    const eligibleAmount = orderAmount;
    const pointsToEarn = Math.floor((eligibleAmount / settings.earnRateAmount) * settings.earnRatePoints);

    return {
      pointsToEarn,
      eligibleAmount
    };
  }

  /**
   * Award points to a customer for a completed order
   */
  async awardPointsForOrder(customerId: string, orderId: number, orderAmount: number): Promise<boolean> {
    try {
      const calculation = await this.calculatePointsForOrder(orderAmount);
      
      if (calculation.pointsToEarn <= 0) {
        return false;
      }

      const settings = await this.getSettings();
      if (!settings) return false;

      // Calculate expiry date
      let expiryDate: Date | null = null;
      if (settings.expiryType === 'days' && settings.pointsExpiryDays) {
        expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + settings.pointsExpiryDays);
      } else if (settings.expiryType === 'date' && settings.pointsExpiryDate) {
        expiryDate = new Date(settings.pointsExpiryDate);
      }

      // Create point record
      await db.insert(customerRewardPoints).values({
        customerId,
        points: calculation.pointsToEarn,
        earnedFromOrderId: orderId,
        expiryDate: expiryDate,
        isActive: true,
        description: `Earned ${calculation.pointsToEarn} points from order #${orderId}`
      });

      console.log(`Awarded ${calculation.pointsToEarn} points to customer ${customerId} for order ${orderId}`);
      return true;
    } catch (error) {
      console.error('Error awarding points:', error);
      return false;
    }
  }

  /**
   * Get customer's available points balance
   */
  async getCustomerPointsBalance(customerId: string): Promise<number> {
    const result = await db
      .select({ total: sum(customerRewardPoints.points) })
      .from(customerRewardPoints)
      .where(
        and(
          eq(customerRewardPoints.customerId, customerId),
          eq(customerRewardPoints.isActive, true),
          or(
            isNull(customerRewardPoints.expiryDate),
            lt(new Date(), customerRewardPoints.expiryDate)
          )
        )
      );

    return Number(result[0]?.total || 0);
  }

  /**
   * Get comprehensive customer points summary
   */
  async getCustomerPointsSummary(customerId: string): Promise<CustomerPointsSummary> {
    // Get all point transactions
    const allTransactions = await db
      .select()
      .from(customerRewardPoints)
      .where(eq(customerRewardPoints.customerId, customerId))
      .orderBy(customerRewardPoints.earnedDate);

    const now = new Date();
    let totalPoints = 0;
    let availablePoints = 0;
    let expiredPoints = 0;
    let pendingExpiry = 0;

    const transactions: CustomerPointTransaction[] = [];

    for (const transaction of allTransactions) {
      const isExpired = transaction.expiryDate && new Date(transaction.expiryDate) < now;
      const isExpiringSoon = transaction.expiryDate && 
        new Date(transaction.expiryDate).getTime() - now.getTime() < (7 * 24 * 60 * 60 * 1000); // 7 days

      if (transaction.isActive && !isExpired) {
        availablePoints += transaction.points;
        if (isExpiringSoon) {
          pendingExpiry += transaction.points;
        }
      } else if (isExpired) {
        expiredPoints += transaction.points;
      }

      totalPoints += transaction.points;

      transactions.push({
        id: transaction.id,
        points: transaction.points,
        type: transaction.points > 0 ? 'earned' : 'redeemed',
        orderId: transaction.earnedFromOrderId || undefined,
        description: transaction.description || 'Points transaction',
        date: transaction.earnedDate?.toISOString() || transaction.createdAt?.toISOString() || '',
        expiryDate: transaction.expiryDate?.toISOString()
      });
    }

    return {
      totalPoints,
      availablePoints,
      expiredPoints,
      pendingExpiry,
      transactions: transactions.reverse() // Most recent first
    };
  }

  /**
   * Validate if points can be redeemed for a discount
   */
  async validateRedemption(customerId: string, pointsToRedeem: number): Promise<RedemptionValidation> {
    const settings = await this.getSettings();
    
    if (!settings || !settings.isActive) {
      return { isValid: false, error: 'Reward points system is not active' };
    }

    if (pointsToRedeem < settings.minimumRedemption) {
      return { 
        isValid: false, 
        error: `Minimum redemption is ${settings.minimumRedemption} points` 
      };
    }

    if (settings.maximumRedemption && pointsToRedeem > settings.maximumRedemption) {
      return { 
        isValid: false, 
        error: `Maximum redemption is ${settings.maximumRedemption} points per order` 
      };
    }

    const availablePoints = await this.getCustomerPointsBalance(customerId);
    
    if (pointsToRedeem > availablePoints) {
      return { 
        isValid: false, 
        error: `Insufficient points. You have ${availablePoints} available points` 
      };
    }

    // Calculate discount amount
    const discountAmount = (pointsToRedeem / settings.redeemRatePoints) * settings.redeemRateAmount;

    return {
      isValid: true,
      discountAmount,
      pointsToRedeem
    };
  }

  /**
   * Redeem points for a discount (deduct points from customer)
   */
  async redeemPoints(customerId: string, pointsToRedeem: number, orderId?: number): Promise<boolean> {
    try {
      const validation = await this.validateRedemption(customerId, pointsToRedeem);
      
      if (!validation.isValid) {
        console.error('Invalid redemption:', validation.error);
        return false;
      }

      // Create negative point record for redemption
      await db.insert(customerRewardPoints).values({
        customerId,
        points: -pointsToRedeem,
        earnedFromOrderId: orderId,
        expiryDate: null, // Redemptions don't expire
        isActive: true,
        description: `Redeemed ${pointsToRedeem} points for $${validation.discountAmount?.toFixed(2)} discount`
      });

      console.log(`Customer ${customerId} redeemed ${pointsToRedeem} points for $${validation.discountAmount?.toFixed(2)}`);
      return true;
    } catch (error) {
      console.error('Error redeeming points:', error);
      return false;
    }
  }

  /**
   * Cleanup expired points (run periodically)
   */
  async cleanupExpiredPoints(): Promise<number> {
    try {
      const now = new Date();
      
      // Find expired active point records
      const expiredRecords = await db
        .select()
        .from(customerRewardPoints)
        .where(
          and(
            eq(customerRewardPoints.isActive, true),
            lt(customerRewardPoints.expiryDate, now)
          )
        );

      let expiredCount = 0;
      
      // Deactivate expired records
      for (const record of expiredRecords) {
        await db
          .update(customerRewardPoints)
          .set({ 
            isActive: false,
            description: record.description + ' (Expired)'
          })
          .where(eq(customerRewardPoints.id, record.id));
        
        expiredCount++;
      }

      if (expiredCount > 0) {
        console.log(`Cleaned up ${expiredCount} expired point records`);
      }

      return expiredCount;
    } catch (error) {
      console.error('Error cleaning up expired points:', error);
      return 0;
    }
  }
}

export const rewardPointsService = new RewardPointsService();