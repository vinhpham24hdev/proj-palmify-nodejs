// Shared Types for Reward Points API
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema and service interfaces)
export interface RewardPointsSettingsModel {
  id: number;
  earnRateAmount: number;
  earnRatePoints: number;
  redeemRatePoints: number;
  redeemRateAmount: number;
  minimumRedemption: number;
  maximumRedemption: number | null;
  expiryType: string;
  pointsExpiryDays: number | null;
  pointsExpiryDate: Date | null;
  isActive: boolean;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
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

export interface CustomerPointsSummary {
  totalPoints: number;
  availablePoints: number;
  expiredPoints: number;
  pendingExpiry: number;
  transactions: CustomerPointTransaction[];
}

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

// Request/Response Body Types
export interface RedeemPointsRequestBody {
  pointsToRedeem: number;
  orderId?: number;
}

export interface CalculateRedemptionRequestBody {
  pointsToRedeem: number;
}

export interface CalculateEarningRequestBody {
  orderAmount: number;
}

export interface AwardPointsRequestBody {
  customerId: string;
  orderId: number;
  orderAmount: number;
}

// Success Response Types
export interface PointsSummarySuccessResponse {
  success: true;
  data: CustomerPointsSummary;
}

export interface PointsBalanceSuccessResponse {
  success: true;
  data: { balance: number };
}

export interface RedemptionCalculationSuccessResponse {
  success: true;
  data: {
    isValid: boolean;
    pointsToRedeem: number;
    discountAmount: number;
  };
}

export interface RedeemPointsSuccessResponse {
  success: true;
  data: {
    success: boolean;
    pointsRedeemed: number;
    newBalance: number;
  };
}

export interface SettingsSuccessResponse {
  success: true;
  data: {
    isActive: boolean;
    earnRateAmount: number;
    earnRatePoints: number;
    redeemRatePoints: number;
    redeemRateAmount: number;
    minimumRedemption: number;
    maximumRedemption: number | null;
    expiryType: string;
    pointsExpiryDays: number | null;
    description: string | null;
  };
}

export interface EarningCalculationSuccessResponse {
  success: true;
  data: PointCalculation;
}

export interface AwardPointsSuccessResponse {
  success: true;
  data: {
    success: boolean;
    message: string;
  };
}

export interface CleanupExpiredSuccessResponse {
  success: true;
  data: {
    success: boolean;
    expiredCount: number;
    message: string;
  };
}

// Error Response Types
export interface RewardPointsErrorResponse {
  success: false;
  error: string;
  details?: string | Array<{
    field: string;
    message: string;
  }>;
}

// Union Response Types
export type GetPointsSummaryResponse = CustomerPointsSummary | RewardPointsErrorResponse;
export type GetPointsBalanceResponse = { balance: number } | RewardPointsErrorResponse;
export type CalculateRedemptionResponse = {
  isValid: boolean;
  pointsToRedeem: number;
  discountAmount: number;
} | {
  error: string;
  isValid: false;
} | RewardPointsErrorResponse;
export type RedeemPointsResponse = {
  success: boolean;
  pointsRedeemed: number;
  newBalance: number;
} | RewardPointsErrorResponse;
export type GetSettingsResponse = {
  isActive: boolean;
  earnRateAmount: number;
  earnRatePoints: number;
  redeemRatePoints: number;
  redeemRateAmount: number;
  minimumRedemption: number;
  maximumRedemption: number | null;
  expiryType: string;
  pointsExpiryDays: number | null;
  description: string | null;
} | RewardPointsErrorResponse;
export type CalculateEarningResponse = PointCalculation | RewardPointsErrorResponse;
export type AwardPointsResponse = { success: boolean; message: string } | RewardPointsErrorResponse;
export type CleanupExpiredResponse = {
  success: boolean;
  expiredCount: number;
  message: string;
} | RewardPointsErrorResponse;

// Express Parameter Types
// GET /api/reward-points/summary
export interface GetPointsSummaryParams extends ParamsDictionary {}
export interface GetPointsSummaryRequestBody {}
export interface GetPointsSummaryQuery {}

// GET /api/reward-points/balance
export interface GetPointsBalanceParams extends ParamsDictionary {}
export interface GetPointsBalanceRequestBody {}
export interface GetPointsBalanceQuery {}

// POST /api/reward-points/calculate-redemption
export interface CalculateRedemptionParams extends ParamsDictionary {}
export interface CalculateRedemptionQuery {}

// POST /api/reward-points/redeem
export interface RedeemPointsParams extends ParamsDictionary {}
export interface RedeemPointsQuery {}

// GET /api/reward-points/settings
export interface GetSettingsParams extends ParamsDictionary {}
export interface GetSettingsRequestBody {}
export interface GetSettingsQuery {}

// POST /api/reward-points/calculate-earning
export interface CalculateEarningParams extends ParamsDictionary {}
export interface CalculateEarningQuery {}

// POST /api/reward-points/award
export interface AwardPointsParams extends ParamsDictionary {}
export interface AwardPointsQuery {}

// POST /api/reward-points/cleanup-expired
export interface CleanupExpiredParams extends ParamsDictionary {}
export interface CleanupExpiredRequestBody {}
export interface CleanupExpiredQuery {}

// Service Interface Types
export interface RewardPointsServiceInterface {
  getSettings(): Promise<RewardPointsSettingsModel | undefined>;
  calculatePointsForOrder(orderAmount: number): Promise<PointCalculation>;
  awardPointsForOrder(customerId: string, orderId: number, orderAmount: number): Promise<boolean>;
  getCustomerPointsBalance(customerId: string): Promise<number>;
  getCustomerPointsSummary(customerId: string): Promise<CustomerPointsSummary>;
  validateRedemption(customerId: string, pointsToRedeem: number): Promise<RedemptionValidation>;
  redeemPoints(customerId: string, pointsToRedeem: number, orderId?: number): Promise<boolean>;
  cleanupExpiredPoints(): Promise<number>;
}