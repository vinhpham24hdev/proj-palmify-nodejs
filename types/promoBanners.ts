// Shared Types for Promo Banners API
// Types for Promo Banners API
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema)
export interface PromoBannerModel {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetUrl: string | null;
  promoCode: string | null;
  isActive: boolean;
  sortOrder: number | null;
  createdAt: Date;
  updatedAt: Date | null;
}

// Request/Response Body Types
export interface CreatePromoBannerRequestBody {
  title: string;
  description?: string;
  imageUrl?: string;
  targetUrl?: string;
  promoCode?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface UpdatePromoBannerRequestBody {
  title?: string;
  description?: string;
  imageUrl?: string;
  targetUrl?: string;
  promoCode?: string;
  isActive?: boolean;
  sortOrder?: number;
}

// Success Response Types
export interface PromoBannerSuccessResponse {
  success: true;
  data: PromoBannerModel;
}

export interface PromoBannersListSuccessResponse {
  success: true;
  data: PromoBannerModel[];
}

export interface DeletePromoBannerSuccessResponse {
  success: true;
  message: string;
}

// Error Response Types
export interface PromoBannerErrorResponse {
  success: false;
  error: string;
  message?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// Union Response Types
export type GetPromoBannersResponse = PromoBannerModel[] | PromoBannerErrorResponse;
export type GetPromoBannerResponse = PromoBannerModel | PromoBannerErrorResponse;
export type CreatePromoBannerResponse = PromoBannerModel | PromoBannerErrorResponse;
export type UpdatePromoBannerResponse = PromoBannerModel | PromoBannerErrorResponse;
export type DeletePromoBannerResponse = { message: string } | PromoBannerErrorResponse;

// Express Parameter Types
export interface PromoBannerIdParams extends ParamsDictionary {
  id: string;
}

// GET /api/promo-banners/active
export interface GetActivePromoBannersParams extends ParamsDictionary {}
export interface GetActivePromoBannersRequestBody {}
export interface GetActivePromoBannersQuery {}

// GET /api/promo-banners
export interface GetPromoBannersParams extends ParamsDictionary {}
export interface GetPromoBannersRequestBody {}
export interface GetPromoBannersQuery {}

// GET /api/promo-banners/:id
export interface GetPromoBannerParams extends PromoBannerIdParams {}
export interface GetPromoBannerRequestBody {}
export interface GetPromoBannerQuery {}

// POST /api/promo-banners
export interface CreatePromoBannerParams extends ParamsDictionary {}
export interface CreatePromoBannerQuery {}

// PUT /api/promo-banners/:id
export interface UpdatePromoBannerParams extends PromoBannerIdParams {}
export interface UpdatePromoBannerQuery {}

// DELETE /api/promo-banners/:id
export interface DeletePromoBannerParams extends PromoBannerIdParams {}
export interface DeletePromoBannerRequestBody {}
export interface DeletePromoBannerQuery {}

// Storage Interface
export interface PromoBannersStorageInterface {
  getPromoBanners(): Promise<PromoBannerModel[]>;
  getPromoBanner(id: number): Promise<PromoBannerModel | undefined>;
  createPromoBanner(bannerData: CreatePromoBannerRequestBody): Promise<PromoBannerModel>;
  updatePromoBanner(id: number, bannerData: UpdatePromoBannerRequestBody): Promise<PromoBannerModel | undefined>;
  deletePromoBanner(id: number): Promise<boolean>;
}