// Shared TypeScript types for Shop Membership API
// Used by both client and server for type safety and API contract enforcement

import { ParamsDictionary } from 'express-serve-static-core';

// Core Membership Data Models (matching database schema)
export interface MembershipLevel {
  id: number;
  name: string;
  description?: string | null;
  minSpendAmount: number;
  maxSpendAmount?: number | null;
  discountPercentage: number;
  color?: string | null;
  icon?: string | null;
  benefits?: string[] | null;
  cardImageUrl?: string | null;
  isActive?: boolean | null;
  sortOrder?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerMembership {
  id: number;
  customerId: string;
  membershipLevelId: number;
  totalSpent: number;
  membershipNumber?: string | null;
  expirationDate?: Date | null;
  isActive?: boolean | null;
  createdAt: Date;
  updatedAt: Date;
  membershipLevel?: MembershipLevel;
}

export interface MembershipProgress {
  currentTier: MembershipLevel | null;
  nextTier: MembershipLevel | null;
  totalSpent: number;
  remainingSpend: number;
  progress: number;
  membershipLevels: MembershipLevel[];
}

export interface RewardPoint {
  id: number;
  customerId: string;
  points: number;
  source: string;
  description?: string;
  expiresAt?: string | Date | null;
  isActive: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface RewardPointsSummary {
  totalPoints: number;
  availablePoints: number;
  expiredPoints: number;
  expiringPoints: number;
  transactions: RewardPoint[];
  earningRate: number;
  redemptionRate: number;
  minimumRedemption: number;
}

// API Request Bodies
export interface GetCustomerMembershipRequestBody {}

export interface GetMembershipSummaryRequestBody {}

export interface GetRewardPointsBalanceRequestBody {}

// API Response Types - Success Responses
export interface CustomerMembershipSuccessResponse {
  success: true;
  data: CustomerMembership & { membershipLevel: MembershipLevel };
}

export interface MembershipSummarySuccessResponse {
  success: true;
  customer: {
    id: string;
    name?: string;
    email: string;
    totalSpent: number;
  };
  currentMembership: CustomerMembership & { membershipLevel: MembershipLevel };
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

export interface RewardPointsBalanceSuccessResponse {
  success: true;
  customerId: string;
  totalPoints: number;
  availablePoints: number;
  expiringPoints: number;
  rewardProgram: {
    earningRate: number;
    redemptionRate: number;
    minimumRedemption: number;
  };
}

// API Response Types - Error Responses
export interface CustomerMembershipErrorResponse {
  success: false;
  message: string;
  error?: string;
}

export interface MembershipSummaryErrorResponse {
  success: false;
  message: string;
  error?: string;
}

export interface RewardPointsBalanceErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Express Request Parameter Types (extending ParamsDictionary for full compatibility)
export interface GetCustomerMembershipParams extends ParamsDictionary {}

export interface GetMembershipSummaryParams extends ParamsDictionary {}

export interface GetRewardPointsBalanceParams extends ParamsDictionary {}

// Express Query Parameter Types (with index signature for Express compatibility)
export interface GetCustomerMembershipQuery {
  [key: string]: string | string[] | undefined;
}

export interface GetMembershipSummaryQuery {
  [key: string]: string | string[] | undefined;
}

export interface GetRewardPointsBalanceQuery {
  [key: string]: string | string[] | undefined;
}

// Express Response Types (Union of Success/Error)
export type GetCustomerMembershipResponse = CustomerMembershipSuccessResponse | CustomerMembershipErrorResponse;
export type CustomerMembershipResponse = CustomerMembershipSuccessResponse | CustomerMembershipErrorResponse;
export type MembershipSummaryResponse = MembershipSummarySuccessResponse | MembershipSummaryErrorResponse;
export type RewardPointsBalanceResponse = RewardPointsBalanceSuccessResponse | RewardPointsBalanceErrorResponse;

// Storage Interface Types
export interface IMembershipStorage {
  getMembershipLevels(): Promise<MembershipLevel[]>;
  getCustomerMembership(customerId: string): Promise<CustomerMembership | null>;
  getCustomerMembershipWithLevel(customerId: string): Promise<(CustomerMembership & { membershipLevel: MembershipLevel }) | null>;
  getMembershipSummary(customerId: string): Promise<MembershipProgress>;
  getCustomerRewardPoints(customerId: string): Promise<RewardPoint[]>;
  getRewardPointsSummary(customerId: string): Promise<RewardPointsSummary>;
  calculateMembershipProgress(customerId: string): Promise<MembershipProgress>;
}

// Membership Calculation Types
export interface MembershipCalculation {
  currentTier: MembershipLevel | null;
  nextTier: MembershipLevel | null;
  totalSpent: number;
  remainingSpend: number;
  progress: number;
  progressPercentage: number;
}

// Reward Points Configuration
export interface RewardPointsConfig {
  earningRate: number; // Points per dollar spent
  redemptionRate: number; // Dollars per point redeemed
  minimumRedemption: number; // Minimum points required for redemption
  expirationDays: number; // Days until points expire
}

// Error Response Types
export interface MembershipErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Membership Validation Types
export interface MembershipValidation {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

// Customer Membership Status
export interface CustomerMembershipStatus {
  customerId: string;
  currentLevel: MembershipLevel | null;
  nextLevel: MembershipLevel | null;
  totalSpent: number;
  spendToNextLevel: number;
  progress: number;
  isEligibleForUpgrade: boolean;
  membershipHistory: CustomerMembership[];
}