// SHARED ORDER TYPES
// Used by both client and server for consistency

// Base order interface matching database schema
export interface Order {
  id: number;
  customerId: string;
  orderNumber: string;
  status: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus: "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";
  subtotalAmount: number | null;
  appliedDiscounts: any[] | null;
  ignoredDiscounts: any[] | null;
  shippingAmount: number | null;
  taxAmount: number | null;
  shippingMethodId: number;
  paymentMethodId: number | null;
  shippingAddress: any;
  billingAddress: any;
  paymentIntentId: string | null;
  paidAt: Date | string | null;
  paymentFailedAt: Date | string | null;
  cancelledAt: Date | string | null;
  currency: string | null;
  finalTotal: number;
  createdAt: Date | string | null;
}

// Order item interface matching database schema
export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus: string | null;
  fulfilledQuantity: number | null;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  createdAt: Date | string | null;
}

// Customer info for joins
export interface CustomerInfo {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone?: string | null;
}

// Product info for order items
export interface ProductInfo {
  id: number;
  name: string;
  sku: string;
  featuredImageUrl?: string | null;
  price: number;
  comparePrice?: number | null;
}

// Payment method info for orders
export interface PaymentMethodInfo {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  provider?: string | null;
  iconType?: string | null;
  iconName?: string | null;
  isActive: boolean;
}

// Order with associated customer information
export interface OrderWithCustomer extends Order {
  customer: CustomerInfo | null;
}

// Order item with product information
export interface OrderItemWithProduct extends OrderItem {
  product: ProductInfo;
}

// Enhanced order with customer and items
export interface OrderWithDetails extends OrderWithCustomer {
  items: OrderItemWithProduct[];
  itemCount?: number;
}

// Request types for API endpoints
export interface CreateOrderRequest {
  customerId: string;
  orderNumber?: string;
  status?: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus?: "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";
  subtotalAmount?: number | null;
  appliedDiscounts?: any[] | null;
  ignoredDiscounts?: any[] | null;
  shippingAmount?: number | null;
  taxAmount?: number | null;
  shippingMethodId: number;
  paymentMethodId?: number | null;
  shippingAddress: any;
  billingAddress: any;
  paymentIntentId?: string | null;
  currency?: string;
  finalTotal: number;
  items: CreateOrderItemRequest[];
}

