// Shared TypeScript types for Shop Orders API
// Used by both client and server for type safety and API contract enforcement

// Common interfaces
export interface ShopAddress {
  firstName: string;
  lastName: string;
  address: string;
  apartment?: string;
  city: string;
  state?: string;
  country: string;
  zipCode: string;
  email?: string;
  phone?: string;
}

export interface ShopCartItem {
  id?: number;
  productId: number;
  quantity: number;
  customerId?: string;
  product?: ShopProduct;
  unitPrice?: number;
  totalPrice?: number;
  totalComparePrice?: number;
  savings?: number;
  cartId?: number;
}

export interface ShopProduct {
  id: number;
  name: string;
  price: number;
  comparePrice?: number | null;
  imageUrl?: string | null;
  description?: string | null;
  imageGallery?: string[] | null;
  sku?: string | null;
}

export interface ShopOrderItem {
  productId: number;
  productName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  totalComparePrice?: number;
  imageUrl?: string | null;
}

export interface ShopCalculation {
  totalItemsValue: number;
  productDiscount: number;
  salesDiscount?: number;
  promoDiscount: number;
  buyXGetYDiscount?: number;
  totalDiscount: number;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  finalTotal: number;
  salesDiscountDetails?: {
    itemsOnSale: number;
    totalSavings: number;
    averageDiscountPercentage: number;
  };
}

export interface ShopValidatedDiscounts {
  appliedDiscounts: any[];
  ignoredDiscounts: any[];
}

export interface ShopPaymentMethod {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  provider?: string | null;
  iconType?: string | null;
  iconName?: string | null;
  isActive: boolean;
}

export interface ShopOrderModel {
  id: number;
  orderNumber: string;
  status: string;
  finalTotal: number;
  customerId: string;
  paymentMethod?: string;
  paymentMethodId?: number;
  createdAt: Date | string;
}

// API Request Bodies
export interface CalculatePriceRequestBody {
  cartItems?: ShopCartItem[];
  promoCodes?: string[];
  shippingMethodId?: number;
  marketId?: number;
  country?: string;
  email?: string;
}

export interface OrderSummaryRequestBody {
  promoCodes?: string[];
  shippingMethodId?: number;
  marketId?: number;
  country?: string;
}

export interface ValidateDiscountRequestBody {
  codes?: string[];
  discountCode?: string;
  code?: string;
  cartItems?: ShopCartItem[];
  cartTotal?: number;
  customerId?: string;
  shippingCountry?: string;
}

export interface CreateOrderRequestBody {
  shippingAddress: ShopAddress;
  billingAddress?: ShopAddress;
  promoCodes?: string[];
  shippingMethodId: number;
  marketId?: number;
  paymentMethodId: number;
}

export interface CreateGuestOrderRequestBody {
  cartItems: ShopCartItem[];
  shippingAddress: ShopAddress;
  billingAddress?: ShopAddress;
  promoCodes?: string[];
  shippingMethodId: number;
  customerInfo?: {
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  };
  marketId?: number;
  paymentMethodId: number;
}

// API Response Types
export interface CalculatePriceSuccessResponse {
  isEmpty?: boolean;
  message?: string;
  itemCount: number;
  currency: string;
  items: ShopCartItem[];
  appliedDiscounts: any[];
  ignoredDiscounts: any[];
  breakdown: ShopCalculation;
}

export interface CalculatePriceErrorResponse {
  message: string;
  error?: string;
  appliedDiscounts: any[];
  ignoredDiscounts: any[];
}

export interface OrderSummarySuccessResponse {
  isEmpty: boolean;
  currency: string;
  itemCount: number;
  items: ShopCartItem[];
  breakdown: ShopCalculation;
  display: {
    totalItemsValue: string;
    productDiscount: string | null;
    promoDiscount: string | null;
    totalDiscount: string | null;
    subtotal: string;
    shippingCost: string;
    taxAmount: string | null;
    finalTotal: string;
  };
  validatedDiscounts: ShopValidatedDiscounts;
  shipping: {
    selectedMethod: any;
    availableMethods: any[];
    freeShippingThreshold: number;
    freeShippingProgress: number;
    amountForFreeShipping: number | null;
    qualifiesForFreeShipping: boolean;
    freeShippingSupported: boolean;
  };
  checkout: {
    canProceed: boolean;
    requiresShipping: boolean;
    requiresPayment: boolean;
    orderTotal: number;
    itemCount: number;
  };
}

