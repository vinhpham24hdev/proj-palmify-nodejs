import type { ParamsDictionary } from "express-serve-static-core";

// ==============================================
// Database Models
// ==============================================

export interface MarketModel {
  id: number;
  name: string;
  countries: string[];
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface EnhancedMarketModel extends MarketModel {
  countriesWithNames: Array<{
    code: string;
    name: string;
  }>;
}

export interface CreateMarketRequestBody {
  name: string;
  countries: string[];
}

export interface UpdateMarketRequestBody {
  name?: string;
  countries?: string[];
}

export interface MarketShippingMethodModel {
  id: number;
  marketId: number;
  name: string;
  type: string;
  price: number;
  minAmount: number | null;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMarketShippingMethodRequestBody {
  marketId: number;
  name: string;
  type: "flat_rate" | "free_shipping" | "pickup";
  price: number;
  minAmount?: number;
  description?: string;
  isActive?: boolean;
}

export interface UpdateMarketShippingMethodRequestBody {
  marketId?: number;
  name?: string;
  type?: "flat_rate" | "free_shipping" | "pickup";
  price?: number;
  minAmount?: number;
  description?: string;
  isActive?: boolean;
}

// ==============================================
// GET /api/markets - Get all markets (public)
// ==============================================

export interface GetMarketsParams extends ParamsDictionary {}
export interface GetMarketsRequestBody {}
export interface GetMarketsQuery {}
export type GetMarketsResponse = EnhancedMarketModel[] | MarketErrorResponse;

// ==============================================
// GET /api/markets/:id - Get single market (authenticated)
// ==============================================

export interface GetMarketParams extends ParamsDictionary {
  id: string;
}
export interface GetMarketRequestBody {}
export interface GetMarketQuery {}
export type GetMarketResponse = MarketModel | MarketNotFoundResponse | MarketErrorResponse;

// ==============================================
// POST /api/markets - Create market (authenticated)
// ==============================================

export interface PostMarketParams extends ParamsDictionary {}
export type PostMarketRequestBody = CreateMarketRequestBody;
export interface PostMarketQuery {}
export type PostMarketResponse = MarketModel | MarketErrorResponse;

// ==============================================
// PATCH /api/markets/:id - Update market (authenticated)
// ==============================================

export interface PatchMarketParams extends ParamsDictionary {
  id: string;
}
export type PatchMarketRequestBody = UpdateMarketRequestBody;
export interface PatchMarketQuery {}
export type PatchMarketResponse = MarketModel | MarketNotFoundResponse | MarketErrorResponse;

// ==============================================
// PUT /api/markets/:id - Update market alternative (authenticated)
// ==============================================

export interface PutMarketParams extends ParamsDictionary {
  id: string;
}
export type PutMarketRequestBody = UpdateMarketRequestBody;
export interface PutMarketQuery {}
export type PutMarketResponse = MarketModel | MarketErrorResponse;

// ==============================================
// DELETE /api/markets/:id - Delete market (authenticated)
// ==============================================

export interface DeleteMarketParams extends ParamsDictionary {
  id: string;
}
export interface DeleteMarketRequestBody {}
export interface DeleteMarketQuery {}
export type DeleteMarketResponse = void | MarketErrorResponse;

// ==============================================
// GET /api/market-shipping-methods - Get market shipping methods (public)
// ==============================================

export interface GetMarketShippingMethodsParams extends ParamsDictionary {}
export interface GetMarketShippingMethodsRequestBody {}
export interface GetMarketShippingMethodsQuery {
  marketId?: string;
}
export type GetMarketShippingMethodsResponse = MarketShippingMethodModel[] | MarketErrorResponse;

// ==============================================
// POST /api/market-shipping-methods - Create market shipping method (authenticated)
// ==============================================

export interface PostMarketShippingMethodParams extends ParamsDictionary {}
export type PostMarketShippingMethodRequestBody = CreateMarketShippingMethodRequestBody;
export interface PostMarketShippingMethodQuery {}
export type PostMarketShippingMethodResponse = MarketShippingMethodModel | MarketValidationErrorResponse | MarketErrorResponse;

// ==============================================
// PATCH /api/market-shipping-methods/:id - Update market shipping method (authenticated)
// ==============================================

export interface PatchMarketShippingMethodParams extends ParamsDictionary {
  id: string;
}
export type PatchMarketShippingMethodRequestBody = UpdateMarketShippingMethodRequestBody;
export interface PatchMarketShippingMethodQuery {}
export type PatchMarketShippingMethodResponse = MarketShippingMethodModel | MarketNotFoundResponse | MarketValidationErrorResponse | MarketErrorResponse;

// ==============================================
// DELETE /api/market-shipping-methods/:id - Delete market shipping method (authenticated)
// ==============================================

export interface DeleteMarketShippingMethodParams extends ParamsDictionary {
  id: string;
}
export interface DeleteMarketShippingMethodRequestBody {}
export interface DeleteMarketShippingMethodQuery {}
export type DeleteMarketShippingMethodResponse = void | MarketNotFoundResponse | MarketErrorResponse;

// ==============================================
// Response Types
// ==============================================

export interface MarketErrorResponse {
  error: string;
  message?: string;
}

export interface MarketNotFoundResponse {
  message: string;
}

export interface MarketValidationErrorResponse {
  message: string;
  errors: Array<{
    field: string;
    message: string;
  }>;
}