export interface CreateOrderItemRequest {
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface UpdateOrderRequest extends Partial<CreateOrderRequest> {
  id?: number;
  paidAt?: string | null;
  paymentFailedAt?: string | null;
  cancelledAt?: string | null;
}

export interface UpdateOrderItemRequest extends Partial<CreateOrderItemRequest> {
  id?: number;
  fulfillmentStatus?: string | null;
  fulfilledQuantity?: number | null;
  trackingNumber?: string | null;
  shippingCarrier?: string | null;
}

// API Response types for strict contract enforcement
export interface OrderApiResponse {
  id: number;
  customerId: string;
  orderNumber: string;
  status: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus: "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";
  subtotalAmount: number | null;
  appliedDiscounts: any[] | null;
  ignoredDiscounts: any[] | null;
  shippingAmount: number | null;
  taxAmount: number | null;
  shippingMethodId: number;
  paymentMethodId: number | null;
  shippingAddress: any;
  billingAddress: any;
  paymentIntentId: string | null;
  paidAt: string | null;
  paymentFailedAt: string | null;
  cancelledAt: string | null;
  currency: string | null;
  finalTotal: number;
  createdAt: string;
  customer?: CustomerInfo | null;
}

export interface OrderItemApiResponse {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus: string | null;
  fulfilledQuantity: number | null;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  createdAt: string;
  product?: ProductInfo;
}

export interface OrderWithDetailsApiResponse extends OrderApiResponse {
  items: OrderItemApiResponse[];
  itemCount: number;
}

export interface OrderCreateApiRequest {
  customerId: string;
  orderNumber?: string;
  status?: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus?: "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";
  subtotalAmount?: number | null;
  appliedDiscounts?: any[] | null;
  ignoredDiscounts?: any[] | null;
  shippingAmount?: number | null;
  taxAmount?: number | null;
  shippingMethodId: number;
  paymentMethodId?: number | null;
  shippingAddress: any;
  billingAddress: any;
  paymentIntentId?: string | null;
  currency?: string;
  finalTotal: number;
  items: OrderItemCreateApiRequest[];
}

export interface OrderItemCreateApiRequest {
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderUpdateApiRequest {
  customerId?: string;
  orderNumber?: string;
  status?: "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "payment_failed";
  fulfillmentStatus?: "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";
  subtotalAmount?: number | null;
  appliedDiscounts?: any[] | null;
  ignoredDiscounts?: any[] | null;
  shippingAmount?: number | null;
  taxAmount?: number | null;
  shippingMethodId?: number;
  paymentMethodId?: number | null;
  shippingAddress?: any;
  billingAddress?: any;
  paymentIntentId?: string | null;
  paidAt?: string | null;
  paymentFailedAt?: string | null;
  cancelledAt?: string | null;
  currency?: string;
  finalTotal?: number;
}

// Standardized Error Response - used by all order endpoints
export interface OrderErrorResponse {
  success: false;
  error: string;
  details?: string;
}

// Standardized Success Responses - only two response types per endpoint
export interface OrderListSuccessResponse {
  success: true;
  data: {
    orders: OrderApiResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface OrderSuccessResponse {
  success: true;
  data: OrderApiResponse;
}

export interface OrderWithDetailsSuccessResponse {
  success: true;
  data: OrderWithDetailsApiResponse;
}

// Order response format for GET order by ID
export interface OrderResponse {
  success: boolean;
  order: {
    id: number;
    customerId: string;
    orderNumber: string;
    status: Order['status'];
    fulfillmentStatus: Order['fulfillmentStatus'];
    subtotalAmount: number | null;
    shippingAmount: number | null;
    taxAmount: number | null;
    finalTotal: number;
    paidAt: string | null;
    paymentFailedAt: string | null;
    cancelledAt: string | null;
    createdAt: string;
    paymentIntentId: string | null;
  };
  calculation: {
    totalItemsValue: number;
    productDiscount: number;
    promoDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingAmount: number;
    taxAmount: number;
    finalTotal: number;
  };
  items: OrderItemApiResponse[];
  currency: string;
  shippingAddress: any;
  billingAddress: any;
  shippingMethod: {
    id: number;
    name: string;
    price: number;
    estimatedDays: number | null;
  } | null;
  paymentMethod: PaymentMethodInfo | null;
  appliedDiscounts: any[];
}

export interface OrderItemListSuccessResponse {
  success: true;
  data: {
    items: OrderItemApiResponse[];
  };
}

// Clean up obsolete interfaces that are no longer used
// These are replaced by the standardized success/error response pattern above

export interface OrderDeleteSuccessResponse {
  success: true;
  data: {
    message: string;
  };
}

// Additional API response aliases for LSP compatibility
export interface OrderListApiResponse extends OrderListSuccessResponse {}
export interface OrderDeleteApiResponse extends OrderDeleteSuccessResponse {}
export interface OrderItemListApiResponse extends OrderItemListSuccessResponse {}

// Fulfillment interface types for missing functionality
export interface FulfillmentBatch {
  id?: number;
  orderId: number;
  trackingNumber: string;
  shippingCarrier: string;
  fulfilledAt: string;
  itemIds: number[];
  notifyCustomer: boolean;
}

// Storage interface types
export interface IOrdersStorage {
  // Order CRUD
  getOrders(options?: OrdersQueryOptions): Promise<Order[] | PaginatedOrdersResponse>;
  getOrder(id: number): Promise<Order | undefined>;
  getOrderWithDetails(id: number): Promise<OrderWithDetails | undefined>;
  createOrder(data: CreateOrderRequest): Promise<Order>;
  updateOrder(id: number, data: UpdateOrderRequest): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;
  
  // Order Items CRUD
  getOrderItems(orderId: number): Promise<OrderItemWithProduct[]>;
  
  // Optional fulfillment functionality
  createFulfillmentBatch?(data: FulfillmentBatch): Promise<FulfillmentBatch>;
  getOrderItem(id: number): Promise<OrderItem | undefined>;
  createOrderItem(data: CreateOrderItemRequest): Promise<OrderItem>;
  updateOrderItem(id: number, data: UpdateOrderItemRequest): Promise<OrderItem | undefined>;
  deleteOrderItem(id: number): Promise<boolean>;
  
  // Utility methods
  getOrderByNumber(orderNumber: string): Promise<Order | undefined>;
  getOrdersByCustomer(customerId: string): Promise<Order[]>;
  updateOrderStatus(id: number, status: Order['status']): Promise<Order | undefined>;
  updateFulfillmentStatus(id: number, fulfillmentStatus: Order['fulfillmentStatus']): Promise<Order | undefined>;
}

// Query options for filtering and pagination
export interface OrdersQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | Order['status']; // Allow 'all' for filtering
  fulfillmentStatus?: 'all' | Order['fulfillmentStatus']; // Allow 'all' for filtering
  customerId?: string;
  dateRange?: {
    start: Date | string;
    end: Date | string;
  };
  sortBy?: 'createdAt' | 'updatedAt' | 'finalTotal' | 'orderNumber';
  sortOrder?: 'asc' | 'desc';
}

// Paginated response type
export interface PaginatedOrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Frontend form types
export interface OrderFormData {
  customerId: string;
  orderNumber: string;
  status: Order['status'];
  fulfillmentStatus: Order['fulfillmentStatus'];
  shippingMethodId: number | null;
  paymentMethodId: number | null;
  shippingAddress: any;
  billingAddress: any;
  currency: string;
  items: OrderItemFormData[];
}

export interface OrderItemFormData {
  productId: number | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

// Frontend table types
export interface OrderTableData extends OrderApiResponse {
  selected?: boolean;
  customer?: CustomerInfo | null;
  itemCount?: number;
}

export interface OrderItemTableData extends OrderItemApiResponse {
  selected?: boolean;
  product?: ProductInfo;
}

// Frontend filter types
export interface OrderFilters {
  search?: string;
  status?: 'all' | Order['status'];
  fulfillmentStatus?: 'all' | Order['fulfillmentStatus'];
  customerId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// Query types for frontend filters and pagination
export interface OrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | Order['status'];
  fulfillmentStatus?: 'all' | Order['fulfillmentStatus'];
  customerId?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'finalTotal' | 'orderNumber';
  sortOrder?: 'asc' | 'desc';
}

// API endpoint definitions
export interface OrderApiEndpoints {
  list: (params?: OrderQueryParams) => Promise<OrderListApiResponse>;
  get: (id: number) => Promise<OrderApiResponse>;
  getWithDetails: (id: number) => Promise<OrderWithDetailsApiResponse>;
  create: (data: OrderCreateApiRequest) => Promise<OrderApiResponse>;
  update: (id: number, data: OrderUpdateApiRequest) => Promise<OrderApiResponse>;
  delete: (id: number) => Promise<OrderDeleteApiResponse>;
  getItems: (orderId: number) => Promise<OrderItemListApiResponse>;
  updateStatus: (id: number, status: Order['status']) => Promise<OrderApiResponse>;
  updateFulfillment: (id: number, fulfillmentStatus: Order['fulfillmentStatus']) => Promise<OrderApiResponse>;
}

// ===== EXPRESS REQUEST PARAMETER TYPES =====
// Proper TypeScript typing for Express Request parameters

// Order ID parameter for single order endpoints
export interface OrderIdParams {
  id: string;
}

// Order ID parameter with orderId naming
export interface OrderIdByOrderIdParams {
  orderId: string;
}

// Order query parameters for list endpoint  
export interface OrderListQueryParams {
  page?: string;
  limit?: string;
  search?: string;
  status?: string; // Allow any string, validation happens in API
  fulfillmentStatus?: string; // Allow any string, validation happens in API
  sortBy?: 'createdAt' | 'updatedAt' | 'finalTotal' | 'orderNumber';
  sortOrder?: 'asc' | 'desc';
}

// Request body types for order creation/updates
export interface OrderCreateRequestBody extends OrderCreateApiRequest {}
export interface OrderUpdateRequestBody extends OrderUpdateApiRequest {}

// HTTP method types for API calls
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface ApiRequest<T = any> {
  method: ApiMethod;
  url: string;
  data?: T;
  params?: Record<string, string | number>;
  headers?: Record<string, string>;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers?: Record<string, string>;
}

// Error handling types
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

// Order status types
export type OrderStatus = Order['status'];
export type FulfillmentStatus = Order['fulfillmentStatus'];

// Payment types
export interface PaymentInfo {
  paymentIntentId?: string | null;
  paymentMethodId?: number | null;
  paidAt?: string | null;
  paymentFailedAt?: string | null;
  currency?: string | null;
}

// Address types
export interface Address {
  firstName?: string;
  lastName?: string;
  company?: string;
  address: string;
  address2?: string;
  city: string;
  state?: string;
  country: string;
  zipCode: string;
  phone?: string;
}

// Discount types for orders
export interface AppliedDiscount {
  id: number;
  code: string;
  name: string;
  type: string;
  category: string;
  discountAmount: number;
  description?: string;
}

// Fulfillment types
export interface FulfillmentInfo {
  fulfillmentStatus: FulfillmentStatus;
  trackingNumber?: string | null;
  shippingCarrier?: string | null;
  fulfilledQuantity?: number | null;
}

// Utility types for transformations
export type OrderTransformer = {
  toApiResponse: (order: OrderWithCustomer) => OrderApiResponse;
  toApiResponseWithDetails: (order: OrderWithDetails) => OrderWithDetailsApiResponse;
  fromApiRequest: (request: OrderCreateApiRequest) => CreateOrderRequest;
};

export type OrderItemTransformer = {
  toApiResponse: (item: OrderItemWithProduct) => OrderItemApiResponse;
  fromApiRequest: (request: OrderItemCreateApiRequest) => CreateOrderItemRequest;
};

// Analytics and reporting types
export interface OrderMetrics {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  ordersByStatus: Record<OrderStatus, number>;
  ordersByFulfillment: Record<FulfillmentStatus, number>;
}

export interface OrderSummary {
  order: OrderApiResponse;
  items: OrderItemApiResponse[];
  metrics: {
    subtotal: number;
    shipping: number;
    tax: number;
    discounts: number;
    total: number;
  };
  customer: CustomerInfo | null;
}

// Comprehensive Order Summary for frontend use (useOrderSummary hook)
export interface OrderSummaryData {
  isEmpty: boolean;
  currency: string;
  itemCount: number;
  items: Array<{
    id: number;
    cartId: number;
    productId: number;
    quantity: number;
    product: any;
    originalPrice: number;
    currentPrice: number;
    discount: number;
    subtotal: number;
    originalSubtotal: number;
  }>;
  breakdown: {
    totalItemsValue: number;
    productDiscount: number;
    buyXGetYDiscount: number;
    buyXGetYCode: string;
    promoDiscount: number;
    totalDiscount: number;
    subtotal: number;
    shippingCost: number;
    taxAmount: number;
    finalTotal: number;
  };
  display: {
    totalItemsValue: string;
    productDiscount: string | null;
    buyXGetYDiscount: string | null;
    buyXGetYCode: string | null;
    promoDiscount: string | null;
    totalDiscount: string | null;
    subtotal: string;
    shippingCost: string;
    taxAmount: string | null;
    finalTotal: string;
  };
  shipping: {
    selectedMethod?: string;
    availableMethods: Array<{
      id: string;
      name: string;
      price: number;
      estimatedDays: string;
      type: string;
    }>;
    freeShippingThreshold: number;
    freeShippingProgress: number;
    amountForFreeShipping: string | null;
    qualifiesForFreeShipping: boolean;
  };
  promotions: Array<{
    code: string;
    discount: string;
    description: string;
  }>;
  validatedDiscounts?: {
    appliedDiscounts: Array<{
      id?: number;
      code: string;
      name: string;
      type: string;
      category: string;
      discountAmount: number;
      productIds?: number[];
    }>;
    ignoredDiscounts: Array<{
      id?: number;
      code: string;
      name: string;
      type: string;
      category: string;
      reason: string;
    }>;
  };
}

export interface UseOrderSummaryOptions {
  customerId?: string;
  cartItems: any[];
  shippingMethodId?: number;
  promoCodes?: string[];
  customerEmail?: string;
}

// Event types for order processing
export interface OrderEvent {
  type: 'created' | 'updated' | 'paid' | 'shipped' | 'completed' | 'cancelled';
  orderId: number;
  timestamp: string;
  data?: any;
  userId?: string;
}

// Validation types
export interface OrderValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface OrderItemValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  productId: number;
}