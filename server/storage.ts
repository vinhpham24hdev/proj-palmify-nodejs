import { 
  users, User, InsertUser, UpsertUser,
  customers, Customer, InsertCustomer,
  products, Product, InsertProduct,
  categories, Category, InsertCategory,
  shippingMethods, ShippingMethod, InsertShippingMethod,
  paymentMethods, PaymentMethod, InsertPaymentMethod,
  orders, Order, InsertOrder,
  orderItems, OrderItem, InsertOrderItem,
  activities, Activity, InsertActivity,
  cartItems, CartItem, InsertCartItem
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

// Storage interface with CRUD methods
export interface IStorage {
  // Users (Admin users)
  getUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customerData: Partial<InsertCustomer>): Promise<Customer | undefined>;
  deleteCustomer(id: number): Promise<boolean>;
  authenticateCustomer(email: string, password: string): Promise<Customer | undefined>;

  // Shopping Cart
  getCartItems(customerId: number): Promise<CartItem[]>;
  addToCart(cartItem: InsertCartItem): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(id: number): Promise<boolean>;
  clearCart(customerId: number): Promise<boolean>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;

  // Product Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<boolean>;

  // Shipping Methods
  getShippingMethods(): Promise<ShippingMethod[]>;
  getShippingMethod(id: number): Promise<ShippingMethod | undefined>;
  createShippingMethod(shippingMethod: InsertShippingMethod): Promise<ShippingMethod>;
  updateShippingMethod(id: number, shippingMethodData: Partial<InsertShippingMethod>): Promise<ShippingMethod | undefined>;
  deleteShippingMethod(id: number): Promise<boolean>;

  // Payment Methods
  getPaymentMethods(): Promise<PaymentMethod[]>;
  getPaymentMethod(id: number): Promise<PaymentMethod | undefined>;
  createPaymentMethod(paymentMethod: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: number, paymentMethodData: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined>;
  deletePaymentMethod(id: number): Promise<boolean>;

  // Orders
  getOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;

  // Order Items
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  getOrderItem(id: number): Promise<OrderItem | undefined>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined>;
  deleteOrderItem(id: number): Promise<boolean>;

  // Activities
  getActivities(limit?: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Dashboard Data
  getDashboardStats(): Promise<DashboardStats>;
  getRecentOrders(limit?: number): Promise<OrderWithCustomer[]>;
  getTopProducts(limit?: number): Promise<TopProduct[]>;
  getLowStockProducts(limit?: number): Promise<Product[]>;
}

// Additional types for dashboard data
export interface DashboardStats {
  totalSales: number;
  ordersCount: number;
  customersCount: number;
  lowStockCount: number;
}

export interface OrderWithCustomer extends Order {
  customer: Customer;
}

export interface TopProduct extends Product {
  totalSold: number;
  totalRevenue: number;
}

export class MemStorage implements IStorage {
  private users: Map<number, User> = new Map();
  private customers: Map<number, Customer> = new Map();
  private products: Map<number, Product> = new Map();
  private categories: Map<number, Category> = new Map();
  private shippingMethods: Map<number, ShippingMethod> = new Map();
  private paymentMethods: Map<number, PaymentMethod> = new Map();
  private orders: Map<number, Order> = new Map();
  private orderItems: Map<number, OrderItem> = new Map();
  private activities: Map<number, Activity> = new Map();

  private userCurrentId = 1;
  private customerCurrentId = 1;
  private productCurrentId = 1;
  private categoryCurrentId = 1;
  private shippingMethodCurrentId = 1;
  private paymentMethodCurrentId = 1;
  private orderCurrentId = 1;
  private orderItemCurrentId = 1;
  private activityCurrentId = 1;

  constructor() {
    // Initialize with some sample data for development
    this.initSampleData();
  }

  private initSampleData() {
    // Add admin user
    this.createUser({
      username: "admin",
      password: "admin",
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
      avatar: ""
    });
    
    // Add sample categories
    const electronics = this.createCategory({
      name: "Electronics",
      description: "Electronic devices and accessories",
      isActive: true,
      parentId: null
    });
    
    const clothing = this.createCategory({
      name: "Clothing",
      description: "Apparel and fashion items",
      isActive: true,
      parentId: null
    });
    
    const homeKitchen = this.createCategory({
      name: "Home & Kitchen",
      description: "Household and kitchen products",
      isActive: true,
      parentId: null
    });
    
    // Create subcategories
    this.createCategory({
      name: "Smartphones",
      description: "Mobile phones and accessories",
      isActive: true,
      parentId: electronics.id
    });
    
    this.createCategory({
      name: "Laptops",
      description: "Notebook computers",
      isActive: true,
      parentId: electronics.id
    });
    
    this.createCategory({
      name: "Men's Clothing",
      description: "Clothing for men",
      isActive: true,
      parentId: clothing.id
    });
    
    this.createCategory({
      name: "Women's Clothing",
      description: "Clothing for women",
      isActive: true,
      parentId: clothing.id
    });

    // Add sample customers
    const customer1 = this.createCustomer({
      name: "Emma Smith",
      email: "emma.s@example.com",
      phone: "+1234567890",
      address: "123 Main St",
      city: "New York",
      state: "NY",
      country: "USA",
      zipCode: "10001"
    });

    const customer2 = this.createCustomer({
      name: "James Dolan",
      email: "james.d@example.com",
      phone: "+1987654321",
      address: "456 Oak Ave",
      city: "Los Angeles",
      state: "CA",
      country: "USA",
      zipCode: "90001"
    });

    // Add sample products
    this.createProduct({
      name: "Premium T-Shirt",
      description: "High quality cotton t-shirt",
      sku: "TS-001",
      price: 19.99,
      stockQuantity: 50,
      category: "Clothing",
      imageUrl: "",
      isActive: true
    });

    this.createProduct({
      name: "Classic Hoodie",
      description: "Warm and comfortable hoodie",
      sku: "HD-002",
      price: 39.99,
      stockQuantity: 30,
      category: "Clothing",
      imageUrl: "",
      isActive: true
    });

    this.createProduct({
      name: "Phone Case",
      description: "Durable phone case",
      sku: "PC-003",
      price: 14.99,
      stockQuantity: 100,
      category: "Accessories",
      imageUrl: "",
      isActive: true
    });

    // Add sample shipping methods
    this.createShippingMethod({
      name: "Standard Shipping",
      description: "5-7 business days",
      price: 4.99,
      estimatedDeliveryDays: 7,
      isActive: true
    });

    this.createShippingMethod({
      name: "Express Shipping",
      description: "2-3 business days",
      price: 9.99,
      estimatedDeliveryDays: 3,
      isActive: true
    });

    // Add sample payment methods
    this.createPaymentMethod({
      name: "Credit Card",
      description: "Pay with Visa, Mastercard, or Amex",
      isActive: true
    });

    this.createPaymentMethod({
      name: "PayPal",
      description: "Pay with your PayPal account",
      isActive: true
    });

    // Add sample orders
    const order1 = this.createOrder({
      customerId: 1,
      orderNumber: "ORD-5521",
      status: "completed",
      totalAmount: 125.00,
      shippingMethodId: 1,
      paymentMethodId: 1,
      shippingAddress: {
        name: "Emma Smith",
        address: "123 Main St",
        city: "New York",
        state: "NY",
        country: "USA",
        zipCode: "10001"
      },
      billingAddress: {
        name: "Emma Smith",
        address: "123 Main St",
        city: "New York",
        state: "NY",
        country: "USA",
        zipCode: "10001"
      }
    });

    const order2 = this.createOrder({
      customerId: 2,
      orderNumber: "ORD-5520",
      status: "processing",
      totalAmount: 350.00,
      shippingMethodId: 2,
      paymentMethodId: 2,
      shippingAddress: {
        name: "James Dolan",
        address: "456 Oak Ave",
        city: "Los Angeles",
        state: "CA",
        country: "USA",
        zipCode: "90001"
      },
      billingAddress: {
        name: "James Dolan",
        address: "456 Oak Ave",
        city: "Los Angeles",
        state: "CA",
        country: "USA",
        zipCode: "90001"
      }
    });

    // Add sample activities
    this.createActivity({
      type: "order_created",
      description: "New order #ORD-5521",
      entityId: 1,
      entityType: "order",
      metadata: { orderId: 1 }
    });

    this.createActivity({
      type: "customer_registered",
      description: "New customer registered",
      entityId: 2,
      entityType: "customer",
      metadata: { customerId: 2 }
    });
  }

  // Users
  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = this.userCurrentId++;
    const now = new Date();
    const user: User = { ...userData, id, createdAt: now };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser = { ...user, ...userData };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: number): Promise<boolean> {
    return this.users.delete(id);
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    return this.customers.get(id);
  }

  async createCustomer(customerData: InsertCustomer): Promise<Customer> {
    const id = this.customerCurrentId++;
    const now = new Date();
    const customer: Customer = { ...customerData, id, createdAt: now };
    this.customers.set(id, customer);
    return customer;
  }

  async updateCustomer(id: number, customerData: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const customer = this.customers.get(id);
    if (!customer) return undefined;

    const updatedCustomer = { ...customer, ...customerData };
    this.customers.set(id, updatedCustomer);
    return updatedCustomer;
  }

  async deleteCustomer(id: number): Promise<boolean> {
    return this.customers.delete(id);
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const id = this.productCurrentId++;
    const now = new Date();
    const product: Product = { ...productData, id, createdAt: now };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;

    const updatedProduct = { ...product, ...productData };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async getCategory(id: number): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async createCategory(categoryData: InsertCategory): Promise<Category> {
    const id = this.categoryCurrentId++;
    const now = new Date();
    
    const category: Category = { 
      ...categoryData, 
      id, 
      createdAt: now,
      description: categoryData.description || null,
      isActive: categoryData.isActive !== undefined ? categoryData.isActive : true,
      parentId: categoryData.parentId || null 
    };
    
    this.categories.set(id, category);
    
    // Create activity
    this.createActivity({
      type: "category_created",
      description: `Category "${category.name}" was created`,
      entityId: id,
      entityType: "category",
      metadata: {}
    });
    
    return category;
  }

  async updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined> {
    const category = this.categories.get(id);
    
    if (!category) {
      return undefined;
    }
    
    const updatedCategory: Category = {
      ...category,
      ...categoryData,
      description: categoryData.description !== undefined ? categoryData.description : category.description,
      isActive: categoryData.isActive !== undefined ? categoryData.isActive : category.isActive,
      parentId: categoryData.parentId !== undefined ? categoryData.parentId : category.parentId
    };
    
    this.categories.set(id, updatedCategory);
    
    // Create activity
    this.createActivity({
      type: "category_updated",
      description: `Category "${updatedCategory.name}" was updated`,
      entityId: id,
      entityType: "category",
      metadata: {}
    });
    
    return updatedCategory;
  }

  async deleteCategory(id: number): Promise<boolean> {
    const category = this.categories.get(id);
    if (!category) {
      return false;
    }
    
    // Check if there are any child categories
    const hasChildren = Array.from(this.categories.values()).some(cat => cat.parentId === id);
    if (hasChildren) {
      // Instead of deleting, mark as inactive
      this.updateCategory(id, { isActive: false });
      return true;
    }
    
    // Create activity
    this.createActivity({
      type: "category_deleted",
      description: `Category "${category.name}" was deleted`,
      entityId: id,
      entityType: "category",
      metadata: {}
    });
    
    return this.categories.delete(id);
  }

  // Shipping Methods
  async getShippingMethods(): Promise<ShippingMethod[]> {
    return Array.from(this.shippingMethods.values());
  }

  async getShippingMethod(id: number): Promise<ShippingMethod | undefined> {
    return this.shippingMethods.get(id);
  }

  async createShippingMethod(shippingMethodData: InsertShippingMethod): Promise<ShippingMethod> {
    const id = this.shippingMethodCurrentId++;
    const shippingMethod: ShippingMethod = { ...shippingMethodData, id };
    this.shippingMethods.set(id, shippingMethod);
    return shippingMethod;
  }

  async updateShippingMethod(id: number, shippingMethodData: Partial<InsertShippingMethod>): Promise<ShippingMethod | undefined> {
    const shippingMethod = this.shippingMethods.get(id);
    if (!shippingMethod) return undefined;

    const updatedShippingMethod = { ...shippingMethod, ...shippingMethodData };
    this.shippingMethods.set(id, updatedShippingMethod);
    return updatedShippingMethod;
  }

  async deleteShippingMethod(id: number): Promise<boolean> {
    return this.shippingMethods.delete(id);
  }

  // Payment Methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return Array.from(this.paymentMethods.values());
  }

  async getPaymentMethod(id: number): Promise<PaymentMethod | undefined> {
    return this.paymentMethods.get(id);
  }

  async createPaymentMethod(paymentMethodData: InsertPaymentMethod): Promise<PaymentMethod> {
    const id = this.paymentMethodCurrentId++;
    const paymentMethod: PaymentMethod = { ...paymentMethodData, id };
    this.paymentMethods.set(id, paymentMethod);
    return paymentMethod;
  }

  async updatePaymentMethod(id: number, paymentMethodData: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined> {
    const paymentMethod = this.paymentMethods.get(id);
    if (!paymentMethod) return undefined;

    const updatedPaymentMethod = { ...paymentMethod, ...paymentMethodData };
    this.paymentMethods.set(id, updatedPaymentMethod);
    return updatedPaymentMethod;
  }

  async deletePaymentMethod(id: number): Promise<boolean> {
    return this.paymentMethods.delete(id);
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async getOrder(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const id = this.orderCurrentId++;
    const now = new Date();
    const order: Order = { ...orderData, id, createdAt: now };
    this.orders.set(id, order);
    
    // Create activity for new order
    this.createActivity({
      type: "order_created",
      description: `New order #${orderData.orderNumber}`,
      entityId: id,
      entityType: "order",
      metadata: { orderId: id }
    });
    
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;

    const updatedOrder = { ...order, ...orderData };
    this.orders.set(id, updatedOrder);
    
    // Create activity for order update
    if (orderData.status && orderData.status !== order.status) {
      this.createActivity({
        type: "order_status_updated",
        description: `Order #${order.orderNumber} status changed to ${orderData.status}`,
        entityId: id,
        entityType: "order",
        metadata: { orderId: id, newStatus: orderData.status, oldStatus: order.status }
      });
    }
    
    return updatedOrder;
  }

  async deleteOrder(id: number): Promise<boolean> {
    return this.orders.delete(id);
  }

  // Order Items
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async getOrderItem(id: number): Promise<OrderItem | undefined> {
    return this.orderItems.get(id);
  }

  async createOrderItem(orderItemData: InsertOrderItem): Promise<OrderItem> {
    const id = this.orderItemCurrentId++;
    const orderItem: OrderItem = { ...orderItemData, id };
    this.orderItems.set(id, orderItem);
    return orderItem;
  }

  async updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    const orderItem = this.orderItems.get(id);
    if (!orderItem) return undefined;

    const updatedOrderItem = { ...orderItem, ...orderItemData };
    this.orderItems.set(id, updatedOrderItem);
    return updatedOrderItem;
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    return this.orderItems.delete(id);
  }

  // Activities
  async getActivities(limit = 10): Promise<Activity[]> {
    return Array.from(this.activities.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const id = this.activityCurrentId++;
    const now = new Date();
    const activity: Activity = { ...activityData, id, createdAt: now };
    this.activities.set(id, activity);
    return activity;
  }

  // Dashboard Data
  async getDashboardStats(): Promise<DashboardStats> {
    const totalSales = Array.from(this.orders.values()).reduce((sum, order) => sum + order.totalAmount, 0);
    const ordersCount = this.orders.size;
    const customersCount = this.customers.size;
    const lowStockCount = Array.from(this.products.values()).filter(product => product.stockQuantity < 10).length;

    return {
      totalSales,
      ordersCount,
      customersCount,
      lowStockCount
    };
  }

  async getRecentOrders(limit = 5): Promise<OrderWithCustomer[]> {
    const orders = Array.from(this.orders.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);

    return orders.map(order => {
      const customer = this.customers.get(order.customerId);
      return { ...order, customer: customer! };
    });
  }

  async getTopProducts(limit = 5): Promise<TopProduct[]> {
    // In a real implementation, this would calculate based on order items
    // For simplicity, we'll return mock data
    const products = Array.from(this.products.values()).slice(0, limit);
    
    return products.map((product, index) => {
      const soldCount = 200 - (index * 30);
      return {
        ...product,
        totalSold: soldCount,
        totalRevenue: soldCount * product.price
      };
    });
  }

  async getLowStockProducts(limit = 5): Promise<Product[]> {
    return Array.from(this.products.values())
      .filter(product => product.stockQuantity < 10)
      .sort((a, b) => a.stockQuantity - b.stockQuantity)
      .slice(0, limit);
  }
}

export const storage = new MemStorage();
