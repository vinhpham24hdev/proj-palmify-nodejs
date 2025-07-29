import { z } from 'zod';
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models
export interface WalletPassModel {
  id: number;
  passType: 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card';
  membershipLevelId?: number;
  membershipLevelName?: string; // Populated when joined with membership levels
  passHeader: string;
  cardColor: string;
  regularTextColor: string;
  secondaryTextColor: string;
  logoUrl?: string;
  bannerUrl?: string;
  isActive: boolean;
  activateForGiftCards: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletPassCustomerModel {
  id: number;
  customerId: string;
  passId: number;
  serialNumber: string;
  authenticationToken: string;
  passData: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Request Body Types
export interface CreateWalletPassRequestBody {
  passType: 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card';
  membershipLevelId?: number;
  passHeader: string;
  cardColor: string;
  regularTextColor: string;
  secondaryTextColor: string;
  logoUrl?: string;
  bannerUrl?: string;
  isActive?: boolean;
  activateForGiftCards?: boolean;
}

export interface UpdateWalletPassRequestBody {
  passType?: 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card';
  membershipLevelId?: number;
  passHeader?: string;
  cardColor?: string;
  regularTextColor?: string;
  secondaryTextColor?: string;
  logoUrl?: string;
  bannerUrl?: string;
  isActive?: boolean;
  activateForGiftCards?: boolean;
}

export interface CreateCustomerPassRequestBody {
  customerId: string;
  passId: number;
  passData: Record<string, unknown>;
}

export interface UpdateCustomerPassRequestBody {
  passData?: Record<string, unknown>;
  isActive?: boolean;
}

// Express Parameter Types
export interface WalletPassIdParams extends ParamsDictionary {
  id: string;
}

export interface CustomerPassIdParams extends ParamsDictionary {
  id: string;
}

export interface CustomerIdParams extends ParamsDictionary {
  customerId: string;
}

// Response Types
export interface WalletPassSuccessResponse {
  success: true;
  data: WalletPassModel;
}

export interface WalletPassListSuccessResponse {
  success: true;
  data: WalletPassModel[];
}

export interface CustomerPassSuccessResponse {
  success: true;
  data: WalletPassCustomerModel;
}

export interface CustomerPassListSuccessResponse {
  success: true;
  data: WalletPassCustomerModel[];
}

export interface DeleteWalletPassSuccessResponse {
  success: true;
  message: string;
}

export interface DeleteCustomerPassSuccessResponse {
  success: true;
  message: string;
}

export interface WalletErrorResponse {
  success: false;
  error: string;
  details?: string;
}

// Union Response Types
export type WalletPassResponse = WalletPassSuccessResponse | WalletErrorResponse;
export type WalletPassListResponse = WalletPassListSuccessResponse | WalletErrorResponse;
export type CustomerPassResponse = CustomerPassSuccessResponse | WalletErrorResponse;
export type CustomerPassListResponse = CustomerPassListSuccessResponse | WalletErrorResponse;
export type DeleteWalletPassResponse = DeleteWalletPassSuccessResponse | WalletErrorResponse;
export type DeleteCustomerPassResponse = DeleteCustomerPassSuccessResponse | WalletErrorResponse;

// Frontend Form Types
export interface WalletPassFormData {
  passType: 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card';
  passHeader: string;
  cardColor: string;
  regularTextColor: string;
  secondaryTextColor: string;
  logoUrl?: string;
  bannerUrl?: string;
  isActive: boolean;
  activateForGiftCards: boolean;
}

export interface WalletPassTableData {
  id: number;
  passType: string;
  passHeader: string;
  cardColor: string;
  isActive: boolean;
  activateForGiftCards: boolean;
  createdAt: string;
}

// Validation Schemas
export const createWalletPassSchema = z.object({
  passType: z.enum(['gift_card', 'loyalty_card', 'coupon', 'store_card']),
  passHeader: z.string().min(1, 'Pass header is required').max(100),
  cardColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be valid hex color'),
  regularTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be valid hex color'),
  secondaryTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be valid hex color'),
  logoUrl: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
  activateForGiftCards: z.boolean().default(false),
});

export const updateWalletPassSchema = createWalletPassSchema.partial();

export const createCustomerPassSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  passId: z.number().min(1, 'Pass ID is required'),
  passData: z.record(z.unknown()).default({}),
});

export const updateCustomerPassSchema = z.object({
  passData: z.record(z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

// Storage Interface
export interface IWalletStorage {
  // Wallet Pass Templates
  getWalletPasses(): Promise<WalletPassModel[]>;
  getWalletPass(id: number): Promise<WalletPassModel | null>;
  createWalletPass(data: CreateWalletPassRequestBody): Promise<WalletPassModel>;
  updateWalletPass(id: number, data: UpdateWalletPassRequestBody): Promise<WalletPassModel | null>;
  deleteWalletPass(id: number): Promise<boolean>;
  
  // Customer Passes
  getCustomerPasses(customerId?: string): Promise<WalletPassCustomerModel[]>;
  getCustomerPass(id: number): Promise<WalletPassCustomerModel | null>;
  createCustomerPass(data: CreateCustomerPassRequestBody): Promise<WalletPassCustomerModel>;
  updateCustomerPass(id: number, data: UpdateCustomerPassRequestBody): Promise<WalletPassCustomerModel | null>;
  deleteCustomerPass(id: number): Promise<boolean>;
  
  // Utility methods
  getActiveWalletPasses(): Promise<WalletPassModel[]>;
  getCustomerPassesByPassId(passId: number): Promise<WalletPassCustomerModel[]>;
}

// Mobile App API Types
export interface MobileWalletPassData {
  id: number;
  passType: string;
  passHeader: string;
  cardColor: string;
  regularTextColor: string;
  secondaryTextColor: string;
  logoUrl?: string;
  bannerUrl?: string;
  serialNumber?: string;
  passData?: Record<string, unknown>;
}

export interface MobileWalletResponse {
  success: true;
  passes: MobileWalletPassData[];
}

export type MobileWalletApiResponse = MobileWalletResponse | WalletErrorResponse;