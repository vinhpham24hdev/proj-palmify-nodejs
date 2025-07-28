import type { ParamsDictionary } from 'express-serve-static-core';
import type { Discount, DiscountUsage, InsertDiscount, InsertDiscountUsage } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface DiscountModel extends Discount {}

export interface DiscountWithUsageModel extends Discount {
  usedCount: number;
}

export interface DiscountUsageModel extends DiscountUsage {}

export interface CreateDiscountRequestBody {
  name: string;
  description?: string;
  code?: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'buy_x_get_y';
  value: number;
  minimumOrderAmount?: number;
  maximumDiscountAmount?: number;
  isActive?: boolean;
  isAutomatic?: boolean;
  usageLimit?: number;
  usageLimitPerCustomer?: number;
  startsAt?: string;
  expiresAt?: string;
  applicableProducts?: string[];
  applicableCategories?: string[];
  applicableCollections?: string[];
  excludedProducts?: string[];
  customerEligibility?: 'all' | 'specific' | 'logged_in';
  eligibleCustomerIds?: string[];
  firstTimeCustomersOnly?: boolean;
  stackable?: boolean;
  priority?: number;
}

export interface UpdateDiscountRequestBody extends Partial<CreateDiscountRequestBody> {}

export interface CreateDiscountUsageRequestBody {
  discountId: number;
  orderId?: string;
  customerEmail?: string;
  customerId?: string;
  usedAt?: string;
}

export interface UpdateDiscountUsageRequestBody extends Partial<CreateDiscountUsageRequestBody> {}

export interface DiscountErrorResponse {
  message: string;
  errors?: Array<{
    path: string;
    message: string;
  }>;
}

export interface DeleteDiscountSuccessResponse {
  message: string;
}

export interface DeleteDiscountUsageSuccessResponse {
  message: string;
}

export interface PaginatedDiscountsResponse {
  discounts: DiscountWithUsageModel[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==============================================
// GET /api/discounts - Get all discounts (authenticated)
// ==============================================

export interface GetDiscountsParams extends ParamsDictionary {}
export interface GetDiscountsRequestBody {}
export interface GetDiscountsQuery {
  page?: string;
  limit?: string;
  search?: string;
  status?: 'all' | 'active' | 'inactive' | 'expired';
  sortBy?: 'createdAt' | 'name' | 'code' | 'category';
  sortOrder?: 'asc' | 'desc';
}
export type GetDiscountsResponse = PaginatedDiscountsResponse | DiscountErrorResponse;

// ==============================================
// GET /api/discounts/automatic - Get active automatic discounts (public)
// ==============================================

export interface GetAutomaticDiscountsParams extends ParamsDictionary {}
export interface GetAutomaticDiscountsRequestBody {}
export interface GetAutomaticDiscountsQuery {}
export type GetAutomaticDiscountsResponse = DiscountModel[] | DiscountErrorResponse;

// ==============================================
// GET /api/discounts/:id - Get single discount (authenticated)
// ==============================================

export interface GetDiscountByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetDiscountByIdRequestBody {}
export interface GetDiscountByIdQuery {}
export type GetDiscountByIdResponse = DiscountWithUsageModel | DiscountErrorResponse;

// ==============================================
// GET /api/discounts/code/:code - Get discount by code (public)
// ==============================================

export interface GetDiscountByCodeParams extends ParamsDictionary {
  code: string;
}
export interface GetDiscountByCodeRequestBody {}
export interface GetDiscountByCodeQuery {}
export type GetDiscountByCodeResponse = DiscountModel | DiscountErrorResponse;

// ==============================================
// POST /api/discounts - Create discount (authenticated)
// ==============================================

export interface PostDiscountsParams extends ParamsDictionary {}
export interface PostDiscountsRequestBody extends CreateDiscountRequestBody {}
export interface PostDiscountsQuery {}
export type PostDiscountsResponse = DiscountModel | DiscountErrorResponse;

// ==============================================
// PUT /api/discounts/:id - Update discount (authenticated)
// ==============================================

export interface PutDiscountParams extends ParamsDictionary {
  id: string;
}
export interface PutDiscountRequestBody extends UpdateDiscountRequestBody {}
export interface PutDiscountQuery {}
export type PutDiscountResponse = DiscountModel | DiscountErrorResponse;

// ==============================================
// PATCH /api/discounts/:id - Partial update discount (authenticated)
// ==============================================

export interface PatchDiscountParams extends ParamsDictionary {
  id: string;
}
export interface PatchDiscountRequestBody extends UpdateDiscountRequestBody {}
export interface PatchDiscountQuery {}
export type PatchDiscountResponse = DiscountModel | DiscountErrorResponse;

// ==============================================
// DELETE /api/discounts/:id - Delete discount (authenticated)
// ==============================================

export interface DeleteDiscountParams extends ParamsDictionary {
  id: string;
}
export interface DeleteDiscountRequestBody {}
export interface DeleteDiscountQuery {}
export type DeleteDiscountResponse = DeleteDiscountSuccessResponse | DiscountErrorResponse;

// ==============================================
// GET /api/discount-usages - Get all discount usages (authenticated)
// ==============================================

export interface GetDiscountUsagesParams extends ParamsDictionary {}
export interface GetDiscountUsagesRequestBody {}
export interface GetDiscountUsagesQuery {}
export type GetDiscountUsagesResponse = DiscountUsageModel[] | DiscountErrorResponse;

// ==============================================
// POST /api/discount-usages - Create discount usage (public)
// ==============================================

export interface PostDiscountUsagesParams extends ParamsDictionary {}
export interface PostDiscountUsagesRequestBody extends CreateDiscountUsageRequestBody {}
export interface PostDiscountUsagesQuery {}
export type PostDiscountUsagesResponse = DiscountUsageModel | DiscountErrorResponse;

// ==============================================
// GET /api/discount-usages/:id - Get single discount usage (authenticated)
// ==============================================

export interface GetDiscountUsageByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetDiscountUsageByIdRequestBody {}
export interface GetDiscountUsageByIdQuery {}
export type GetDiscountUsageByIdResponse = DiscountUsageModel | DiscountErrorResponse;

// ==============================================
// PUT /api/discount-usages/:id - Update discount usage (authenticated)
// ==============================================

export interface PutDiscountUsageParams extends ParamsDictionary {
  id: string;
}
export interface PutDiscountUsageRequestBody extends UpdateDiscountUsageRequestBody {}
export interface PutDiscountUsageQuery {}
export type PutDiscountUsageResponse = DiscountUsageModel | DiscountErrorResponse;

// ==============================================
// DELETE /api/discount-usages/:id - Delete discount usage (authenticated)
// ==============================================

export interface DeleteDiscountUsageParams extends ParamsDictionary {
  id: string;
}
export interface DeleteDiscountUsageRequestBody {}
export interface DeleteDiscountUsageQuery {}
export type DeleteDiscountUsageResponse = DeleteDiscountUsageSuccessResponse | DiscountErrorResponse;