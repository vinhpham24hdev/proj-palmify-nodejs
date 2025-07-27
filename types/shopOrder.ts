// SHARED SHOP ORDER TYPES
// Used by both client and server for consistency

// Base order interface matching database schema
export interface ShopOrder {
  id: number;
  customerId: string;
  orderNumber: string;
  status: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus: "unfulfilled" | "partial" | "fulfilled" | "shipped" | "delivered";
  subtotalAmount: number | null;
  appliedDiscounts: AppliedDiscount[] | null;
  ignoredDiscounts: IgnoredDiscount[] | null;
  shippingAmount: number | null;
  taxAmount: number | null;
  shippingMethodId: number;
  paymentMethodId: number | null;
  shippingAddress: AddressInfo;
  billingAddress: AddressInfo;
  paymentIntentId: string | null;
  paidAt: Date | string | null;
  paymentFailedAt: Date | string | null;
  cancelledAt: Date | string | null;
  currency: string | null;
  finalTotal: number;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}

// Address information structure
export interface AddressInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  state?: string;
  country: string;
  zipCode: string;
}

// Applied discount structure - exactly matches existing discountValidation service
export interface AppliedDiscount {
  id?: number;
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'buy_x_get_y';
  value: number;
  combinable: boolean;
  description: string;
  discountAmount: number;
  productIds?: number[]; // For amount_off_products discounts - which products the discount applies to
}

// Ignored discount structure - exactly matches existing discountValidation service  
export interface IgnoredDiscount {
  code: string;
  reason: string;
}

// Order item information
export interface ShopOrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus: "unfulfilled" | "partial" | "fulfilled";
  fulfilledQuantity: number | null;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  createdAt: Date | string | null;
}

// Order item with product details
export interface ShopOrderItemWithProduct extends ShopOrderItem {
  product: {
    id: number;
    name: string;
    sku: string;
    price: number;
    comparePrice?: number | null;
    imageUrl?: string | null;
    weight?: number | null;
    weightUnit?: string | null;
  };
}

// Complete order with items and customer info
export interface ShopOrderWithDetails extends ShopOrder {
  items: ShopOrderItemWithProduct[];
  customer?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  shippingMethod?: {
    id: number;
    name: string;
    price: number;
    estimatedDeliveryDays?: number;
  };
  paymentMethod?: {
    id: number;
    name: string;
    type: "integration" | "manual";
    provider?: string;
  };
}

// Request types for API endpoints
export interface CreateShopOrderRequest {
  shippingAddress: AddressInfo;
  billingAddress: AddressInfo;
  promoCodes?: string[];
  shippingMethodId: number;
  paymentMethodId: number;
  marketId?: number;
}

export interface CreateGuestOrderRequest extends CreateShopOrderRequest {
  cartItems: CartItemInfo[];
}

export interface CartItemInfo {
  productId: number;
  quantity: number;
}

export interface UpdateShopOrderRequest {
  status?: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus?: "unfulfilled" | "partial" | "fulfilled" | "shipped" | "delivered";
  shippingAddress?: AddressInfo;
  billingAddress?: AddressInfo;
  paymentIntentId?: string;
  paidAt?: string | null;
  paymentFailedAt?: string | null;
  cancelledAt?: string | null;
}

// API Response types for strict contract enforcement
export interface ShopOrderApiResponse {
  success: boolean;
  order: {
    id: number;
    orderNumber: string;
    status: string;
    fulfillmentStatus: string;
    currency: string;
    createdAt: string;
    updatedAt: string;
    customerId: string;
    shippingAddress: AddressInfo;
    billingAddress: AddressInfo;
    paymentIntentId: string | null;
    paidAt: string | null;
  };
  calculation: {
    totalItemsValue: number;
    productDiscount: number;
    promoDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingCost: number;
    taxAmount: number;
    finalTotal: number;
    currency: string;
  };
  items: {
    id: number;
    productId: number;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    comparePrice?: number | null;
    imageUrl?: string | null;
  }[];
  appliedDiscounts: AppliedDiscount[];
  validatedDiscounts?: {
    appliedDiscounts: AppliedDiscount[];
    ignoredDiscounts: IgnoredDiscount[];
  };
}

export interface ShopOrderCreateApiRequest {
  shippingAddress: AddressInfo;
  billingAddress: AddressInfo;
  promoCodes?: string[];
  shippingMethodId: number;
  paymentMethodId: number;
  marketId?: number;
}

export interface GuestOrderCreateApiRequest extends ShopOrderCreateApiRequest {
  cartItems: CartItemInfo[];
}

export interface ShopOrderUpdateApiRequest {
  status?: string;
  fulfillmentStatus?: string;
  shippingAddress?: AddressInfo;
  billingAddress?: AddressInfo;
  paymentIntentId?: string;
  trackingInfo?: {
    trackingNumber: string;
    carrier: string;
  };
}

export interface ShopOrderDeleteApiResponse {
  success: boolean;
  message?: string;
}

export interface ShopOrderErrorApiResponse {
  error: string;
  details?: any;
  validationErrors?: {
    field: string;
    message: string;
  }[];
}

// Price calculation types
export interface PriceCalculationRequest {
  cartItems: CartItemInfo[];
  promoCodes?: string[];
  shippingMethodId?: number;
  marketId?: number;
  country?: string;
  email?: string;
}

export interface PriceCalculationResponse {
  isEmpty?: boolean;
  message?: string;
  itemCount: number;
  currency: string;
  items: {
    productId: number;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    comparePrice?: number | null;
    imageUrl?: string | null;
  }[];
  appliedDiscounts: AppliedDiscount[];
  ignoredDiscounts: IgnoredDiscount[];
  breakdown: {
    totalItemsValue: number;
    productDiscount: number;
    salesDiscount: number;
    promoDiscount: number;
    buyXGetYDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingCost: number;
    taxAmount: number;
    finalTotal: number;
    salesDiscountDetails: {
      itemsOnSale: number;
      totalSavings: number;
      averageDiscountPercentage: number;
    };
  };
}

