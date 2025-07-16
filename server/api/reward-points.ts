import { Express, Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { rewardPointsService } from '../services/rewardPointsService';
import { requireAuth } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';

// Validation schemas
const redeemPointsSchema = z.object({
  pointsToRedeem: z.number().int().min(1, 'Points to redeem must be at least 1'),
  orderId: z.number().int().optional()
});

const calculateRedemptionSchema = z.object({
  pointsToRedeem: z.number().int().min(1, 'Points to redeem must be at least 1')
});

function handleZodError(error: ZodError, res: Response) {
  return res.status(400).json({
    error: 'Validation failed',
    details: error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }))
  });
}

export function registerRewardPointsRoutes(app: Express): void {

  // Get customer's reward points summary (balance, history, etc.)
  app.get("/api/reward-points/summary", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const summary = await rewardPointsService.getCustomerPointsSummary(customerId);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching reward points summary:", error);
      res.status(500).json({ error: "Failed to fetch reward points summary" });
    }
  });

  // Get customer's current points balance only
  app.get("/api/reward-points/balance", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const balance = await rewardPointsService.getCustomerPointsBalance(customerId);
      res.json({ balance });
    } catch (error) {
      console.error("Error fetching reward points balance:", error);
      res.status(500).json({ error: "Failed to fetch reward points balance" });
    }
  });

  // Calculate discount amount for points redemption (for checkout preview)
  app.post("/api/reward-points/calculate-redemption", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { pointsToRedeem } = calculateRedemptionSchema.parse(req.body);
      
      const validation = await rewardPointsService.validateRedemption(customerId, pointsToRedeem);
      
      if (!validation.isValid) {
        return res.status(400).json({ 
          error: validation.error,
          isValid: false
        });
      }

      res.json({
        isValid: true,
        pointsToRedeem: validation.pointsToRedeem,
        discountAmount: validation.discountAmount
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error calculating redemption:", error);
      res.status(500).json({ error: "Failed to calculate redemption" });
    }
  });

  // Redeem points for discount (actual redemption)
  app.post("/api/reward-points/redeem", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { pointsToRedeem, orderId } = redeemPointsSchema.parse(req.body);
      
      const success = await rewardPointsService.redeemPoints(customerId, pointsToRedeem, orderId);
      
      if (!success) {
        return res.status(400).json({ error: "Failed to redeem points" });
      }

      // Get updated balance
      const newBalance = await rewardPointsService.getCustomerPointsBalance(customerId);
      
      res.json({
        success: true,
        pointsRedeemed: pointsToRedeem,
        newBalance
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error redeeming points:", error);
      res.status(500).json({ error: "Failed to redeem points" });
    }
  });

  // Get current reward points settings (for customer display)
  app.get("/api/reward-points/settings", async (req: Request, res: Response) => {
    try {
      const settings = await rewardPointsService.getSettings();
      
      if (!settings) {
        return res.status(404).json({ error: "Reward points settings not found" });
      }

      // Return only customer-relevant information
      res.json({
        isActive: settings.isActive,
        earnRateAmount: settings.earnRateAmount,
        earnRatePoints: settings.earnRatePoints,
        redeemRatePoints: settings.redeemRatePoints,
        redeemRateAmount: settings.redeemRateAmount,
        minimumRedemption: settings.minimumRedemption,
        maximumRedemption: settings.maximumRedemption,
        expiryType: settings.expiryType,
        pointsExpiryDays: settings.pointsExpiryDays,
        description: settings.description
      });
    } catch (error) {
      console.error("Error fetching reward points settings:", error);
      res.status(500).json({ error: "Failed to fetch reward points settings" });
    }
  });

  // Calculate points for order amount (for preview during shopping)
  app.post("/api/reward-points/calculate-earning", async (req: Request, res: Response) => {
    try {
      const { orderAmount } = z.object({
        orderAmount: z.number().min(0, 'Order amount must be non-negative')
      }).parse(req.body);
      
      const calculation = await rewardPointsService.calculatePointsForOrder(orderAmount);
      
      res.json(calculation);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error calculating points earning:", error);
      res.status(500).json({ error: "Failed to calculate points earning" });
    }
  });

  // Admin endpoint: Award points manually
  app.post("/api/reward-points/award", requireAuth, async (req: Request, res: Response) => {
    try {
      const { customerId, orderId, orderAmount } = z.object({
        customerId: z.string(),
        orderId: z.number().int(),
        orderAmount: z.number().min(0)
      }).parse(req.body);
      
      const success = await rewardPointsService.awardPointsForOrder(customerId, orderId, orderAmount);
      
      if (!success) {
        return res.status(400).json({ error: "Failed to award points" });
      }

      res.json({ success: true, message: "Points awarded successfully" });
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error awarding points:", error);
      res.status(500).json({ error: "Failed to award points" });
    }
  });

  // Admin endpoint: Cleanup expired points
  app.post("/api/reward-points/cleanup-expired", requireAuth, async (req: Request, res: Response) => {
    try {
      const expiredCount = await rewardPointsService.cleanupExpiredPoints();
      res.json({ 
        success: true, 
        expiredCount,
        message: `Cleaned up ${expiredCount} expired point records`
      });
    } catch (error) {
      console.error("Error cleaning up expired points:", error);
      res.status(500).json({ error: "Failed to cleanup expired points" });
    }
  });
}