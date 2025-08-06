import type { ParamsDictionary } from 'express-serve-static-core';
import type { Brand, InsertBrand, Product } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface BrandModel extends Brand {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface BrandProductsQueryOptions {
  page?: number;
  limit?: number;
  categoryId?: number;
}

export interface PaginatedBrandProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  brandId: number;
  categoryId?: number;
}

export interface BrandCategory {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date | null;
}

export interface CreateBrandRequestBody {
  name: string;
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface UpdateBrandRequestBody extends Partial<CreateBrandRequestBody> {}

export interface DeleteBrandSuccessResponse {
  message: string;
}

export interface BrandErrorResponse {
  message: string;
  details?: string[];
}

// ==============================================
// GET /api/brands - Get all brands
// ==============================================

export interface GetBrandsParams extends ParamsDictionary {}
export interface GetBrandsRequestBody {}
export interface GetBrandsQuery {}
export type GetBrandsResponse = BrandModel[] | BrandErrorResponse;

// ==============================================
// GET /api/brands/:id - Get single brand
// ==============================================

export interface GetBrandByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetBrandByIdRequestBody {}
export interface GetBrandByIdQuery {}
export type GetBrandByIdResponse = BrandModel | BrandErrorResponse;

// ==============================================
// POST /api/brands - Create new brand
// ==============================================

export interface PostBrandsParams extends ParamsDictionary {}
export interface PostBrandsRequestBody extends CreateBrandRequestBody {}
export interface PostBrandsQuery {}
export type PostBrandsResponse = BrandModel | BrandErrorResponse;

// ==============================================
// PATCH /api/brands/:id - Update brand
// ==============================================

export interface PatchBrandParams extends ParamsDictionary {
  id: string;
}
export interface PatchBrandRequestBody extends UpdateBrandRequestBody {}
export interface PatchBrandQuery {}
export type PatchBrandResponse = BrandModel | BrandErrorResponse;

// ==============================================
// DELETE /api/brands/:id - Delete brand
// ==============================================

export interface DeleteBrandParams extends ParamsDictionary {
  id: string;
}
export interface DeleteBrandRequestBody {}
export interface DeleteBrandQuery {}
export type DeleteBrandResponse = DeleteBrandSuccessResponse | BrandErrorResponse;

// ==============================================
// GET /api/brands/:brandId/products - Get products by brand
// ==============================================

export interface GetBrandProductsParams extends ParamsDictionary {
  brandId: string;
}
export interface GetBrandProductsRequestBody {}
export interface GetBrandProductsQuery {
  page?: string;
  limit?: string;
  categoryId?: string;
  sortBy?: string;
  sortOrder?: string;
}
export type GetBrandProductsResponse = PaginatedBrandProductsResponse | BrandErrorResponse;

// ==============================================
// GET /api/brands/:brandId/categories - Get categories for brand
// ==============================================

export interface GetBrandCategoriesParams extends ParamsDictionary {
  brandId: string;
}
export interface GetBrandCategoriesRequestBody {}
export interface GetBrandCategoriesQuery {}
export type GetBrandCategoriesResponse = BrandCategory[] | BrandErrorResponse;