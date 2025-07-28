/**
 * Comprehensive TypeScript types for shop wishlist API endpoints
 * Shared between client and server for maximum type safety and mobile app compatibility
 */

import { ParamsDictionary } from 'express-serve-static-core';

// Core Wishlist Data Models
export interface ShopWishlistItem {
  id: number;
  customerId: string;
  productId: number;
  createdAt: Date | string | null;
  product?: {
    id: number;
    name: string;
    price: number;
    comparePrice?: number | null;
    images?: string[];
    description?: string | null;
    isActive?: boolean;
    brand?: string | null;
    category?: string | null;
  };
}

export interface ShopWishlistProduct {
  id: number;
  name: string;
  price: number;
  comparePrice?: number | null;
  images?: string[];
  description?: string | null;
  isActive?: boolean;
  brand?: string | null;
  category?: string | null;
}

// Express Parameter Types (extending ParamsDictionary for full compatibility)

// Get wishlist items endpoint parameters (authenticated)
export interface GetWishlistParams extends ParamsDictionary {}
export interface GetWishlistQuery {
  [key: string]: string | string[] | undefined;
}
export interface GetWishlistRequestBody {}

// Add to wishlist endpoint parameters (authenticated)
export interface AddToWishlistParams extends ParamsDictionary {}
export interface AddToWishlistQuery {
  [key: string]: string | string[] | undefined;
}
export interface AddToWishlistRequestBody {
  productId: number;
}

// Remove from wishlist endpoint parameters (authenticated)
export interface RemoveFromWishlistParams extends ParamsDictionary {
  id: string;
}
export interface RemoveFromWishlistQuery {
  [key: string]: string | string[] | undefined;
}
export interface RemoveFromWishlistRequestBody {}

// Clear wishlist endpoint parameters (authenticated)
export interface ClearWishlistParams extends ParamsDictionary {}
export interface ClearWishlistQuery {
  [key: string]: string | string[] | undefined;
}
export interface ClearWishlistRequestBody {}

// Check if product is in wishlist endpoint parameters (authenticated)
export interface CheckWishlistParams extends ParamsDictionary {
  productId: string;
}
export interface CheckWishlistQuery {
  [key: string]: string | string[] | undefined;
}
export interface CheckWishlistRequestBody {}

// Compatibility endpoints parameter types (public endpoints)

// Add to wishlist compatibility endpoint parameters (public)
export interface AddWishlistCompatibilityParams extends ParamsDictionary {}
export interface AddWishlistCompatibilityQuery {
  [key: string]: string | string[] | undefined;
}
export interface AddWishlistCompatibilityRequestBody {
  customerId: string;
  productId: number;
}

// Remove wishlist compatibility endpoint parameters (public)
export interface RemoveWishlistCompatibilityParams extends ParamsDictionary {
  id: string;
}
export interface RemoveWishlistCompatibilityQuery {
  [key: string]: string | string[] | undefined;
}
export interface RemoveWishlistCompatibilityRequestBody {}

// API Response Types (Success/Error unions for mobile app compatibility)

// Get Wishlist Items API Response
export type GetWishlistResponse = GetWishlistSuccessResponse | GetWishlistErrorResponse;

export interface GetWishlistSuccessResponse {
  items: ShopWishlistItem[];
  count: number;
}

export interface GetWishlistErrorResponse {
  message: string;
  error?: string;
}

// Add to Wishlist API Response
export type AddToWishlistResponse = AddToWishlistSuccessResponse | AddToWishlistErrorResponse;

export interface AddToWishlistSuccessResponse {
  success: true;
  item: ShopWishlistItem;
  message: string;
}

export interface AddToWishlistErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Remove from Wishlist API Response
export type RemoveFromWishlistResponse = RemoveFromWishlistSuccessResponse | RemoveFromWishlistErrorResponse;

export interface RemoveFromWishlistSuccessResponse {
  success: true;
  message: string;
}

export interface RemoveFromWishlistErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Clear Wishlist API Response
export type ClearWishlistResponse = ClearWishlistSuccessResponse | ClearWishlistErrorResponse;

export interface ClearWishlistSuccessResponse {
  success: true;
  message: string;
}

export interface ClearWishlistErrorResponse {
  success: false;
  message: string;
  error?: string;
}

// Check Wishlist API Response
export type CheckWishlistResponse = CheckWishlistSuccessResponse | CheckWishlistErrorResponse;

export interface CheckWishlistSuccessResponse {
  isInWishlist: boolean;
}

export interface CheckWishlistErrorResponse {
  message: string;
  error?: string;
}

// Compatibility API Response Types

// Add Wishlist Compatibility API Response (public endpoints)
export type AddWishlistCompatibilityResponse = ShopWishlistItem | AddWishlistCompatibilityErrorResponse;

export interface AddWishlistCompatibilityErrorResponse {
  message: string;
  error?: string;
}

// Remove Wishlist Compatibility API Response (public endpoints)
export type RemoveWishlistCompatibilityResponse = RemoveWishlistCompatibilitySuccessResponse | RemoveWishlistCompatibilityErrorResponse;

export interface RemoveWishlistCompatibilitySuccessResponse {
  message: string;
}

export interface RemoveWishlistCompatibilityErrorResponse {
  message: string;
  error?: string;
}