export interface OrderSummaryErrorResponse {
  message: string;
  isEmpty?: boolean;
  currency?: string;
  itemCount?: number;
}

export interface ValidateDiscountSuccessResponse {
  appliedDiscounts: any[];
  ignoredDiscounts: any[];
}

export interface ValidateDiscountErrorResponse {
  error: string;
  appliedDiscounts: any[];
  ignoredDiscounts: any[];
}

export interface CreateOrderSuccessResponse {
  success: true;
  order: ShopOrderModel;
  calculation: ShopCalculation;
  validatedDiscounts?: ShopValidatedDiscounts;
  items: ShopOrderItem[];
  currency: string;
  shippingAddress: ShopAddress;
  billingAddress: ShopAddress;
  paymentMethod?: ShopPaymentMethod;
}

export interface CreateOrderErrorResponse {
  message: string;
  error?: string;
}

export interface GetOrdersSuccessResponse extends Array<{
  success: true;
  order: ShopOrderModel;
  calculation: ShopCalculation;
  validatedDiscounts: ShopValidatedDiscounts;
  items: ShopOrderItem[];
  currency: string;
  shippingAddress: ShopAddress;
  billingAddress: ShopAddress;
  paymentMethod?: ShopPaymentMethod;
}> {}

export interface GetOrdersErrorResponse {
  message: string;
  error?: string;
}

// Express Request Parameter Types (extending ParamsDictionary for full compatibility)
import { ParamsDictionary } from 'express-serve-static-core';

export interface CalculatePriceParams extends ParamsDictionary {}
export interface OrderSummaryParams extends ParamsDictionary {}
export interface ValidateDiscountParams extends ParamsDictionary {}
export interface CreateOrderParams extends ParamsDictionary {}
export interface CreateGuestOrderParams extends ParamsDictionary {}
export interface GetOrdersParams extends ParamsDictionary {}

// Express Query Parameter Types (with index signature for Express compatibility)
export interface CalculatePriceQuery {
  [key: string]: string | string[] | undefined;
}
export interface OrderSummaryQuery {
  [key: string]: string | string[] | undefined;
}
export interface ValidateDiscountQuery {
  [key: string]: string | string[] | undefined;
}
export interface CreateOrderQuery {
  [key: string]: string | string[] | undefined;
}
export interface CreateGuestOrderQuery {
  [key: string]: string | string[] | undefined;
}
export interface GetOrdersQuery {
  [key: string]: string | string[] | undefined;
}

// Express Response Types (Union of Success/Error)
export type CalculatePriceResponse = CalculatePriceSuccessResponse | CalculatePriceErrorResponse;
export type OrderSummaryResponse = OrderSummarySuccessResponse | OrderSummaryErrorResponse;
export type ValidateDiscountResponse = ValidateDiscountSuccessResponse | ValidateDiscountErrorResponse;
export type CreateOrderResponse = CreateOrderSuccessResponse | CreateOrderErrorResponse;
export type CreateGuestOrderResponse = CreateOrderSuccessResponse | CreateOrderErrorResponse;
export type GetOrdersResponse = GetOrdersSuccessResponse | GetOrdersErrorResponse;

// Storage Interface Types for Shop Orders
export interface IShopOrdersStorage {
  // Cart management
  getCartItems(customerId: string): Promise<ShopCartItem[]>;
  clearCart(customerId: string): Promise<void>;
  
  // Order management
  getOrdersByCustomerId(customerId: string): Promise<any[]>;
  getOrderItems(orderId: number): Promise<any[]>;
  
  // Product and customer access
  getProduct(productId: number): Promise<ShopProduct | null>;
  getCustomer(customerId: string): Promise<any>;
  getCustomerByEmail(email: string): Promise<any>;
}