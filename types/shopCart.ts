// Shared TypeScript types for Shop Cart API
// Used by both client and server for type safety and API contract enforcement

import { ParamsDictionary } from 'express-serve-static-core';

// Common interfaces
export interface ShopCartItem {
  id?: number;
  productId: number;
  quantity: number;
  customerId?: string;
  product?: ShopCartProduct;
  unitPrice?: number;
  totalPrice?: number;
  totalComparePrice?: number;
  savings?: number;
  cartId?: number;
  createdAt?: string | Date;
}

export interface ShopCartProduct {
  id: number;
  name: string;
  price: number;
  comparePrice?: number | null;
  imageUrl?: string | null;
  description?: string | null;
  imageGallery?: string[] | null;
  sku?: string;
  brand?: string;
  category?: string;
}

export interface ShopCartSummary {
  itemCount: number;
  totalItemsValue: number;
  totalCompareValue: number;
  totalSavings: number;
  currency: string;
  isEmpty: boolean;
}

// API Request Bodies
export interface AddToCartRequestBody {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemRequestBody {
  quantity: number;
}

export interface GetCartRequestBody {}

export interface ClearCartRequestBody {}

export interface RemoveFromCartRequestBody {}

// API Response Types
export interface GetCartSuccessResponse {
  success: true;
  items: ShopCartItem[];
  summary: ShopCartSummary;
  currency: string;
  itemCount: number;
  isEmpty: boolean;
}

export interface GetCartErrorResponse {
  success: false;
  message: string;
  error?: string;
  items?: ShopCartItem[];
  summary?: ShopCartSummary;
  currency?: string;
  itemCount?: number;
  isEmpty?: boolean;
}

export interface AddToCartSuccessResponse {
  success: true;
  message: string;
  cartItem: ShopCartItem;
  summary: ShopCartSummary;
  itemCount: number;
}

export interface AddToCartErrorResponse {
  success: false;
  message: string;
  error?: string;
}

export interface UpdateCartItemSuccessResponse {
  success: true;
  message: string;
  cartItem: ShopCartItem;
  summary: ShopCartSummary;
  itemCount: number;
}

export interface UpdateCartItemErrorResponse {
  success: false;
  message: string;
  error?: string;
}

export interface RemoveFromCartSuccessResponse {
  success: true;
  message: string;
  summary: ShopCartSummary;
  itemCount: number;
}

export interface RemoveFromCartErrorResponse {
  success: false;
  message: string;
  error?: string;
}

export interface ClearCartSuccessResponse {
  success: true;
  message: string;
  itemCount: number;
}

export interface ClearCartErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Express Request Parameter Types (extending ParamsDictionary for full compatibility)
export interface GetCartParams extends ParamsDictionary {}

export interface AddToCartParams extends ParamsDictionary {}

export interface UpdateCartItemParams extends ParamsDictionary {
  productId: string;
}

export interface RemoveFromCartParams extends ParamsDictionary {
  productId: string;
}

export interface ClearCartParams extends ParamsDictionary {}

// Express Query Parameter Types (with index signature for Express compatibility)
export interface GetCartQuery {
  [key: string]: string | string[] | undefined;
}

export interface AddToCartQuery {
  [key: string]: string | string[] | undefined;
}

export interface UpdateCartItemQuery {
  [key: string]: string | string[] | undefined;
}

export interface RemoveFromCartQuery {
  [key: string]: string | string[] | undefined;
}

export interface ClearCartQuery {
  [key: string]: string | string[] | undefined;
}

// Express Response Types (Union of Success/Error)
export type GetCartResponse = GetCartSuccessResponse | GetCartErrorResponse;
export type AddToCartResponse = AddToCartSuccessResponse | AddToCartErrorResponse;
export type UpdateCartItemResponse = UpdateCartItemSuccessResponse | UpdateCartItemErrorResponse;
export type RemoveFromCartResponse = RemoveFromCartSuccessResponse | RemoveFromCartErrorResponse;
export type ClearCartResponse = ClearCartSuccessResponse | ClearCartErrorResponse;

// Storage Interface Types
export interface IShopCartStorage {
  getCartItems(customerId: string): Promise<ShopCartItem[]>;
  addToCart(customerId: string, productId: number, quantity: number): Promise<ShopCartItem>;
  updateCartItem(customerId: string, productId: number, quantity: number): Promise<ShopCartItem>;
  removeFromCart(customerId: string, productId: number): Promise<boolean>;
  clearCart(customerId: string): Promise<boolean>;
  getCartItemCount(customerId: string): Promise<number>;
  getCartSummary(customerId: string): Promise<ShopCartSummary>;
}

// Error Response Types
export interface CartErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Cart Validation Types
export interface CartValidation {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

// Cart Item Validation
export interface CartItemValidation {
  productId: number;
  quantity: number;
  isValid: boolean;
  errors: string[];
  maxQuantity?: number;
  inStock?: boolean;
}