// Order summary types
export interface OrderSummaryRequest {
  promoCodes?: string[];
  shippingMethodId?: number;
  marketId?: number;
  country?: string;
}

export interface OrderSummaryResponse {
  cartItems: {
    productId: number;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    comparePrice?: number | null;
    imageUrl?: string | null;
  }[];
  currency: string;
  breakdown: {
    totalItemsValue: number;
    productDiscount: number;
    promoDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingCost: number;
    taxAmount: number;
    finalTotal: number;
  };
  appliedDiscounts: AppliedDiscount[];
  ignoredDiscounts: IgnoredDiscount[];
  validatedDiscounts: {
    appliedDiscounts: AppliedDiscount[];
    ignoredDiscounts: IgnoredDiscount[];
  };
}

// Storage interface types
export interface IShopOrdersStorage {
  getOrder(id: number): Promise<ShopOrderWithDetails | null>;
  getOrderByNumber(orderNumber: string): Promise<ShopOrderWithDetails | null>;
  getCustomerOrders(customerId: string): Promise<ShopOrder[]>;
  createOrder(data: CreateShopOrderRequest, customerId: string): Promise<ShopOrderWithDetails>;
  createGuestOrder(data: CreateGuestOrderRequest): Promise<ShopOrderWithDetails>;
  updateOrder(id: number, data: UpdateShopOrderRequest): Promise<ShopOrderWithDetails | null>;
  deleteOrder(id: number): Promise<boolean>;
  searchOrders(query: string): Promise<ShopOrder[]>;
  getOrdersByStatus(status: string): Promise<ShopOrder[]>;
  getOrdersByDateRange(startDate: Date, endDate: Date): Promise<ShopOrder[]>;
}

// Frontend form types
export interface ShopOrderFormData {
  shippingAddress: AddressInfo;
  billingAddress: AddressInfo;
  promoCodes: string[];
  shippingMethodId: number | null;
  paymentMethodId: number | null;
  marketId?: number | null;
  sameAsBilling: boolean;
  saveAddress: boolean;
}

// Frontend table types
export interface ShopOrderTableData extends ShopOrderApiResponse {
  selected?: boolean;
}

// Frontend filter types
export interface ShopOrderFilters {
  search?: string;
  status?: 'all' | 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled' | 'payment_failed';
  fulfillmentStatus?: 'all' | 'unfulfilled' | 'partial' | 'fulfilled' | 'shipped' | 'delivered';
  customerId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  paymentMethod?: number;
  shippingMethod?: number;
}

// Query types for frontend filters and pagination
export interface ShopOrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  fulfillmentStatus?: string;
  customerId?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'orderNumber' | 'finalTotal' | 'status';
  sortOrder?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}

// API endpoint definitions
export interface ShopOrderApiEndpoints {
  calculatePrice: (data: PriceCalculationRequest) => Promise<PriceCalculationResponse>;
  getOrderSummary: (data: OrderSummaryRequest) => Promise<OrderSummaryResponse>;
  createOrder: (data: ShopOrderCreateApiRequest) => Promise<ShopOrderApiResponse>;
  createGuestOrder: (data: GuestOrderCreateApiRequest) => Promise<ShopOrderApiResponse>;
  getOrder: (id: number) => Promise<ShopOrderApiResponse>;
  updateOrder: (id: number, data: ShopOrderUpdateApiRequest) => Promise<ShopOrderApiResponse>;
  deleteOrder: (id: number) => Promise<ShopOrderDeleteApiResponse>;
  getCustomerOrders: (customerId: string) => Promise<ShopOrderApiResponse[]>;
}

// HTTP method types for API calls
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface ApiRequest<T = any> {
  method: ApiMethod;
  url: string;
  data?: T;
  params?: Record<string, string | number>;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
}

// Error handling types
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
  validationErrors?: {
    field: string;
    message: string;
  }[];
}

// Utility types for transformations
export type ShopOrderTransformer = {
  toApiResponse: (order: ShopOrderWithDetails) => ShopOrderApiResponse;
  fromApiRequest: (request: ShopOrderCreateApiRequest) => CreateShopOrderRequest;
  formatCurrency: (amount: number, currency: string) => string;
  formatAddress: (address: AddressInfo) => string;
};

// Validation types
export interface OrderValidationResult {
  isValid: boolean;
  errors: {
    field: string;
    message: string;
  }[];
}

export interface AddressValidationResult {
  isValid: boolean;
  errors: {
    field: string;
    message: string;
  }[];
  suggestions?: AddressInfo[];
}

// Payment processing types
export interface PaymentProcessingResult {
  success: boolean;
  paymentIntentId?: string;
  error?: string;
  requiresAction?: boolean;
  clientSecret?: string;
}

// Inventory management types
export interface InventoryUpdateResult {
  success: boolean;
  productId: number;
  previousStock: number;
  newStock: number;
  operation: 'reserve' | 'release' | 'sell';
}

// Notification types
export interface OrderNotification {
  type: 'order_created' | 'order_paid' | 'order_shipped' | 'order_delivered' | 'order_cancelled';
  orderId: number;
  customerId: string;
  data: any;
}

// Analytics types
export interface OrderAnalytics {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  topProducts: {
    productId: number;
    name: string;
    quantity: number;
    revenue: number;
  }[];
  conversionRate: number;
  period: {
    start: Date;
    end: Date;
  };
}