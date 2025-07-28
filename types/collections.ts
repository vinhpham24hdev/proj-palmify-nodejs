import type { ParamsDictionary } from 'express-serve-static-core';
import type { Collection, InsertCollection } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface CollectionModel extends Collection {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  collectionType: string | null;
  onlineStore: boolean | null;
  pointOfSale: boolean | null;
  themeTemplate: string | null;
  searchEngineTitle: string | null;
  searchEngineDescription: string | null;
  brandId: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CollectionWithCountsModel extends CollectionModel {
  brandName: string | null;
  productCount: number;
}

export interface CollectionProductModel {
  id: number;
  name: string;
  price: number;
  description: string | null;
  imageUrl: string | null;
}

export interface CreateCollectionRequestBody {
  name: string;
  description?: string;
  imageUrl?: string;
  collectionType?: string;
  onlineStore?: boolean;
  pointOfSale?: boolean;
  themeTemplate?: string;
  searchEngineTitle?: string;
  searchEngineDescription?: string;
  brandId?: number;
}

export interface UpdateCollectionRequestBody extends Partial<CreateCollectionRequestBody> {}

export interface DeleteCollectionSuccessResponse {
  message: string;
}

export interface CollectionErrorResponse {
  message: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// ==============================================
// GET /api/collections - Get all collections (public)
// ==============================================

export interface GetCollectionsParams extends ParamsDictionary {}
export interface GetCollectionsRequestBody {}
export interface GetCollectionsQuery {}
export type GetCollectionsResponse = CollectionWithCountsModel[] | CollectionErrorResponse;

// ==============================================
// GET /api/collections/:id - Get single collection (public)
// ==============================================

export interface GetCollectionByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetCollectionByIdRequestBody {}
export interface GetCollectionByIdQuery {}
export type GetCollectionByIdResponse = CollectionModel | CollectionErrorResponse;

// ==============================================
// POST /api/collections - Create new collection (authenticated)
// ==============================================

export interface PostCollectionsParams extends ParamsDictionary {}
export interface PostCollectionsRequestBody extends CreateCollectionRequestBody {}
export interface PostCollectionsQuery {}
export type PostCollectionsResponse = CollectionModel | CollectionErrorResponse;

// ==============================================
// PATCH /api/collections/:id - Update collection (authenticated)
// ==============================================

export interface PatchCollectionParams extends ParamsDictionary {
  id: string;
}
export interface PatchCollectionRequestBody extends UpdateCollectionRequestBody {}
export interface PatchCollectionQuery {}
export type PatchCollectionResponse = CollectionModel | CollectionErrorResponse;

// ==============================================
// PUT /api/collections/:id - Update collection (authenticated)
// ==============================================

export interface PutCollectionParams extends ParamsDictionary {
  id: string;
}
export interface PutCollectionRequestBody extends UpdateCollectionRequestBody {}
export interface PutCollectionQuery {}
export type PutCollectionResponse = CollectionModel | CollectionErrorResponse;

// ==============================================
// GET /api/collections/:id/products - Get products in collection (public)
// ==============================================

export interface GetCollectionProductsParams extends ParamsDictionary {
  id: string;
}
export interface GetCollectionProductsRequestBody {}
export interface GetCollectionProductsQuery {}
export type GetCollectionProductsResponse = CollectionProductModel[] | CollectionErrorResponse;

// ==============================================
// DELETE /api/collections/:id - Delete collection (authenticated)
// ==============================================

export interface DeleteCollectionParams extends ParamsDictionary {
  id: string;
}
export interface DeleteCollectionRequestBody {}
export interface DeleteCollectionQuery {}
export type DeleteCollectionResponse = DeleteCollectionSuccessResponse | CollectionErrorResponse;