import { Express, Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { rewardPointsService } from '../services/rewardPointsService';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  // Response Types
  GetPointsSummaryResponse,
  GetPointsBalanceResponse,
  CalculateRedemptionResponse,
  RedeemPointsResponse,
  GetSettingsResponse,
  CalculateEarningResponse,
  AwardPointsResponse,
  CleanupExpiredResponse,
  // Request Body Types
  RedeemPointsRequestBody,
  CalculateRedemptionRequestBody,
  CalculateEarningRequestBody,
  AwardPointsRequestBody,
  // Express Parameter Types
  GetPointsSummaryParams,
  GetPointsSummaryRequestBody,
  GetPointsSummaryQuery,
  GetPointsBalanceParams,
  GetPointsBalanceRequestBody,
  GetPointsBalanceQuery,
  CalculateRedemptionParams,
  CalculateRedemptionQuery,
  RedeemPointsParams,
  RedeemPointsQuery,
  GetSettingsParams,
  GetSettingsRequestBody,
  GetSettingsQuery,
  CalculateEarningParams,
  CalculateEarningQuery,
  AwardPointsParams,
  AwardPointsQuery,
  CleanupExpiredParams,
  CleanupExpiredRequestBody,
  CleanupExpiredQuery
} from '../../types/rewardPoints';

// Validation schemas
const redeemPointsSchema = z.object({
  pointsToRedeem: z.number().int().min(1, 'Points to redeem must be at least 1'),
  orderId: z.number().int().optional()
});

const calculateRedemptionSchema = z.object({
  pointsToRedeem: z.number().int().min(1, 'Points to redeem must be at least 1')
});

