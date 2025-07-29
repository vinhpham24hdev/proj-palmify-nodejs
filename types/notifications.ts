import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema)
export interface FcmTokenModel {
  id: number;
  userId: string;
  token: string;
  deviceId: string | null;
  deviceType: string | null;
  appVersion: string | null;
  isActive: boolean;
  lastUsed: Date | null;
  createdAt: Date | null;
}

// Request/Response Body Types
export interface RegisterFcmTokenRequestBody {
  fcmToken: string;
  deviceId: string;
  deviceType?: "android" | "ios" | "web";
  appVersion?: string;
}

export interface DeleteFcmTokenByTokenRequestBody {
  token: string;
}

export interface UpdateFcmTokenLastUsedRequestBody {
  token: string;
}

// Success Response Types
export interface GetFcmTokensSuccessResponse {
  success: true;
  data: FcmTokenModel[];
}

export interface GetFcmTokenSuccessResponse {
  success: true;
  data: FcmTokenModel;
}

export interface RegisterFcmTokenSuccessResponse {
  success: true;
  message: string;
  token: FcmTokenModel;
}

export interface UpdateFcmTokenLastUsedSuccessResponse {
  success: true;
  message: string;
}

export interface DeleteFcmTokenSuccessResponse {
  success: true;
  message: string;
}

// Error Response Types
export interface NotificationsErrorResponse {
  success: false;
  error: string;
  details?: unknown;
}

// Response Union Types
export type GetFcmTokensResponse = GetFcmTokensSuccessResponse | NotificationsErrorResponse | FcmTokenModel[];
export type GetFcmTokenResponse = GetFcmTokenSuccessResponse | NotificationsErrorResponse | FcmTokenModel;
export type RegisterFcmTokenResponse = RegisterFcmTokenSuccessResponse | NotificationsErrorResponse;
export type UpdateFcmTokenLastUsedResponse = UpdateFcmTokenLastUsedSuccessResponse | NotificationsErrorResponse;
export type DeleteFcmTokenResponse = DeleteFcmTokenSuccessResponse | NotificationsErrorResponse | void;
export type DeleteFcmTokenByTokenResponse = DeleteFcmTokenSuccessResponse | NotificationsErrorResponse | void;
export type PatchFcmTokenLastUsedResponse = UpdateFcmTokenLastUsedSuccessResponse | NotificationsErrorResponse;

// Express Parameter Types
export interface FcmTokenIdParams extends ParamsDictionary {
  id: string;
}

// Express Generic Type Parameters for each endpoint

// GET /api/fcm-tokens
export interface GetFcmTokensParams extends ParamsDictionary {}
export interface GetFcmTokensRequestBody {}
export interface GetFcmTokensQuery {}

// POST /api/fcm-token/register & /api/api/fcm-token/register
export interface PostFcmTokenRegisterParams extends ParamsDictionary {}
export interface PostFcmTokenRegisterRequestBody extends RegisterFcmTokenRequestBody {}
export interface PostFcmTokenRegisterQuery {}

// GET /api/fcm-tokens/:id
export interface GetFcmTokenParams extends FcmTokenIdParams {}
export interface GetFcmTokenRequestBody {}
export interface GetFcmTokenQuery {}

// DELETE /api/fcm-tokens/:id
export interface DeleteFcmTokenParams extends FcmTokenIdParams {}
export interface DeleteFcmTokenRequestBody {}
export interface DeleteFcmTokenQuery {}

// DELETE /api/fcm-token/by-token
export interface DeleteFcmTokenByTokenParams extends ParamsDictionary {}
export interface DeleteFcmTokenByTokenRequestBody {
  token: string;
}
export interface DeleteFcmTokenByTokenQuery {}

// PATCH /api/fcm-token/:id/last-used
export interface PatchFcmTokenLastUsedParams extends FcmTokenIdParams {}
export interface PatchFcmTokenLastUsedRequestBody extends UpdateFcmTokenLastUsedRequestBody {}
export interface PatchFcmTokenLastUsedQuery {}