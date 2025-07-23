export interface User {
  id: string;
  email: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  createdAt: Date;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  sku: string;
  price: number;
  stockQuantity: number;
  category?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface TopProduct extends Product {
  totalSold: number;
  totalRevenue: number;
}

export interface ShippingMethod {
  id: number;
  name: string;
  description?: string;
  price: number;
  estimatedDeliveryDays?: number;
  isActive: boolean;
}

export interface PaymentMethod {
  id: number;
  name: string;
  description?: string;
  type: "integration" | "manual";
  provider?: "stripe" | "paypal" | "apple_pay" | "google_pay";
  config?: Record<string, any>;
  instructions?: string;
  iconType?: "provider" | "custom";
  iconName?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
}

export interface Order {
  id: number;
  customerId: number;
  orderNumber: string;
  status: OrderStatus;
  finalTotal: number;
  shippingMethodId: number;
  paymentMethodId: number;
  shippingAddress: Address;
  billingAddress: Address;
  createdAt: Date;
  customer?: Customer;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product?: Product;
}

export interface Activity {
  id: number;
  type: ActivityType;
  description: string;
  entityId?: number;
  entityType?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface DashboardStats {
  totalSales: number;
  ordersCount: number;
  customersCount: number;
  lowStockCount: number;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'completed' | 'cancelled';

export type ActivityType = 
  | 'order_created' 
  | 'order_status_updated' 
  | 'customer_created'
  | 'product_created'
  | 'user_login'
  | 'refund_requested'
  | 'low_stock_alert';

export interface SidebarNavItem {
  title: string;
  href: string;
  icon: string;
  label?: string;
  children?: SidebarNavItem[];
  isExpanded?: boolean;
}

export interface NavSection {
  title: string;
  items: SidebarNavItem[];
}
