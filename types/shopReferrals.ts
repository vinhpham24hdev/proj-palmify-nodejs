/**
 * Comprehensive TypeScript types for shop referrals API endpoints
 * Shared between client and server for maximum type safety and mobile app compatibility
 */

import { ParamsDictionary } from 'express-serve-static-core';

// Core Referral Data Models
export interface ShopReferralCode {
  id: number;
  customerId: string;
  code: string;
  isActive: boolean;
  usageCount: number;
  maxUses?: number | null;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}

export interface ShopReferral {
  id: number;
  referrerId: string;  
  referredId: string;
  referralCodeId: number;
  status: string;
  referrerRewardClaimed: boolean;
  referrerRewardType?: string | null;
  referrerRewardValue?: number | null;
  referrerRewardDiscountId?: number | null;
  newCustomerRewardClaimed: boolean;
  newCustomerRewardType?: string | null;
  newCustomerRewardValue?: number | null;
  newCustomerRewardDiscountId?: number | null;
  createdAt: Date | string | null;
  completedAt?: Date | string | null;
  referralCode?: ShopReferralCode;
  referred?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
  };
}

export interface ShopReferralStats {
  totalReferrals: number;
  completedReferrals: number;
  pendingReferrals: number;
  totalRewards: number;
  conversionRate: number;
}

// Express Parameter Types (extending ParamsDictionary for full compatibility)

// Get referral code endpoint parameters (authenticated)
export interface GetReferralCodeParams extends ParamsDictionary {}
export interface GetReferralCodeQuery {
  [key: string]: string | string[] | undefined;
}
export interface GetReferralCodeRequestBody {}

// Generate referral code endpoint parameters (authenticated)
export interface GenerateReferralCodeParams extends ParamsDictionary {}
export interface GenerateReferralCodeQuery {
  [key: string]: string | string[] | undefined;
}
export interface GenerateReferralCodeRequestBody {}

// Get referrals endpoint parameters (authenticated)
export interface GetReferralsParams extends ParamsDictionary {}
export interface GetReferralsQuery {
  [key: string]: string | string[] | undefined;
}
export interface GetReferralsRequestBody {}

// Get referral stats endpoint parameters (authenticated)
export interface GetReferralStatsParams extends ParamsDictionary {}
export interface GetReferralStatsQuery {
  [key: string]: string | string[] | undefined;
}
export interface GetReferralStatsRequestBody {}

// Validate referral code endpoint parameters (public)
export interface ValidateReferralCodeParams extends ParamsDictionary {
  code: string;
}
export interface ValidateReferralCodeQuery {
  [key: string]: string | string[] | undefined;
}
export interface ValidateReferralCodeRequestBody {}

// Apply referral code endpoint parameters (public)
export interface ApplyReferralCodeParams extends ParamsDictionary {}
export interface ApplyReferralCodeQuery {
  [key: string]: string | string[] | undefined;
}
export interface ApplyReferralCodeRequestBody {
  referralCode: string;
  customerId: string;
}

// API Response Types (Success/Error unions for mobile app compatibility)

// Get Referral Code API Response
export type GetReferralCodeResponse = GetReferralCodeSuccessResponse | GetReferralCodeErrorResponse;

export interface GetReferralCodeSuccessResponse {
  referralCode: ShopReferralCode | null;
}

export interface GetReferralCodeErrorResponse {
  message: string;
  error?: string;
}

// Generate Referral Code API Response
export type GenerateReferralCodeResponse = GenerateReferralCodeSuccessResponse | GenerateReferralCodeErrorResponse;

export interface GenerateReferralCodeSuccessResponse {
  success: true;
  referralCode: ShopReferralCode;
  message: string;
}

export interface GenerateReferralCodeErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Get Referrals API Response
export type GetReferralsResponse = GetReferralsSuccessResponse | GetReferralsErrorResponse;

export interface GetReferralsSuccessResponse {
  referrals: ShopReferral[];
  totalCount: number;
}

export interface GetReferralsErrorResponse {
  message: string;
  error?: string;
}

// Get Referral Stats API Response
export type GetReferralStatsResponse = GetReferralStatsSuccessResponse | GetReferralStatsErrorResponse;

export interface GetReferralStatsSuccessResponse {
  stats: ShopReferralStats;
}

export interface GetReferralStatsErrorResponse {
  message: string;
  error?: string;
}

// Validate Referral Code API Response (public endpoint)
export type ValidateReferralCodeResponse = ValidateReferralCodeSuccessResponse | ValidateReferralCodeErrorResponse;

export interface ValidateReferralCodeSuccessResponse {
  valid: boolean;
  referralCode?: ShopReferralCode;
  message?: string;
}

export interface ValidateReferralCodeErrorResponse {
  valid: false;
  message: string;
  error?: string;
}

// Apply Referral Code API Response (public endpoint)
export type ApplyReferralCodeResponse = ApplyReferralCodeSuccessResponse | ApplyReferralCodeErrorResponse;

export interface ApplyReferralCodeSuccessResponse {
  success: true;
  referral: ShopReferral;
  message: string;
}

export interface ApplyReferralCodeErrorResponse {
  success: false;
  message: string;
  error?: string;
}