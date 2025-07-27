/**
 * Price Calculation Service Types
 * Comprehensive TypeScript interfaces for price calculation and discount validation
 */

// Core Product and Cart Item Types
export interface ProductBase {
  id: number;
  name: string;
  price: number;
  comparePrice?: number | null;
  imageUrl?: string | null;
}

export interface CartItemBase {
  id?: number;
  customerId?: string;
  productId: number;
  quantity: number;
}

export interface CartItemWithProduct extends CartItemBase {
  product: ProductBase;
}

// Discount Validation Types
export interface DiscountValidationContext {
  cartItems: Array<{
    productId: number;
    quantity: number;
    price: number;
  }>;
  cartTotal: number;
  customerEmail?: string | null;
  shippingCost?: number;
  shippingCountry?: string;
}

export interface AppliedDiscount {
  id: number;
  code?: string | null;
  name: string;
  category: 'amount_off_order' | 'amount_off_products' | 'buy_x_get_y' | 'free_shipping';
  discountAmount: number;
  discountType: 'percentage' | 'fixed_amount';
  value: number;
  description?: string;
  productIds?: number[];
  // Combination settings
  combinable: boolean;
  combineWithProductDiscounts: boolean;
  combineWithOrderDiscounts: boolean;
  combineWithShippingDiscounts: boolean;
  // Additional metadata
  isAutomatic?: boolean;
  appliedAt?: string;
  usageCount?: number;
  maxUses?: number | null;
  usageLimitPerCustomer?: number | null;
  minimumAmount?: number | null;
  validFrom?: string | null;
  validUntil?: string | null;
}

export interface IgnoredDiscount {
  id: number;
  code?: string | null;
  name: string;
  category: 'amount_off_order' | 'amount_off_products' | 'buy_x_get_y' | 'free_shipping';
  reason: string;
  details?: string;
  // Original discount properties for reference
  discountType: 'percentage' | 'fixed_amount';
  value: number;
  minimumAmount?: number | null;
  maxUses?: number | null;
  usageLimitPerCustomer?: number | null;
}

export interface DiscountValidationResult {
  appliedDiscounts: AppliedDiscount[];
  ignoredDiscounts: IgnoredDiscount[];
}

// Price Calculation Result Types
export interface SalesDiscountDetails {
  itemsOnSale: number;
  totalSavings: number;
  averageDiscountPercentage: number;
}

export interface ShippingInfo {
  selectedMethod: {
    id: number;
    name: string;
    price: number;
  } | null;
  availableMethods: Array<{
    id: number;
    name: string;
    price: number;
  }>;
  freeShippingThreshold: number;
  freeShippingProgress: number;
  amountForFreeShipping: number | null;
  qualifiesForFreeShipping: boolean;
  freeShippingSupported: boolean;
}

export interface PriceCalculationResult {
  totalItemsValue: number;
  productDiscount: number;
  salesDiscount: number;
  promoDiscount: number;
  totalDiscount: number;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  finalTotal: number;
  // Additional details
  salesDiscountDetails: SalesDiscountDetails;
  validatedDiscounts: DiscountValidationResult;
  // Optional shipping information
  shipping?: ShippingInfo;
}

// Shipping and Market Types
export interface ShippingMethod {
  id: number;
  name: string;
  price: string | number;
  description?: string;
}

export interface ShippingZone {
  id: number;
  name: string;
  regions?: Array<{
    id: number;
    name: string;
    countryCode?: string;
  }>;
  methods?: ShippingMethod[];
}

export interface Market {
  id: number;
  name: string;
  currency: string;
  currencySymbol: string;
  freeShippingThreshold?: number;
  taxRate?: number;
}

// Function Parameter Types
export interface CalculateOrderTotalParams {
  cartItems: CartItemWithProduct[];
  promoCodes?: string[];
  shippingMethodId?: string | number;
  marketId?: string | number;
  customerEmail?: string;
}

export interface ProcessDiscountValidationParams {
  cartItems: CartItemWithProduct[];
  promoCodes?: string[];
  validationContext: DiscountValidationContext;
}

// Discount Entity Types (from database)
export interface DiscountEntity {
  id: number;
  code: string | null;
  name: string;
  description: string | null;
  category: 'amount_off_order' | 'amount_off_products' | 'buy_x_get_y' | 'free_shipping';
  discountType: 'percentage' | 'fixed_amount';
  value: number;
  minimumAmount: number | null;
  maxUses: number | null;
  usageCount: number;
  usageLimitPerCustomer: number | null;
  validFrom: string | null;
  validUntil: string | null;
  isActive: boolean;
  combinable: boolean;
  combineWithProductDiscounts: boolean;
  combineWithOrderDiscounts: boolean;
  combineWithShippingDiscounts: boolean;
  appliesTo: 'all_products' | 'specific_products' | 'specific_collections' | 'specific_brands';
  productIds: number[] | null;
  collectionIds: number[] | null;
  brandIds: number[] | null;
  createdAt: string;
  updatedAt: string;
}

// Service Method Types
export interface DiscountValidationService {
  validateDiscountEntities(
    discounts: DiscountEntity[],
    validationContext: DiscountValidationContext
  ): Promise<DiscountValidationResult>;
}

// Error Types
export interface PriceCalculationError extends Error {
  code: 'PRODUCT_NOT_FOUND' | 'SHIPPING_METHOD_NOT_FOUND' | 'MARKET_NOT_FOUND' | 'VALIDATION_ERROR';
  details?: Record<string, unknown>;
}

export interface DiscountValidationError extends Error {
  code: 'DISCOUNT_NOT_FOUND' | 'USAGE_LIMIT_EXCEEDED' | 'MINIMUM_NOT_MET' | 'VALIDATION_ERROR';
  discountId?: number;
  details?: Record<string, unknown>;
}