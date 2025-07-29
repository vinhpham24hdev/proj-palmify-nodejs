// Types for Payment Methods API
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema)
export interface PaymentMethodModel {
  id: number;
  name: string;
  description: string | null;
  type: string;
  provider: string | null;
  config: unknown | null;
  instructions: string | null;
  iconType: string | null;
  iconName: string | null;
  isActive: boolean;
  order: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

// Active Payment Method Model (filtered for client apps)
export interface ActivePaymentMethodModel {
  id: number;
  name: string;
  description: string | null;
  type: string;
  provider: string | null;
  iconType: string | null;
  iconName: string | null;
  instructions: string | null;
  order: number;
}

// Request/Response Body Types
export interface CreatePaymentMethodRequestBody {
  name: string;
  description?: string;
  type: "integration" | "manual";
  provider?: "stripe" | "paypal" | "apple_pay" | "google_pay";
  config?: unknown;
  instructions?: string;
  iconType?: "provider" | "custom";
  iconName?: string;
  isActive?: boolean;
  order?: number;
}

export interface UpdatePaymentMethodRequestBody {
  name?: string;
  description?: string;
  type?: "integration" | "manual";
  provider?: "stripe" | "paypal" | "apple_pay" | "google_pay";
  config?: unknown;
  instructions?: string;
  iconType?: "provider" | "custom";
  iconName?: string;
  isActive?: boolean;
  order?: number;
}

// Success Response Types
export interface PaymentMethodSuccessResponse {
  success: true;
  data: PaymentMethodModel;
}

export interface PaymentMethodListSuccessResponse {
  success: true;
  data: PaymentMethodModel[];
}

export interface ActivePaymentMethodListSuccessResponse {
  success: true;
  data: ActivePaymentMethodModel[];
}

export interface DeletePaymentMethodSuccessResponse {
  success: true;
  message: string;
}

// Error Response Types
export interface PaymentMethodErrorResponse {
  success: false;
  error: string;
  message?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// Union Response Types
export type GetActivePaymentMethodsResponse = ActivePaymentMethodModel[] | PaymentMethodErrorResponse;
export type GetPaymentMethodsResponse = PaymentMethodModel[] | PaymentMethodErrorResponse;
export type GetPaymentMethodResponse = PaymentMethodModel | PaymentMethodErrorResponse;
export type CreatePaymentMethodResponse = PaymentMethodModel | PaymentMethodErrorResponse;
export type UpdatePaymentMethodResponse = PaymentMethodModel | PaymentMethodErrorResponse;
export type DeletePaymentMethodResponse = PaymentMethodErrorResponse | void;

// Express Parameter Types
export interface PaymentMethodIdParams extends ParamsDictionary {
  id: string;
}

// GET /api/payment-methods/active
export interface GetActivePaymentMethodsParams extends ParamsDictionary {}
export interface GetActivePaymentMethodsRequestBody {}
export interface GetActivePaymentMethodsQuery {}

// GET /api/payment-methods
export interface GetPaymentMethodsParams extends ParamsDictionary {}
export interface GetPaymentMethodsRequestBody {}
export interface GetPaymentMethodsQuery {}

// GET /api/payment-methods/:id
export interface GetPaymentMethodParams extends PaymentMethodIdParams {}
export interface GetPaymentMethodRequestBody {}
export interface GetPaymentMethodQuery {}

// POST /api/payment-methods
export interface CreatePaymentMethodParams extends ParamsDictionary {}
export interface CreatePaymentMethodQuery {}

// PATCH /api/payment-methods/:id
export interface UpdatePaymentMethodParams extends PaymentMethodIdParams {}
export interface UpdatePaymentMethodQuery {}

// DELETE /api/payment-methods/:id
export interface DeletePaymentMethodParams extends PaymentMethodIdParams {}
export interface DeletePaymentMethodRequestBody {}
export interface DeletePaymentMethodQuery {}