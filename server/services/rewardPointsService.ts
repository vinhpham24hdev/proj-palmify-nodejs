import { customersStorage } from '../storage/customers';
import { settingsStorage } from '../storage/settings';
import type { RewardPointsSettings } from '@shared/schema';

export class RewardPointsService {
  
  /**
   * Calculate points to be earned from an order amount
   */
  static async calculatePointsFromOrder(orderAmount: number): Promise<number> {
    const settings = await settingsStorage.getRewardPointsSettings();
    if (!settings || !settings.isActive) {
      return 0;
    }

    // Calculate points based on earn rate
    // earnRateAmount: amount spent to earn points
    // earnRatePoints: points earned per amount
    const pointsEarned = Math.floor((orderAmount / settings.earnRateAmount) * settings.earnRatePoints);
    
    return pointsEarned;
  }

  /**
   * Award points to a customer for completing an order
   */
  static async awardPointsForOrder(customerId: string, orderId: number, orderAmount: number): Promise<boolean> {
    try {
      const pointsToAward = await this.calculatePointsFromOrder(orderAmount);
      
      if (pointsToAward <= 0) {
        return true; // No points to award but not an error
      }

      const settings = await settingsStorage.getRewardPointsSettings();
      if (!settings) {
        return false;
      }

      // Calculate expiry date based on settings
      let expiryDate: Date | null = null;
      if (settings.expiryType === 'days' && settings.pointsExpiryDays) {
        expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + settings.pointsExpiryDays);
      } else if (settings.expiryType === 'date' && settings.pointsExpiryDate) {
        expiryDate = new Date(settings.pointsExpiryDate);
      }

      // Create reward points record
      await customersStorage.createCustomerRewardPoints({
        customerId,
        points: pointsToAward,
        earnedFromOrderId: orderId,
        earnedDate: new Date(),
        expiryDate,
        isActive: true,
        description: `Earned from order #${orderId} (HK$${orderAmount.toFixed(2)})`
      });

      console.log(`Awarded ${pointsToAward} points to customer ${customerId} for order ${orderId}`);
      return true;
    } catch (error) {
      console.error('Failed to award points:', error);
      return false;
    }
  }

  /**
   * Calculate discount amount from points
   */
  static async calculateDiscountFromPoints(points: number): Promise<number> {
    const settings = await settingsStorage.getRewardPointsSettings();
    if (!settings || !settings.isActive) {
      return 0;
    }

    // redeemRatePoints: points needed for redemption
    // redeemRateAmount: dollar value of redemption
    const discountAmount = (points / settings.redeemRatePoints) * settings.redeemRateAmount;
    
    return Math.floor(discountAmount * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Validate if customer can redeem specified points
   */
  static async validatePointRedemption(customerId: string, pointsToRedeem: number): Promise<{
    valid: boolean;
    message: string;
    availablePoints?: number;
    discountAmount?: number;
  }> {
    try {
      const settings = await settingsStorage.getRewardPointsSettings();
      if (!settings || !settings.isActive) {
        return { valid: false, message: "Reward points system is not active" };
      }

      // Check minimum redemption
      if (pointsToRedeem < settings.minimumRedemption) {
        return { 
          valid: false, 
          message: `Minimum redemption is ${settings.minimumRedemption} points` 
        };
      }

      // Check maximum redemption
      if (settings.maximumRedemption && pointsToRedeem > settings.maximumRedemption) {
        return { 
          valid: false, 
          message: `Maximum redemption per order is ${settings.maximumRedemption} points` 
        };
      }

      // Check available points
      const availablePoints = await customersStorage.getCustomerTotalRewardPoints(customerId);
      if (pointsToRedeem > availablePoints) {
        return { 
          valid: false, 
          message: `Insufficient points. Available: ${availablePoints}, Requested: ${pointsToRedeem}`,
          availablePoints 
        };
      }

      const discountAmount = await this.calculateDiscountFromPoints(pointsToRedeem);

      return {
        valid: true,
        message: "Valid redemption",
        availablePoints,
        discountAmount
      };
    } catch (error) {
      console.error('Failed to validate point redemption:', error);
      return { valid: false, message: "System error validating points" };
    }
  }

  /**
   * Redeem points for discount
   */
  static async redeemPoints(customerId: string, pointsToRedeem: number, orderId?: number): Promise<{
    success: boolean;
    discountAmount?: number;
    message: string;
  }> {
    try {
      const validation = await this.validatePointRedemption(customerId, pointsToRedeem);
      
      if (!validation.valid) {
        return { success: false, message: validation.message };
      }

      const discountAmount = validation.discountAmount!;
      
      // Deduct points
      const deductionSuccess = await customersStorage.deductCustomerRewardPoints(
        customerId,
        pointsToRedeem,
        `Redeemed for HK$${discountAmount.toFixed(2)} discount` + (orderId ? ` on order #${orderId}` : ''),
        orderId
      );

      if (!deductionSuccess) {
        return { success: false, message: "Failed to deduct points" };
      }

      console.log(`Customer ${customerId} redeemed ${pointsToRedeem} points for HK$${discountAmount} discount`);
      
      return {
        success: true,
        discountAmount,
        message: `Successfully redeemed ${pointsToRedeem} points for HK$${discountAmount.toFixed(2)} discount`
      };
    } catch (error) {
      console.error('Failed to redeem points:', error);
      return { success: false, message: "System error redeeming points" };
    }
  }

  /**
   * Get customer's available points and summary
   */
  static async getCustomerPointsSummary(customerId: string): Promise<{
    totalPoints: number;
    expiringPoints: number;
    expiringDate: Date | null;
    settings: RewardPointsSettings | null;
  }> {
    try {
      const totalPoints = await customersStorage.getCustomerTotalRewardPoints(customerId);
      const settings = await settingsStorage.getRewardPointsSettings();
      
      // Get points expiring in next 30 days
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      
      const history = await customersStorage.getCustomerRewardPointsHistory(customerId);
      let expiringPoints = 0;
      let expiringDate: Date | null = null;
      
      for (const record of history) {
        if (record.expiryDate && record.expiryDate <= thirtyDaysFromNow && record.points > 0) {
          expiringPoints += record.points;
          if (!expiringDate || record.expiryDate < expiringDate) {
            expiringDate = record.expiryDate;
          }
        }
      }

      return {
        totalPoints,
        expiringPoints,
        expiringDate,
        settings
      };
    } catch (error) {
      console.error('Failed to get customer points summary:', error);
      return {
        totalPoints: 0,
        expiringPoints: 0,
        expiringDate: null,
        settings: null
      };
    }
  }
}

export default RewardPointsService;