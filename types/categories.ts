import type { ParamsDictionary } from 'express-serve-static-core';
import type { Category, InsertCategory } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface CategoryModel extends Category {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CreateCategoryRequestBody {
  name: string;
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface UpdateCategoryRequestBody extends Partial<CreateCategoryRequestBody> {}

export interface CategoryErrorResponse {
  message: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// ==============================================
// GET /api/categories - Get all categories (public)
// ==============================================

export interface GetCategoriesParams extends ParamsDictionary {}
export interface GetCategoriesRequestBody {}
export interface GetCategoriesQuery {}
export type GetCategoriesResponse = CategoryModel[] | CategoryErrorResponse;

// ==============================================
// GET /api/categories/:id - Get single category (public)
// ==============================================

export interface GetCategoryByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetCategoryByIdRequestBody {}
export interface GetCategoryByIdQuery {}
export type GetCategoryByIdResponse = CategoryModel | CategoryErrorResponse;

// ==============================================
// POST /api/categories - Create new category (authenticated)
// ==============================================

export interface PostCategoriesParams extends ParamsDictionary {}
export interface PostCategoriesRequestBody extends CreateCategoryRequestBody {}
export interface PostCategoriesQuery {}
export type PostCategoriesResponse = CategoryModel | CategoryErrorResponse;

// ==============================================
// PATCH /api/categories/:id - Update category (authenticated)
// ==============================================

export interface PatchCategoryParams extends ParamsDictionary {
  id: string;
}
export interface PatchCategoryRequestBody extends UpdateCategoryRequestBody {}
export interface PatchCategoryQuery {}
export type PatchCategoryResponse = CategoryModel | CategoryErrorResponse;

// ==============================================
// DELETE /api/categories/:id - Delete category (authenticated)
// ==============================================

export interface DeleteCategoryParams extends ParamsDictionary {
  id: string;
}
export interface DeleteCategoryRequestBody {}
export interface DeleteCategoryQuery {}
export type DeleteCategoryResponse = void | CategoryErrorResponse;