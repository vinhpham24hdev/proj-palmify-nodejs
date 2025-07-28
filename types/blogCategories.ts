import type { ParamsDictionary } from 'express-serve-static-core';
import type { BlogCategory, InsertBlogCategory } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface BlogCategoryModel extends BlogCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CreateBlogCategoryRequestBody {
  name: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateBlogCategoryRequestBody extends Partial<CreateBlogCategoryRequestBody> {
  slug?: string;
}

export interface DeleteBlogCategorySuccessResponse {
  message: string;
}

export interface BlogCategoryErrorResponse {
  message: string;
  errors?: Array<{
    code: string;
    message: string;
    path: (string | number)[];
  }>;
}

// ==============================================
// GET /api/blog/categories - Get all blog categories
// ==============================================

export interface GetBlogCategoriesParams extends ParamsDictionary {}
export interface GetBlogCategoriesRequestBody {}
export interface GetBlogCategoriesQuery {}
export type GetBlogCategoriesResponse = BlogCategoryModel[] | BlogCategoryErrorResponse;

// ==============================================
// GET /api/blog/categories/active - Get active blog categories (public)
// ==============================================

export interface GetActiveBlogCategoriesParams extends ParamsDictionary {}
export interface GetActiveBlogCategoriesRequestBody {}
export interface GetActiveBlogCategoriesQuery {}
export type GetActiveBlogCategoriesResponse = BlogCategoryModel[] | BlogCategoryErrorResponse;

// ==============================================
// GET /api/blog/categories/:id - Get specific blog category
// ==============================================

export interface GetBlogCategoryByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetBlogCategoryByIdRequestBody {}
export interface GetBlogCategoryByIdQuery {}
export type GetBlogCategoryByIdResponse = BlogCategoryModel | BlogCategoryErrorResponse;

// ==============================================
// POST /api/blog/categories - Create new blog category
// ==============================================

export interface PostBlogCategoriesParams extends ParamsDictionary {}
export interface PostBlogCategoriesRequestBody extends CreateBlogCategoryRequestBody {}
export interface PostBlogCategoriesQuery {}
export type PostBlogCategoriesResponse = BlogCategoryModel | BlogCategoryErrorResponse;

// ==============================================
// PUT /api/blog/categories/:id - Update blog category
// ==============================================

export interface PutBlogCategoryParams extends ParamsDictionary {
  id: string;
}
export interface PutBlogCategoryRequestBody extends UpdateBlogCategoryRequestBody {}
export interface PutBlogCategoryQuery {}
export type PutBlogCategoryResponse = BlogCategoryModel | BlogCategoryErrorResponse;

// ==============================================
// DELETE /api/blog/categories/:id - Delete blog category
// ==============================================

export interface DeleteBlogCategoryParams extends ParamsDictionary {
  id: string;
}
export interface DeleteBlogCategoryRequestBody {}
export interface DeleteBlogCategoryQuery {}
export type DeleteBlogCategoryResponse = DeleteBlogCategorySuccessResponse | BlogCategoryErrorResponse;