// Shared Types for Stripe API
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema)
export interface StripeSettingsModel {
  id: number;
  publishableKey: string;
  secretKey: string;
  testMode: boolean;
  webhookSecret: string;
  livePublishableKey: string;
  liveSecretKey: string;
  liveWebhookSecret: string;
  createdAt: Date;
  updatedAt: Date;
}

// Request/Response Body Types
export interface UpdateStripeSettingsRequestBody {
  publishableKey?: string;
  secretKey?: string;
  testMode?: boolean;
  webhookSecret?: string;
  livePublishableKey?: string;
  liveSecretKey?: string;
  liveWebhookSecret?: string;
}

export interface InitiatePaymentRequestBody {
  orderId: number;
  paymentMethodId?: string;
}

export interface CancelOrderRequestBody {}

export interface StripeWebhookRequestBody {
  // Stripe webhook payload - raw body handled by middleware
  [key: string]: unknown;
}

// Success Response Types
export interface StripeSettingsSuccessResponse {
  success: true;
  data: StripeSettingsModel;
}

export interface PublishableKeySuccessResponse {
  success: true;
  data: {
    publishableKey: string;
    testMode: boolean;
  };
}

export interface InitiatePaymentSuccessResponse {
  success: true;
  data: {
    amount: number;
    currency: string;
    payment_intent_id: string;
    status: string;
    client_secret?: string;
  };
}

export interface CancelOrderSuccessResponse {
  success: true;
  data: {
    success: boolean;
    message: string;
    orderId: number;
    status: string;
  };
}

export interface PaymentTimeoutsSuccessResponse {
  success: true;
  data: {
    pendingPayments: unknown[];
    count: number;
    message: string;
  };
}

export interface PaymentTimeoutCleanupSuccessResponse {
  success: true;
  data: {
    success: boolean;
    message: string;
  };
}

export interface PaymentTimeoutStatsSuccessResponse {
  success: true;
  data: {
    statistics: {
      totalPendingPayments: number;
      lastChecked: string;
      isEnabled: boolean;
    };
  };
}

export interface StripeWebhookSuccessResponse {
  success: true;
  data: {
    received: boolean;
  };
}

// Error Response Types
export interface StripeErrorResponse {
  success: false;
  error: string;
  message?: string;
  details?: string;
}

// Union Response Types
export type GetStripeSettingsResponse = StripeSettingsModel | StripeErrorResponse;
export type UpdateStripeSettingsResponse = StripeSettingsModel | StripeErrorResponse;
export type GetPublishableKeyResponse = {
  publishableKey: string;
  testMode: boolean;
} | StripeErrorResponse;
export type InitiatePaymentResponse = {
  amount: number;
  currency: string;
  payment_intent_id: string;
  status: string;
  client_secret?: string;
} | StripeErrorResponse;
export type CancelOrderResponse = {
  success: boolean;
  message: string;
  orderId: number;
  status: string;
} | StripeErrorResponse;
export type GetPaymentTimeoutsResponse = {
  success: boolean;
  pendingPayments: unknown[];
  count: number;
  message: string;
} | StripeErrorResponse;
export type PaymentTimeoutCleanupResponse = {
  success: boolean;
  message: string;
} | StripeErrorResponse;
export type GetPaymentTimeoutStatsResponse = {
  success: boolean;
  statistics: {
    totalPendingPayments: number;
    lastChecked: string;
    isEnabled: boolean;
  };
} | StripeErrorResponse;
export type StripeWebhookResponse = { received: boolean } | StripeErrorResponse;

// Express Parameter Types
// GET /api/stripe-settings
export interface GetStripeSettingsParams extends ParamsDictionary {}
export interface GetStripeSettingsRequestBody {}
export interface GetStripeSettingsQuery {}

// PATCH /api/stripe-settings
export interface UpdateStripeSettingsParams extends ParamsDictionary {}
export interface UpdateStripeSettingsQuery {}

// GET /api/stripe/publishable-key
export interface GetPublishableKeyParams extends ParamsDictionary {}
export interface GetPublishableKeyRequestBody {}
export interface GetPublishableKeyQuery {}

// POST /api/payments/initiate
export interface InitiatePaymentParams extends ParamsDictionary {}
export interface InitiatePaymentQuery {}

// POST /api/webhooks/stripe
export interface StripeWebhookParams extends ParamsDictionary {}
export interface StripeWebhookQuery {}

// POST /api/orders/:orderId/cancel
export interface CancelOrderParams extends ParamsDictionary {
  orderId: string;
}
export interface CancelOrderQuery {}

// GET /api/admin/payment-timeouts
export interface GetPaymentTimeoutsParams extends ParamsDictionary {}
export interface GetPaymentTimeoutsRequestBody {}
export interface GetPaymentTimeoutsQuery {}

// POST /api/admin/payment-timeouts/cleanup
export interface PaymentTimeoutCleanupParams extends ParamsDictionary {}
export interface PaymentTimeoutCleanupRequestBody {}
export interface PaymentTimeoutCleanupQuery {}

// GET /api/admin/payment-timeouts/stats
export interface GetPaymentTimeoutStatsParams extends ParamsDictionary {}
export interface GetPaymentTimeoutStatsRequestBody {}
export interface GetPaymentTimeoutStatsQuery {}

// Service Interface Types
export interface StripeStorageInterface {
  getStripeSettings(): Promise<StripeSettingsModel | undefined>;
  updateStripeSettings(settingsData: Partial<UpdateStripeSettingsRequestBody>): Promise<StripeSettingsModel | undefined>;
}

// Helper function types
export interface CurrencyMappingFunction {
  (currency?: string): string;
}

export interface OrderAmountCalculationFunction {
  (order: unknown): number;
}

export interface StripeCustomerCreationFunction {
  (stripe: unknown, order: unknown): Promise<string | null>;
}

export interface InventoryReservationFunction {
  (orderId: number): Promise<void>;
}

export interface InventoryRestorationFunction {
  (orderId: number): Promise<void>;
}