// handleZodError function (inline)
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
  app.get<GetPointsSummaryParams, GetPointsSummaryResponse, GetPointsSummaryRequestBody, GetPointsSummaryQuery>("/api/reward-points/summary", requireAuth, async (req: AuthenticatedRequest<GetPointsSummaryParams, GetPointsSummaryResponse, GetPointsSummaryRequestBody, GetPointsSummaryQuery>, res: Response<GetPointsSummaryResponse>) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" } as GetPointsSummaryResponse);
      }

      const summary = await rewardPointsService.getCustomerPointsSummary(customerId);
      res.json(summary as GetPointsSummaryResponse);
    } catch (error) {
      console.error("Error fetching reward points summary:", error);
      res.status(500).json({ error: "Failed to fetch reward points summary" } as GetPointsSummaryResponse);
    }
  });

  // Get customer's current points balance only
  app.get<GetPointsBalanceParams, GetPointsBalanceResponse, GetPointsBalanceRequestBody, GetPointsBalanceQuery>("/api/reward-points/balance", requireAuth, async (req: AuthenticatedRequest<GetPointsBalanceParams, GetPointsBalanceResponse, GetPointsBalanceRequestBody, GetPointsBalanceQuery>, res: Response<GetPointsBalanceResponse>) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" } as GetPointsBalanceResponse);
      }

      const balance = await rewardPointsService.getCustomerPointsBalance(customerId);
      res.json({ balance } as GetPointsBalanceResponse);
    } catch (error) {
      console.error("Error fetching reward points balance:", error);
      res.status(500).json({ error: "Failed to fetch reward points balance" } as GetPointsBalanceResponse);
    }
  });

  // Calculate discount amount for points redemption (for checkout preview)
  app.post<CalculateRedemptionParams, CalculateRedemptionResponse, CalculateRedemptionRequestBody, CalculateRedemptionQuery>("/api/reward-points/calculate-redemption", requireAuth, async (req: AuthenticatedRequest<CalculateRedemptionParams, CalculateRedemptionResponse, CalculateRedemptionRequestBody, CalculateRedemptionQuery>, res: Response<CalculateRedemptionResponse>) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" } as CalculateRedemptionResponse);
      }

      const { pointsToRedeem } = calculateRedemptionSchema.parse(req.body) as unknown as CalculateRedemptionRequestBody;
      
      const validation = await rewardPointsService.validateRedemption(customerId, pointsToRedeem);
      
      if (!validation.isValid) {
        return res.status(400).json({ 
          error: validation.error,
          isValid: false
        } as CalculateRedemptionResponse);
      }

      res.json({
        isValid: true,
        pointsToRedeem: validation.pointsToRedeem,
        discountAmount: validation.discountAmount
      } as CalculateRedemptionResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error calculating redemption:", error);
      res.status(500).json({ error: "Failed to calculate redemption" } as CalculateRedemptionResponse);
    }
  });

  // Redeem points for discount (actual redemption)
  app.post<RedeemPointsParams, RedeemPointsResponse, RedeemPointsRequestBody, RedeemPointsQuery>("/api/reward-points/redeem", requireAuth, async (req: AuthenticatedRequest<RedeemPointsParams, RedeemPointsResponse, RedeemPointsRequestBody, RedeemPointsQuery>, res: Response<RedeemPointsResponse>) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" } as RedeemPointsResponse);
      }

      const { pointsToRedeem, orderId } = redeemPointsSchema.parse(req.body) as unknown as RedeemPointsRequestBody;
      
      const success = await rewardPointsService.redeemPoints(customerId, pointsToRedeem, orderId);
      
      if (!success) {
        return res.status(400).json({ error: "Failed to redeem points" } as RedeemPointsResponse);
      }

      // Get updated balance
      const newBalance = await rewardPointsService.getCustomerPointsBalance(customerId);
      
      res.json({
        success: true,
        pointsRedeemed: pointsToRedeem,
        newBalance
      } as RedeemPointsResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error redeeming points:", error);
      res.status(500).json({ error: "Failed to redeem points" } as RedeemPointsResponse);
    }
  });

  // Get current reward points settings (for customer display)
  app.get<GetSettingsParams, GetSettingsResponse, GetSettingsRequestBody, GetSettingsQuery>("/api/reward-points/settings", async (req: Request<GetSettingsParams, GetSettingsResponse, GetSettingsRequestBody, GetSettingsQuery>, res: Response<GetSettingsResponse>) => {
    try {
      const settings = await rewardPointsService.getSettings();
      
      if (!settings) {
        return res.status(404).json({ error: "Reward points settings not found" } as GetSettingsResponse);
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
      } as GetSettingsResponse);
    } catch (error) {
      console.error("Error fetching reward points settings:", error);
      res.status(500).json({ error: "Failed to fetch reward points settings" } as GetSettingsResponse);
    }
  });

  // Calculate points for order amount (for preview during shopping)
  app.post<CalculateEarningParams, CalculateEarningResponse, CalculateEarningRequestBody, CalculateEarningQuery>("/api/reward-points/calculate-earning", async (req: Request<CalculateEarningParams, CalculateEarningResponse, CalculateEarningRequestBody, CalculateEarningQuery>, res: Response<CalculateEarningResponse>) => {
    try {
      const { orderAmount } = z.object({
        orderAmount: z.number().min(0, 'Order amount must be non-negative')
      }).parse(req.body) as unknown as CalculateEarningRequestBody;
      
      const calculation = await rewardPointsService.calculatePointsForOrder(orderAmount);
      
      res.json(calculation as CalculateEarningResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error calculating points earning:", error);
      res.status(500).json({ error: "Failed to calculate points earning" } as CalculateEarningResponse);
    }
  });

  // Admin endpoint: Award points manually
  app.post<AwardPointsParams, AwardPointsResponse, AwardPointsRequestBody, AwardPointsQuery>("/api/reward-points/award", requireAuth, async (req: AuthenticatedRequest<AwardPointsParams, AwardPointsResponse, AwardPointsRequestBody, AwardPointsQuery>, res: Response<AwardPointsResponse>) => {
    try {
      const { customerId, orderId, orderAmount } = z.object({
        customerId: z.string(),
        orderId: z.number().int(),
        orderAmount: z.number().min(0)
      }).parse(req.body) as unknown as AwardPointsRequestBody;
      
      const success = await rewardPointsService.awardPointsForOrder(customerId, orderId, orderAmount);
      
      if (!success) {
        return res.status(400).json({ error: "Failed to award points" } as AwardPointsResponse);
      }

      res.json({ success: true, message: "Points awarded successfully" } as AwardPointsResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error awarding points:", error);
      res.status(500).json({ error: "Failed to award points" } as AwardPointsResponse);
    }
  });

  // Admin endpoint: Cleanup expired points
  app.post<CleanupExpiredParams, CleanupExpiredResponse, CleanupExpiredRequestBody, CleanupExpiredQuery>("/api/reward-points/cleanup-expired", requireAuth, async (req: AuthenticatedRequest<CleanupExpiredParams, CleanupExpiredResponse, CleanupExpiredRequestBody, CleanupExpiredQuery>, res: Response<CleanupExpiredResponse>) => {
    try {
      const expiredCount = await rewardPointsService.cleanupExpiredPoints();
      res.json({ 
        success: true, 
        expiredCount,
        message: `Cleaned up ${expiredCount} expired point records`
      } as CleanupExpiredResponse);
    } catch (error) {
      console.error("Error cleaning up expired points:", error);
      res.status(500).json({ error: "Failed to cleanup expired points" } as CleanupExpiredResponse);
    }
  });
}