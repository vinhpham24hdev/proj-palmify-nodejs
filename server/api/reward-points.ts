import { Express, Request, Response } from 'express';
import { customerAuth, AuthenticatedRequest } from '../middleware/auth';
import RewardPointsService from '../services/rewardPointsService';
import { customersStorage } from '../storage/customers';
import { z } from 'zod';

const redeemPointsSchema = z.object({
  pointsToRedeem: z.number().int().min(1, "Must redeem at least 1 point"),
  orderId: z.number().int().optional()
});

export function registerRewardPointsRoutes(app: Express) {
  
  // Get customer's reward points summary
  app.get("/api/shop/reward-points/summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const summary = await RewardPointsService.getCustomerPointsSummary(customerId);
      
      res.json({
        customerId,
        totalPoints: summary.totalPoints,
        expiringPoints: summary.expiringPoints,
        expiringDate: summary.expiringDate,
        settings: summary.settings ? {
          earnRateAmount: summary.settings.earnRateAmount,
          earnRatePoints: summary.settings.earnRatePoints,
          redeemRatePoints: summary.settings.redeemRatePoints,
          redeemRateAmount: summary.settings.redeemRateAmount,
          minimumRedemption: summary.settings.minimumRedemption,
          maximumRedemption: summary.settings.maximumRedemption,
          isActive: summary.settings.isActive
        } : null
      });
    } catch (error) {
      console.error("Error fetching reward points summary:", error);
      res.status(500).json({ message: "Failed to fetch reward points summary" });
    }
  });

  // Get customer's reward points history
  app.get("/api/shop/reward-points/history", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const history = await customersStorage.getCustomerRewardPointsHistory(customerId);
      
      res.json({
        customerId,
        history: history.map(record => ({
          id: record.id,
          points: record.points,
          earnedDate: record.earnedDate,
          expiryDate: record.expiryDate,
          description: record.description,
          earnedFromOrderId: record.earnedFromOrderId,
          isActive: record.isActive
        }))
      });
    } catch (error) {
      console.error("Error fetching reward points history:", error);
      res.status(500).json({ message: "Failed to fetch reward points history" });
    }
  });

  // Validate point redemption (without actually redeeming)
  app.post("/api/shop/reward-points/validate", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const validation = redeemPointsSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validation.error.errors 
        });
      }

      const { pointsToRedeem } = validation.data;
      
      const result = await RewardPointsService.validatePointRedemption(customerId, pointsToRedeem);
      
      res.json(result);
    } catch (error) {
      console.error("Error validating point redemption:", error);
      res.status(500).json({ message: "Failed to validate point redemption" });
    }
  });

  // Calculate discount amount from points
  app.post("/api/shop/reward-points/calculate-discount", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { points } = req.body;
      
      if (!points || points <= 0) {
        return res.status(400).json({ error: "Valid points amount required" });
      }

      const discountAmount = await RewardPointsService.calculateDiscountFromPoints(points);
      
      res.json({
        points,
        discountAmount
      });
    } catch (error) {
      console.error("Error calculating discount from points:", error);
      res.status(500).json({ message: "Failed to calculate discount amount" });
    }
  });

  // Redeem points for discount (use with caution - typically done during order processing)
  app.post("/api/shop/reward-points/redeem", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const validation = redeemPointsSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validation.error.errors 
        });
      }

      const { pointsToRedeem, orderId } = validation.data;
      
      const result = await RewardPointsService.redeemPoints(customerId, pointsToRedeem, orderId);
      
      if (!result.success) {
        return res.status(400).json({ 
          error: result.message 
        });
      }

      res.json({
        success: true,
        message: result.message,
        pointsRedeemed: pointsToRedeem,
        discountAmount: result.discountAmount
      });
    } catch (error) {
      console.error("Error redeeming points:", error);
      res.status(500).json({ message: "Failed to redeem points" });
    }
  });

  // Get points that would be earned from an order amount (for preview)
  app.post("/api/shop/reward-points/preview", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { orderAmount } = req.body;
      
      if (!orderAmount || orderAmount <= 0) {
        return res.status(400).json({ error: "Valid order amount required" });
      }

      const pointsToEarn = await RewardPointsService.calculatePointsFromOrder(orderAmount);
      
      res.json({
        orderAmount,
        pointsToEarn
      });
    } catch (error) {
      console.error("Error calculating points preview:", error);
      res.status(500).json({ message: "Failed to calculate points preview" });
    }
  });
}

export default registerRewardPointsRoutes;