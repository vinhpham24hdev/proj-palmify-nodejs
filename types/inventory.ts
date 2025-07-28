import type { ParamsDictionary } from 'express-serve-static-core';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface InventoryHistoryModel {
  id: number;
  productId: number;
  orderId?: number | null;
  changeType: 'reserve' | 'release' | 'finalize' | 'adjustment';
  reason: string;
  stockAvailableBefore: number;
  stockReservedBefore: number;
  stockSoldBefore: number;
  stockAvailableAfter: number;
  stockReservedAfter: number;
  stockSoldAfter: number;
  quantityChanged: number;
  adminUserId?: string | null;
  notes?: string | null;
  createdAt: Date | string;
}

export interface InventoryChangeModel extends InventoryHistoryModel {
  product: {
    name: string;
    sku: string | null;
  } | null;
}

export interface InventorySummaryItemModel {
  id: number;
  name: string;
  sku: string;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  totalStock: number;
  imageUrl?: string | null;
  category: string;
  price: number;
}

export interface InventoryUpdateModel {
  productId: number;
  quantity: number;
  orderId?: number;
  notes?: string;
}

export interface InventoryAdjustmentModel {
  productId: number;
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
  notes?: string;
}

export interface InventoryAdjustmentSuccessResponse {
  message: string;
  productId: number;
  newInventory: {
    stockAvailable: number;
    stockReserved: number;
    stockSold: number;
  };
}

export interface InventoryOperationSuccessResponse {
  message: string;
}

export interface InventoryErrorResponse {
  error: string;
  message?: string;
  details?: Array<{
    path: string | number;
    message: string;
  }>;
}

// ==============================================
// GET /api/inventory/history/:productId - Get inventory history for product (public)
// ==============================================

export interface GetInventoryHistoryParams extends ParamsDictionary {
  productId: string;
}
export interface GetInventoryHistoryRequestBody {}
export interface GetInventoryHistoryQuery {
  limit?: string;
}
export type GetInventoryHistoryResponse = InventoryHistoryModel[] | InventoryErrorResponse;

// ==============================================
// GET /api/inventory-changes - Get all inventory changes (authenticated admin)
// ==============================================

export interface GetAllInventoryChangesParams extends ParamsDictionary {}
export interface GetAllInventoryChangesRequestBody {}
export interface GetAllInventoryChangesQuery {
  limit?: string;
  offset?: string;
  sort?: 'asc' | 'desc';
}
export type GetAllInventoryChangesResponse = InventoryChangeModel[] | InventoryErrorResponse;

// ==============================================
// GET /api/inventory/summary - Get inventory summary (public)
// ==============================================

export interface GetInventorySummaryParams extends ParamsDictionary {}
export interface GetInventorySummaryRequestBody {}
export interface GetInventorySummaryQuery {}
export type GetInventorySummaryResponse = InventorySummaryItemModel[] | InventoryErrorResponse;

// ==============================================
// POST /api/inventory/adjust - Manual inventory adjustment (authenticated admin)
// ==============================================

export interface PostInventoryAdjustParams extends ParamsDictionary {}
export interface PostInventoryAdjustRequestBody extends InventoryAdjustmentModel {}
export interface PostInventoryAdjustQuery {}
export type PostInventoryAdjustResponse = InventoryAdjustmentSuccessResponse | InventoryErrorResponse;

// ==============================================
// POST /api/inventory/reserve - Reserve inventory (authenticated)
// ==============================================

export interface PostInventoryReserveParams extends ParamsDictionary {}
export type PostInventoryReserveRequestBody = InventoryUpdateModel[];
export interface PostInventoryReserveQuery {}
export type PostInventoryReserveResponse = InventoryOperationSuccessResponse | InventoryErrorResponse;

// ==============================================
// POST /api/inventory/release - Release inventory (authenticated)
// ==============================================

export interface PostInventoryReleaseParams extends ParamsDictionary {}
export type PostInventoryReleaseRequestBody = InventoryUpdateModel[];
export interface PostInventoryReleaseQuery {}
export type PostInventoryReleaseResponse = InventoryOperationSuccessResponse | InventoryErrorResponse;

// ==============================================
// POST /api/inventory/finalize - Finalize inventory (authenticated)
// ==============================================

export interface PostInventoryFinalizeParams extends ParamsDictionary {}
export type PostInventoryFinalizeRequestBody = InventoryUpdateModel[];
export interface PostInventoryFinalizeQuery {}
export type PostInventoryFinalizeResponse = InventoryOperationSuccessResponse | InventoryErrorResponse;