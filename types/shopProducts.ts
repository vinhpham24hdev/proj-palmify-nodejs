/**
 * Comprehensive TypeScript types for shop products API endpoints
 * Shared between client and server for maximum type safety and mobile app compatibility
 */

import { ParamsDictionary } from 'express-serve-static-core';

// Core Product Data Models
export interface ShopProduct {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  comparePrice?: number | null;
  images?: string[];
  category?: string | null;
  brand?: string | null;
  collection?: string | null;
  isActive?: boolean;
  stock?: number;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
}

export interface ShopCategory {
  id: number;
  name: string;
  slug?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: number | null;
  isActive?: boolean;
  sortOrder?: number;
  createdAt?: Date | string | null;
}

export interface ShopPaymentMethod {
  id: number;
  name: string;
  type: string;
  description?: string | null;
  isActive: boolean;
  configuration?: Record<string, any>;
  createdAt?: Date | string | null;
}

export interface ShopDiscount {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  value: number;
  category?: string | null;
  minimumAmount?: number | null;
  isActive: boolean;
  isAutomatic?: boolean;
  productIds?: string[];
  createdAt?: Date | string | null;
}

// Product Query and Pagination Types
export type ShopProductsSortBy = 'name' | 'price' | 'createdAt' | 'new' | 'price_low_to_high' | 'price_high_to_low';

