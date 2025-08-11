import { z } from 'zod';

// Base discount interface for customer response
export interface CustomerDiscountItem {
  id: number;
  code: string | null;
  name: string;
  description: string | null;
  category: 'amount_off_products' | 'amount_off_order' | 'buy_x_get_y' | 'free_shipping';
  type: 'fixed_amount' | 'percentage' | 'free_shipping';
  value: number;
  minimumOrderAmount: number | null;
  maximumDiscountAmount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  appliesTo: 'all_products' | 'specific_products' | 'specific_collections';
  eligibleProductIds: number[] | null;
  eligibleCollectionIds: number[] | null;
  isBirthdayCoupon: boolean;
  validDaysBeforeBirthday: number | null;
  validDaysAfterBirthday: number | null;
  combinable: boolean;
  // Mobile-friendly additional fields
  isExpired: boolean;
  daysUntilExpiry: number | null;
  canUse: boolean;
  eligibilityReason: string;
  isBirthdaySpecial: boolean;
}

// Request parameters schema
export const getCustomerDiscountsParamsSchema = z.object({
  customerId: z.string().uuid('Customer ID must be a valid UUID')
});

export type GetCustomerDiscountsParams = z.infer<typeof getCustomerDiscountsParamsSchema>;

// Success response schema
export const customerDiscountsResponseSchema = z.object({
  customerId: z.string().uuid(),
  discounts: z.array(z.object({
    id: z.number(),
    code: z.string().nullable(),
    name: z.string(),
    description: z.string().nullable(),
    category: z.enum(['amount_off_products', 'amount_off_order', 'buy_x_get_y', 'free_shipping']),
    type: z.enum(['fixed_amount', 'percentage', 'free_shipping']),
    value: z.number(),
    minimumOrderAmount: z.number().nullable(),
    maximumDiscountAmount: z.number().nullable(),
    usageLimit: z.number().nullable(),
    usedCount: z.number(),
    isActive: z.boolean(),
    startsAt: z.string().nullable(),
    expiresAt: z.string().nullable(),
    appliesTo: z.enum(['all_products', 'specific_products', 'specific_collections']),
    eligibleProductIds: z.array(z.number()).nullable(),
    eligibleCollectionIds: z.array(z.number()).nullable(),
    isBirthdayCoupon: z.boolean(),
    validDaysBeforeBirthday: z.number().nullable(),
    validDaysAfterBirthday: z.number().nullable(),
    combinable: z.boolean(),
    isExpired: z.boolean(),
    daysUntilExpiry: z.number().nullable(),
    canUse: z.boolean(),
    eligibilityReason: z.string(),
    isBirthdaySpecial: z.boolean()
  })),
  totalCount: z.number(),
  message: z.string()
});

export type GetCustomerDiscountsResponse = z.infer<typeof customerDiscountsResponseSchema>;

// Error response schemas
export const customerNotFoundErrorSchema = z.object({
  message: z.literal('Customer not found')
});

export const invalidCustomerIdErrorSchema = z.object({
  message: z.literal('Customer ID is required')
});

export const internalServerErrorSchema = z.object({
  message: z.literal('Failed to fetch customer discounts')
});

export type CustomerNotFoundError = z.infer<typeof customerNotFoundErrorSchema>;
export type InvalidCustomerIdError = z.infer<typeof invalidCustomerIdErrorSchema>;
export type InternalServerError = z.infer<typeof internalServerErrorSchema>;

// Union type for all possible responses
export type CustomerDiscountsApiResponse = 
  | GetCustomerDiscountsResponse
  | CustomerNotFoundError
  | InvalidCustomerIdError
  | InternalServerError;

// Type for API route handler
export interface CustomerDiscountsRequest extends Request {
  params: GetCustomerDiscountsParams;
}

// Eligibility reasons enum for better type safety
export enum EligibilityReason {
  ALL_CUSTOMERS = 'Available to all customers',
  SPECIFIC_CUSTOMERS = 'Available to selected customers',
  FIRST_TIME_REGISTRATION = 'First-time customer discount',
  AVAILABLE_DISCOUNT = 'Available discount'
}

// Customer eligibility types
export type CustomerEligibilityType = 'all' | 'specific_customers' | 'first_time_registration';

// Discount category types for better type safety
export type DiscountCategory = 'amount_off_products' | 'amount_off_order' | 'buy_x_get_y' | 'free_shipping';
export type DiscountType = 'fixed_amount' | 'percentage' | 'free_shipping';
export type DiscountAppliesTo = 'all_products' | 'specific_products' | 'specific_collections';