export interface ProductsQueryOptions {
  page: number;
  limit: number;
  search?: string;
  category?: string;
  categoryId?: string;
  brand?: string;
  collection?: string;
  sort?: string;
  sortBy?: ShopProductsSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface ProductsPaginatedResponse {
  products: ShopProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Cart Items for Calculations
export interface ShopCartItem {
  productId: number;
  quantity: number;
  price: number;
  comparePrice?: number | null;
  name?: string;
  product?: {
    id: number;
    name: string;
    price: number;
    comparePrice?: number | null;
  };
}

// Price Calculation Types
export interface PriceCalculationResult {
  subtotal: number;
  productDiscount: number;
  promoDiscount: number;
  shippingCost: number;
  finalTotal: number;
  validatedDiscounts: DiscountValidationResult;
}

// Type alias for calculate order total response compatibility
export interface CalculateOrderTotalSuccessResponse extends PriceCalculationResult {}

export interface ValidatedDiscount {
  id: number;
  name: string;
  type: string;
  value: number;
  discountAmount: number;
  productIds?: string[];
}

// Discount validation result types (matching price calculation service)
export interface AppliedDiscount {
  id: number;
  name: string;
  discountAmount: number;
  productIds?: string[];
}

export interface DiscountValidationResult {
  appliedDiscounts: AppliedDiscount[];
  ignoredDiscounts: AppliedDiscount[];
}

export interface ApplyDiscountsResult {
  originalTotal: number;
  discountAmount: number;
  finalTotal: number;
  validatedDiscounts: ValidatedDiscount[];
}

// Express Parameter Types (extending ParamsDictionary for full compatibility)

// Categories endpoint parameters
export interface CategoriesParams extends ParamsDictionary {}
export interface CategoriesQuery {
  [key: string]: string | string[] | undefined;
}
export interface CategoriesRequestBody {}

// Products list endpoint parameters
export interface ProductsParams extends ParamsDictionary {}
export interface ProductsQuery {
  page?: string;
  limit?: string;
  search?: string;
  category?: string;
  categoryId?: string;
  brand?: string;
  collection?: string;
  sort?: string;
  sortBy?: string;
  sortOrder?: string;
  [key: string]: string | string[] | undefined;
}
export interface ProductsRequestBody {}

// Single product endpoint parameters
export interface ProductParams extends ParamsDictionary {
  id: string;
}
export interface ProductQuery {
  [key: string]: string | string[] | undefined;
}
export interface ProductRequestBody {}

// Payment methods endpoint parameters
export interface PaymentMethodsParams extends ParamsDictionary {}
export interface PaymentMethodsQuery {
  [key: string]: string | string[] | undefined;
}
export interface PaymentMethodsRequestBody {}

// Automatic discounts endpoint parameters
export interface AutomaticDiscountsParams extends ParamsDictionary {}
export interface AutomaticDiscountsQuery {
  [key: string]: string | string[] | undefined;
}
export interface AutomaticDiscountsRequestBody {}

// Test validation endpoint parameters
export interface TestValidationParams extends ParamsDictionary {}
export interface TestValidationQuery {
  [key: string]: string | string[] | undefined;
}
export interface TestValidationRequestBody {}

// Available discounts endpoint parameters (authenticated)
export interface AvailableDiscountsParams extends ParamsDictionary {}
export interface AvailableDiscountsQuery {
  [key: string]: string | string[] | undefined;
}
export interface AvailableDiscountsRequestBody {
  cartItems: ShopCartItem[];
  cartTotal: number;
}

// Apply discounts endpoint parameters (authenticated)
export interface ApplyDiscountsParams extends ParamsDictionary {}
export interface ApplyDiscountsQuery {
  [key: string]: string | string[] | undefined;
}
export interface ApplyDiscountsRequestBody {
  cartItems: ShopCartItem[];
  discountIds?: number[];
  promoCodes?: string[];
}

// Calculate order total endpoint parameters
export interface CalculateOrderTotalParams extends ParamsDictionary {}
export interface CalculateOrderTotalQuery {
  [key: string]: string | string[] | undefined;
}
export interface CalculateOrderTotalRequestBody {
  cartItems: ShopCartItem[];
  promoCodes?: string[];
  shippingMethod?: any;
}

// API Response Types (Success/Error unions for mobile app compatibility)

// Categories API Response
export type CategoriesResponse = ShopCategory[] | CategoriesErrorResponse;

export interface CategoriesErrorResponse {
  message: string;
}

// Products API Response
export type ProductsResponse = ProductsSuccessResponse | ProductsErrorResponse;

export interface ProductsSuccessResponse extends ProductsPaginatedResponse {}

export interface ProductsErrorResponse {
  message: string;
}

// Single Product API Response
export type ProductResponse = ProductSuccessResponse | ProductErrorResponse;

export interface ProductSuccessResponse extends ShopProduct {}

export interface ProductErrorResponse {
  message: string;
}

// Payment Methods API Response
export type PaymentMethodsResponse = ShopPaymentMethod[] | PaymentMethodsErrorResponse;

export interface PaymentMethodsErrorResponse {
  message?: string;
  error?: string;
}

// Automatic Discounts API Response
export type AutomaticDiscountsResponse = ShopDiscount[] | AutomaticDiscountsErrorResponse;

export interface AutomaticDiscountsErrorResponse {
  message?: string;
  error?: string;
}

// Test Validation API Response
export type TestValidationResponse = TestValidationSuccessResponse | TestValidationErrorResponse;

export interface TestValidationSuccessResponse {
  message: string;
  status: string;
  timestamp: string;
  availableDiscounts: ShopDiscount[];
}

export interface TestValidationErrorResponse {
  message: string;
}

// Available Discounts API Response (authenticated)
export type AvailableDiscountsResponse = AvailableDiscountsSuccessResponse | AvailableDiscountsErrorResponse;

export interface AvailableDiscountsSuccessResponse {
  discounts: ShopDiscount[];
  count: number;
}

export interface AvailableDiscountsErrorResponse {
  message: string;
}

// Apply Discounts API Response (authenticated)
export type ApplyDiscountsResponse = ApplyDiscountsSuccessResponse | ApplyDiscountsErrorResponse;

export interface ApplyDiscountsSuccessResponse extends ApplyDiscountsResult {}

export interface ApplyDiscountsErrorResponse {
  message: string;
}

// Calculate Order Total API Response
export type CalculateOrderTotalResponse = CalculateOrderTotalSuccessResponse | CalculateOrderTotalErrorResponse;

export interface CalculateOrderTotalSuccessResponse extends PriceCalculationResult {}

export interface CalculateOrderTotalErrorResponse {
  message: string;
}