import { 
  profiles, Profile, InsertProfile,
  customers, Customer, InsertCustomer,
  fcmTokens, FcmToken, InsertFcmToken,
  products, Product, InsertProduct,
  categories, Category, InsertCategory,
  brands, Brand, InsertBrand,
  collections, Collection, InsertCollection,
  shippingZones, ShippingZone, InsertShippingZone,
  shippingRegions, ShippingRegion, InsertShippingRegion,
  shippingMethods, ShippingMethod, InsertShippingMethod,
  paymentMethods, PaymentMethod, InsertPaymentMethod,
  orders, Order, InsertOrder,
  orderItems, OrderItem, InsertOrderItem,
  activities, Activity, InsertActivity,
  cartItems, CartItem, InsertCartItem,
  wishlistItems, WishlistItem, InsertWishlistItem,
  tags, Tag, InsertTag,
  customerTags, CustomerTag, InsertCustomerTag,
  discounts, Discount, InsertDiscount,
  discountUsages, DiscountUsage, InsertDiscountUsage,
  bannerSlides, BannerSlide, InsertBannerSlide,
  membershipLevels, MembershipLevel, InsertMembershipLevel,
  customerMemberships, CustomerMembership, InsertCustomerMembership,
  rewardPointsSettings, RewardPointsSettings, InsertRewardPointsSettings,
  membershipReminders, MembershipReminder, InsertMembershipReminder,
  membershipSettings, MembershipSettings, InsertMembershipSettings,
  menus, Menu, InsertMenu,
  menuItems, MenuItem, InsertMenuItem,
  markets, Market, InsertMarket,
  marketShippingMethods, MarketShippingMethod, InsertMarketShippingMethod,
  pushNotifications, PushNotification, InsertPushNotification,
  fulfillmentBatches, FulfillmentBatch, InsertFulfillmentBatch,
  fulfillmentBatchItems, FulfillmentBatchItem, InsertFulfillmentBatchItem,
  referralCodes, ReferralCode, InsertReferralCode,
  referrals, Referral, InsertReferral,
  referralSettings, ReferralSettings, InsertReferralSettings,
  systemSettings, SystemSettings, InsertSystemSettings,
  stripeSettings, StripeSettings, InsertStripeSettings
} from "@shared/schema";
import { db, pool } from "./db";
import { eq, and, sql, inArray, isNotNull, or, isNull, lte, gt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import bcrypt from "bcrypt";

// Storage interface with CRUD methods
export interface IStorage {
  // Profiles (Supabase Auth)
  getProfiles(): Promise<Profile[]>;
  getProfile(id: string): Promise<Profile | undefined>;
  getProfileByEmail(email: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile & { id: string }): Promise<Profile>;
  updateProfile(id: string, profileData: Partial<InsertProfile>): Promise<Profile | undefined>;
  deleteProfile(id: string): Promise<boolean>;
  upsertProfile(profile: InsertProfile & { id: string }): Promise<Profile>;
  
  // User management (for backward compatibility)
  getUsers(): Promise<Profile[]>;
  getUser(id: string): Promise<Profile | undefined>;
  getUserByUsername(username: string): Promise<Profile | undefined>;
  getUserByEmail(email: string): Promise<Profile | undefined>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  getCustomerById(id: string): Promise<Customer | undefined>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  createCustomerWithId(id: string, customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customerData: Partial<InsertCustomer>): Promise<Customer | undefined>;
  deleteCustomer(id: number): Promise<boolean>;
  authenticateCustomer(email: string, password: string): Promise<Customer | undefined>;
  getCustomerRewardPoints(customerId: string): Promise<any>;

  // FCM Tokens
  getFcmTokensByUserId(userId: string): Promise<FcmToken[]>;
  getFcmToken(id: number): Promise<FcmToken | undefined>;
  getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmToken | undefined>;
  createFcmToken(token: InsertFcmToken): Promise<FcmToken>;
  updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmToken | undefined>;
  deleteFcmToken(id: number): Promise<boolean>;
  deleteFcmTokenByToken(token: string): Promise<boolean>;
  updateFcmTokenLastUsed(token: string): Promise<boolean>;

  // Shopping Cart
  getCartItems(customerId: string): Promise<CartItem[]>;
  addToCart(cartItem: InsertCartItem): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(id: number): Promise<boolean>;
  clearCart(customerId: string): Promise<boolean>;

  // Wishlist
  getWishlistItems(customerId: string): Promise<WishlistItem[]>;
  addToWishlist(wishlistItem: InsertWishlistItem): Promise<WishlistItem>;
  removeFromWishlist(id: number): Promise<boolean>;
  clearWishlist(customerId: string): Promise<boolean>;
  isInWishlist(customerId: string, productId: number): Promise<boolean>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  getProductsByCollection(collectionId: number): Promise<Product[]>;
  getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;

  // Product Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<boolean>;

  // Brands
  getBrands(): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(brand: InsertBrand): Promise<Brand>;
  updateBrand(id: number, brandData: Partial<InsertBrand>): Promise<Brand | undefined>;
  deleteBrand(id: number): Promise<boolean>;

  // Collections
  getCollections(): Promise<Collection[]>;
  getCollection(id: number): Promise<Collection | undefined>;
  createCollection(collection: InsertCollection): Promise<Collection>;
  updateCollection(id: number, collectionData: Partial<InsertCollection>): Promise<Collection | undefined>;
  deleteCollection(id: number): Promise<boolean>;
  getProductsInCollection(collectionId: number): Promise<Product[]>;
  removeCollectionFromProducts(collectionName: string): Promise<void>;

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
  getOrdersByCustomerId(customerId: string): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;

  // Order Items
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  getOrderItem(id: number): Promise<OrderItem | undefined>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined>;
  updateOrderItemFulfillment(id: number, fulfillmentData: { fulfillmentStatus: string, trackingNumber?: string | null, shippingCarrier?: string | null }): Promise<OrderItem | undefined>;
  deleteOrderItem(id: number): Promise<boolean>;

  // Activities
  getActivities(limit?: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Tags
  getTags(): Promise<Tag[]>;
  getTag(id: number): Promise<Tag | undefined>;
  getTagByName(name: string): Promise<Tag | undefined>;
  createTag(tag: InsertTag): Promise<Tag>;
  updateTag(id: number, tagData: Partial<InsertTag>): Promise<Tag | undefined>;
  deleteTag(id: number): Promise<boolean>;

  // Customer Tags
  getCustomerTags(customerId: string): Promise<Tag[]>;
  addTagToCustomer(customerId: string, tagId: number): Promise<CustomerTag>;
  removeTagFromCustomer(customerId: string, tagId: number): Promise<boolean>;

  // Banner Slides
  getBannerSlides(): Promise<BannerSlide[]>;
  getBannerSlide(id: number): Promise<BannerSlide | undefined>;
  createBannerSlide(slide: InsertBannerSlide): Promise<BannerSlide>;
  updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined>;
  deleteBannerSlide(id: number): Promise<boolean>;

  // Discounts
  getDiscounts(): Promise<Discount[]>;
  getActiveAutomaticDiscounts(): Promise<Discount[]>;
  getDiscount(id: number): Promise<Discount | undefined>;
  getDiscountByCode(code: string): Promise<Discount | undefined>;
  createDiscount(discount: InsertDiscount): Promise<Discount>;
  updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined>;
  deleteDiscount(id: number): Promise<boolean>;
  validateDiscountCode(code: string, customerId?: number, orderAmount?: number): Promise<{ valid: boolean; discount?: Discount; error?: string }>;

  // Banner Slides
  getBannerSlides(): Promise<BannerSlide[]>;
  getBannerSlide(id: number): Promise<BannerSlide | undefined>;
  createBannerSlide(bannerSlideData: InsertBannerSlide): Promise<BannerSlide>;
  updateBannerSlide(id: number, bannerSlideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined>;
  deleteBannerSlide(id: number): Promise<boolean>;

  // Membership Levels
  getMembershipLevels(): Promise<MembershipLevel[]>;
  getMembershipLevel(id: number): Promise<MembershipLevel | undefined>;
  createMembershipLevel(levelData: InsertMembershipLevel): Promise<MembershipLevel>;
  updateMembershipLevel(id: number, levelData: Partial<InsertMembershipLevel>): Promise<MembershipLevel | undefined>;
  deleteMembershipLevel(id: number): Promise<boolean>;

  // Customer Memberships
  getCustomerMemberships(): Promise<CustomerMembership[]>;
  getCustomerMembership(customerId: number): Promise<CustomerMembership | undefined>;
  getCustomerMembershipWithLevel(customerId: number): Promise<(CustomerMembership & { membershipLevel: MembershipLevel }) | undefined>;
  createCustomerMembership(membershipData: InsertCustomerMembership): Promise<CustomerMembership>;
  updateCustomerMembership(id: number, membershipData: Partial<InsertCustomerMembership>): Promise<CustomerMembership | undefined>;
  updateCustomerSpending(customerId: number, additionalSpent: number): Promise<CustomerMembership | undefined>;
  calculateMembershipLevel(totalSpent: number): Promise<MembershipLevel | undefined>;

  // Membership Reminders
  getMembershipReminders(): Promise<MembershipReminder[]>;
  getExpiredMemberships(): Promise<CustomerMembership[]>;
  getExpiringMemberships(daysBeforeExpiration: number): Promise<CustomerMembership[]>;
  createMembershipReminder(reminderData: InsertMembershipReminder): Promise<MembershipReminder>;
  markReminderSent(reminderId: number): Promise<boolean>;
  processAutomaticReminders(): Promise<void>;

  // Membership Settings
  getMembershipSettings(): Promise<MembershipSettings | undefined>;
  updateMembershipSettings(settingsData: InsertMembershipSettings): Promise<MembershipSettings>;
  recalculateAllMembershipLevels(): Promise<void>;

  // Reward Points Settings
  getRewardPointsSettings(): Promise<RewardPointsSettings[]>;
  createRewardPointsSettings(data: InsertRewardPointsSettings): Promise<RewardPointsSettings>;
  updateRewardPointsSettings(id: number, data: Partial<InsertRewardPointsSettings>): Promise<RewardPointsSettings | undefined>;

  // Menus
  getMenus(): Promise<Menu[]>;
  getMenu(id: number): Promise<Menu | undefined>;
  createMenu(menuData: InsertMenu): Promise<Menu>;
  updateMenu(id: number, menuData: Partial<InsertMenu>): Promise<Menu | undefined>;
  deleteMenu(id: number): Promise<boolean>;

  // Menu Items
  getMenuItems(menuId: number): Promise<MenuItem[]>;
  createMenuItem(itemData: InsertMenuItem): Promise<MenuItem>;
  updateMenuItem(id: number, itemData: Partial<InsertMenuItem>): Promise<MenuItem | undefined>;
  deleteMenuItem(id: number): Promise<boolean>;

  // Markets
  getMarkets(): Promise<Market[]>;
  getMarket(id: number): Promise<Market | null>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: number, market: Partial<InsertMarket>): Promise<Market>;
  deleteMarket(id: number): Promise<void>;

  // Push Notifications
  getPushNotifications(): Promise<PushNotification[]>;
  getPushNotification(id: number): Promise<PushNotification | undefined>;
  createPushNotification(notification: InsertPushNotification): Promise<PushNotification>;
  updatePushNotification(id: number, notification: Partial<InsertPushNotification>): Promise<PushNotification | undefined>;
  deletePushNotification(id: number): Promise<boolean>;

  // Fulfillment Batches
  getFulfillmentBatches(orderId: number): Promise<FulfillmentBatch[]>;
  getFulfillmentBatch(id: number): Promise<FulfillmentBatch | undefined>;
  createFulfillmentBatch(batchData: InsertFulfillmentBatch): Promise<FulfillmentBatch>;
  updateFulfillmentBatch(id: number, batchData: Partial<InsertFulfillmentBatch>): Promise<FulfillmentBatch | undefined>;
  deleteFulfillmentBatch(id: number): Promise<boolean>;
  
  // Fulfillment Batch Items
  getFulfillmentBatchItems(batchId: number): Promise<FulfillmentBatchItem[]>;
  createFulfillmentBatchItem(itemData: InsertFulfillmentBatchItem): Promise<FulfillmentBatchItem>;
  getNextBatchIdentifier(orderId: number): Promise<string>;

  // Referral System
  getReferralCodes(): Promise<ReferralCode[]>;
  getReferralCode(id: number): Promise<ReferralCode | undefined>;
  getReferralCodeByCode(code: string): Promise<ReferralCode | undefined>;
  getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | undefined>;
  createReferralCode(codeData: InsertReferralCode): Promise<ReferralCode>;
  updateReferralCode(id: number, codeData: Partial<InsertReferralCode>): Promise<ReferralCode | undefined>;
  deleteReferralCode(id: number): Promise<boolean>;
  
  getReferrals(): Promise<Referral[]>;
  getReferral(id: number): Promise<Referral | undefined>;
  getReferralsByReferrer(referrerId: string): Promise<Referral[]>;
  getReferralsByReferred(referredId: string): Promise<Referral[]>;
  createReferral(referralData: InsertReferral): Promise<Referral>;
  updateReferral(id: number, referralData: Partial<InsertReferral>): Promise<Referral | undefined>;
  deleteReferral(id: number): Promise<boolean>;
  
  getReferralSettings(): Promise<ReferralSettings | undefined>;
  updateReferralSettings(settingsData: Partial<InsertReferralSettings>): Promise<ReferralSettings | undefined>;
  generateReferralCode(customerId: string): Promise<string>;

  // System Settings
  getSystemSettings(): Promise<SystemSettings | undefined>;
  updateSystemSettings(settingsData: Partial<InsertSystemSettings>): Promise<SystemSettings | undefined>;

  // Stripe Settings
  getStripeSettings(): Promise<StripeSettings | undefined>;
  updateStripeSettings(settingsData: Partial<InsertStripeSettings>): Promise<StripeSettings | undefined>;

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
  private profiles: Map<string, Profile> = new Map();
  private customers: Map<number, Customer> = new Map();
  private fcmTokens: Map<number, FcmToken> = new Map();
  private products: Map<number, Product> = new Map();
  private categories: Map<number, Category> = new Map();
  private shippingMethods: Map<number, ShippingMethod> = new Map();
  private paymentMethods: Map<number, PaymentMethod> = new Map();
  private orders: Map<number, Order> = new Map();
  private orderItems: Map<number, OrderItem> = new Map();
  private activities: Map<number, Activity> = new Map();
  private tags: Map<number, Tag> = new Map();
  private customerTags: Map<number, CustomerTag> = new Map();
  private bannerSlides: Map<number, BannerSlide> = new Map();

  private profileCurrentId = 1;
  private customerCurrentId = 1;
  private fcmTokenCurrentId = 1;
  private productCurrentId = 1;
  private categoryCurrentId = 1;
  private shippingMethodCurrentId = 1;
  private paymentMethodCurrentId = 1;
  private orderCurrentId = 1;
  private orderItemCurrentId = 1;
  private activityCurrentId = 1;
  private tagCurrentId = 1;
  private customerTagCurrentId = 1;
  private bannerSlideCurrentId = 1;

  private idCounters = {
    bannerSlides: 0
  };

  constructor() {
    // Initialize with some sample data for development
    this.initSampleData();
  }

  private initSampleData() {
    // Add admin user
    // Sample users will be created through Supabase Auth registration
    // No hardcoded users in storage initialization
    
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

    // Add sample orders with fulfillment status
    this.createOrder({
      customerId: customer1.id,
      orderNumber: "ORD-001",
      status: "completed",
      fulfillmentStatus: "fulfilled",
      totalAmount: 59.97,
      shippingMethodId: this.shippingMethods.get(1)!.id,
      paymentMethodId: this.paymentMethods.get(1)!.id,
      shippingAddress: {
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipCode: "10001",
        country: "USA"
      },
      billingAddress: {
        street: "123 Main St",
        city: "New York", 
        state: "NY",
        zipCode: "10001",
        country: "USA"
      }
    });

    this.createOrder({
      customerId: customer2.id,
      orderNumber: "ORD-002",
      status: "processing",
      fulfillmentStatus: "partially_fulfilled",
      totalAmount: 149.98,
      shippingMethodId: this.shippingMethods.get(1)!.id,
      paymentMethodId: this.paymentMethods.get(1)!.id,
      shippingAddress: {
        street: "456 Oak Ave",
        city: "Los Angeles",
        state: "CA",
        zipCode: "90001",
        country: "USA"
      },
      billingAddress: {
        street: "456 Oak Ave",
        city: "Los Angeles",
        state: "CA", 
        zipCode: "90001",
        country: "USA"
      }
    });

    this.createOrder({
      customerId: customer1.id,
      orderNumber: "ORD-003",
      status: "pending",
      fulfillmentStatus: "unfulfilled",
      totalAmount: 79.99,
      shippingMethodId: this.shippingMethods.get(2)!.id,
      paymentMethodId: this.paymentMethods.get(2)!.id,
      shippingAddress: {
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipCode: "10001",
        country: "USA"
      },
      billingAddress: {
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipCode: "10001", 
        country: "USA"
      }
    });

    // Add sample activities
    this.createActivity({
      type: "product_created",
      description: "Initial product catalog setup completed",
      entityId: null,
      entityType: "system",
      metadata: { productCount: this.products.size }
    });
  }

  // Profiles (Supabase Auth users)
  async getProfiles(): Promise<Profile[]> {
    return await db.select().from(profiles);
  }

  async getProfile(id: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile || undefined;
  }

  async getProfileByEmail(email: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.email, email));
    return profile || undefined;
  }

  async createProfile(profileData: InsertProfile & { id: string }): Promise<Profile> {
    const [profile] = await db.insert(profiles).values(profileData).returning();
    return profile;
  }

  async updateProfile(id: string, profileData: Partial<InsertProfile>): Promise<Profile | undefined> {
    const [profile] = await db
      .update(profiles)
      .set({ ...profileData, updatedAt: new Date() })
      .where(eq(profiles.id, id))
      .returning();
    return profile || undefined;
  }

  async deleteProfile(id: string): Promise<boolean> {
    const result = await db.delete(profiles).where(eq(profiles.id, id));
    return result.rowCount > 0;
  }

  async upsertProfile(profileData: InsertProfile & { id: string }): Promise<Profile> {
    const [profile] = await db
      .insert(profiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: profiles.id,
        set: {
          ...profileData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  // User management methods (backward compatibility aliases)
  async getUsers(): Promise<Profile[]> {
    try {
      console.log('getUsers: Calling getProfiles...');
      const profiles = await this.getProfiles();
      console.log('getUsers: Got profiles:', profiles.length);
      return profiles;
    } catch (error) {
      console.error('getUsers error:', error);
      throw error;
    }
  }

  async getUser(id: string): Promise<Profile | undefined> {
    return this.getProfile(id);
  }

  async getUserByUsername(username: string): Promise<Profile | undefined> {
    // Search by email since we don't have username field
    return this.getProfileByEmail(username);
  }

  async getUserByEmail(email: string): Promise<Profile | undefined> {
    return this.getProfileByEmail(email);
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

  async createCustomerWithId(id: string, customerData: InsertCustomer): Promise<Customer> {
    // For MemStorage, convert string ID to number for consistency
    const numericId = parseInt(id.replace(/\D/g, '')) || this.customerCurrentId++;
    const now = new Date();
    const customer: Customer = { ...customerData, id: numericId, createdAt: now };
    this.customers.set(numericId, customer);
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

  async authenticateCustomer(email: string, password: string): Promise<Customer | undefined> {
    const customer = Array.from(this.customers.values()).find(c => 
      c.email === email && c.password === password
    );
    return customer;
  }

  async getCustomerRewardPoints(customerId: string): Promise<any> {
    // Mock implementation for MemStorage
    return {
      totalPoints: 0,
      pointsExpiringSoon: 0,
      pointsHistory: [],
      nextExpiryDate: null,
      settings: {
        earnRate: "Spend HK$1 = 1 point",
        redeemRate: "100 points = HK$1 discount",
        minimumRedemption: 100,
        pointsExpiry: "365 days"
      }
    };
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    // Find customer by string ID
    return Array.from(this.customers.values()).find(c => c.id.toString() === id);
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    return Array.from(this.customers.values()).find(c => c.email === email);
  }

  // FCM Tokens
  async getFcmTokensByUserId(userId: string): Promise<FcmToken[]> {
    return Array.from(this.fcmTokens.values()).filter(token => 
      token.userId === userId && token.isActive
    );
  }

  async getFcmToken(id: number): Promise<FcmToken | undefined> {
    return this.fcmTokens.get(id);
  }

  async getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmToken | undefined> {
    return Array.from(this.fcmTokens.values()).find(token => 
      token.userId === userId && token.deviceId === deviceId
    );
  }

  async createFcmToken(tokenData: InsertFcmToken): Promise<FcmToken> {
    // Check if token already exists
    const existingToken = Array.from(this.fcmTokens.values()).find(t => t.token === tokenData.token);
    
    if (existingToken) {
      // Update existing token
      const updatedToken: FcmToken = {
        ...existingToken,
        ...tokenData,
        isActive: true,
        lastUsed: new Date()
      };
      this.fcmTokens.set(existingToken.id, updatedToken);
      return updatedToken;
    } else {
      // Create new token
      const id = this.fcmTokenCurrentId++;
      const now = new Date();
      const token: FcmToken = {
        ...tokenData,
        id,
        createdAt: now,
        lastUsed: now
      };
      this.fcmTokens.set(id, token);
      return token;
    }
  }

  async updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmToken | undefined> {
    const token = this.fcmTokens.get(id);
    if (!token) return undefined;

    const updatedToken = { ...token, ...tokenData };
    this.fcmTokens.set(id, updatedToken);
    return updatedToken;
  }

  async deleteFcmToken(id: number): Promise<boolean> {
    return this.fcmTokens.delete(id);
  }

  async deleteFcmTokenByToken(token: string): Promise<boolean> {
    const fcmToken = Array.from(this.fcmTokens.values()).find(t => t.token === token);
    if (fcmToken) {
      return this.fcmTokens.delete(fcmToken.id);
    }
    return false;
  }

  async updateFcmTokenLastUsed(token: string): Promise<boolean> {
    const fcmToken = Array.from(this.fcmTokens.values()).find(t => t.token === token);
    if (fcmToken) {
      const updatedToken = { ...fcmToken, lastUsed: new Date() };
      this.fcmTokens.set(fcmToken.id, updatedToken);
      return true;
    }
    return false;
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

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    // Get collection name by ID
    const collection = this.collections.get(collectionId);
    if (!collection) {
      return [];
    }

    // Filter products that have this collection name
    return Array.from(this.products.values()).filter(product => 
      product.collections && product.collections.includes(collection.name)
    );
  }

  async getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page, limit, search, category, brand, collection, sortBy, sortOrder } = params;
    
    // Start with all products
    let filteredProducts = Array.from(this.products.values()).filter(p => p.isActive !== false);

    // Apply search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(searchLower) ||
        (product.description && product.description.toLowerCase().includes(searchLower)) ||
        product.sku.toLowerCase().includes(searchLower) ||
        (product.vendor && product.vendor.toLowerCase().includes(searchLower)) ||
        (product.type && product.type.toLowerCase().includes(searchLower))
      );
    }

    // Apply category filter
    if (category) {
      filteredProducts = filteredProducts.filter(product => 
        product.category === category
      );
    }

    // Apply brand filter (vendor field)
    if (brand) {
      filteredProducts = filteredProducts.filter(product => 
        product.vendor === brand
      );
    }

    // Apply collection filter
    if (collection) {
      filteredProducts = filteredProducts.filter(product => 
        product.collections && product.collections.includes(collection)
      );
    }

    // Apply sorting
    const validSortFields = ['name', 'price', 'createdAt', 'stockQuantity', 'category', 'vendor'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    
    filteredProducts.sort((a, b) => {
      const aVal = a[sortField as keyof Product] || '';
      const bVal = b[sortField as keyof Product] || '';
      
      if (sortOrder === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    });

    // Calculate pagination
    const total = filteredProducts.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paginatedProducts = filteredProducts.slice(offset, offset + limit);

    return {
      products: paginatedProducts,
      total,
      page,
      limit,
      totalPages
    };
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

  // Banner Slides
  async getBannerSlides(): Promise<BannerSlide[]> {
    return Array.from(this.bannerSlides.values())
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getBannerSlide(id: number): Promise<BannerSlide | undefined> {
    return this.bannerSlides.get(id);
  }

  async createBannerSlide(bannerSlideData: InsertBannerSlide): Promise<BannerSlide> {
    const id = ++this.idCounters.bannerSlides;
    const bannerSlide = {
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...bannerSlideData,
    };
    this.bannerSlides.set(id, bannerSlide);
    return bannerSlide;
  }

  async updateBannerSlide(id: number, bannerSlideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined> {
    const bannerSlide = this.bannerSlides.get(id);
    if (!bannerSlide) return undefined;
    
    const updatedBannerSlide = {
      ...bannerSlide,
      ...bannerSlideData,
      updatedAt: new Date(),
    };
    this.bannerSlides.set(id, updatedBannerSlide);
    return updatedBannerSlide;
  }

  async deleteBannerSlide(id: number): Promise<boolean> {
    return this.bannerSlides.delete(id);
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  // Profiles (Supabase Auth integration)
  async getProfiles(): Promise<Profile[]> {
    return await db.select().from(profiles);
  }

  async getProfile(id: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile || undefined;
  }

  async getProfileByEmail(email: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.email, email));
    return profile || undefined;
  }

  async createProfile(profileData: InsertProfile & { id: string }): Promise<Profile> {
    const [profile] = await db.insert(profiles).values({
      ...profileData,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return profile;
  }

  async upsertProfile(profileData: InsertProfile & { id: string }): Promise<Profile> {
    const [profile] = await db
      .insert(profiles)
      .values({
        ...profileData,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: profiles.id,
        set: {
          ...profileData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  async deleteProfile(id: string): Promise<boolean> {
    const result = await db.delete(profiles).where(eq(profiles.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async createUser(userData: InsertUser): Promise<User> {
    // Generate unique ID and hash password
    const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    // Remove confirmPassword field and prepare data
    const { confirmPassword, ...userDataToInsert } = userData;
    const userToCreate = {
      ...userDataToInsert,
      id,
      password: hashedPassword,
      isActive: userData.isActive ?? true,
    };

    const [user] = await db.insert(users).values(userToCreate).returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return result.rowCount > 0;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers);
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer || undefined;
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer || undefined;
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.email, email));
    return customer || undefined;
  }

  async createCustomer(customerData: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(customerData).returning();
    return customer;
  }

  async createCustomerWithId(id: string, customerData: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values({ id, ...customerData }).returning();
    return customer;
  }

  async updateCustomer(id: number, customerData: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [customer] = await db
      .update(customers)
      .set(customerData)
      .where(eq(customers.id, id))
      .returning();
    return customer || undefined;
  }

  async deleteCustomer(id: number): Promise<boolean> {
    const result = await db.delete(customers).where(eq(customers.id, id));
    return result.rowCount > 0;
  }

  async authenticateCustomer(email: string, password: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.email, email), eq(customers.password, password)));
    return customer || undefined;
  }

  async getCustomerRewardPoints(customerId: string): Promise<any> {
    // Get reward points settings
    const rewardSettings = await db.select().from(rewardPointsSettings).where(eq(rewardPointsSettings.isActive, true));
    const settings = rewardSettings[0];
    
    if (!settings) {
      return {
        totalPoints: 0,
        pointsExpiringSoon: 0,
        pointsHistory: [],
        nextExpiryDate: null
      };
    }
    
    // Get customer orders to calculate earned points
    const customerOrders = await db.select().from(orders).where(eq(orders.customerId, customerId));
    
    // Calculate actual earned points based on orders and settings
    const calculatedPoints = [];
    let totalEarnedPoints = 0;
    
    for (const order of customerOrders) {
      // Calculate points based on order total and reward settings
      const pointsEarned = Math.floor((order.totalAmount / settings.earnRateAmount) * settings.earnRatePoints);
      
      if (pointsEarned > 0) {
        const earnedDate = order.createdAt || new Date();
        let expiryDate = null;
        
        // Calculate expiry date if points expire
        if (settings.pointsExpiry) {
          expiryDate = new Date(earnedDate);
          expiryDate.setDate(expiryDate.getDate() + settings.pointsExpiry);
        }
        
        calculatedPoints.push({
          id: `order-${order.id}`,
          customer_id: customerId,
          points: pointsEarned,
          earned_from_order_id: order.orderNumber,
          earned_date: earnedDate,
          expiry_date: expiryDate,
          is_active: true,
          description: `Earned from order #${order.orderNumber}`,
          created_at: earnedDate
        });
        
        totalEarnedPoints += pointsEarned;
      }
    }
    
    // Calculate points expiring soon (next 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const pointsExpiringSoon = calculatedPoints
      .filter(point => point.expiry_date && new Date(point.expiry_date) <= thirtyDaysFromNow)
      .reduce((sum, point) => sum + point.points, 0);

    // Find next expiry date
    const nextExpiryDate = calculatedPoints
      .filter(point => point.expiry_date)
      .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime())[0]?.expiry_date;

    return {
      totalPoints: totalEarnedPoints,
      pointsExpiringSoon,
      pointsHistory: calculatedPoints.sort((a, b) => new Date(b.earned_date).getTime() - new Date(a.earned_date).getTime()),
      nextExpiryDate,
      settings: {
        earnRate: `Spend HK$${settings.earnRateAmount} = ${settings.earnRatePoints} point${settings.earnRatePoints === 1 ? '' : 's'}`,
        redeemRate: `${settings.redeemRatePoints} points = HK$${settings.redeemRateAmount} discount`,
        minimumRedemption: settings.minimumRedemption,
        pointsExpiry: settings.pointsExpiry ? `${settings.pointsExpiry} days` : 'Never'
      }
    };
  }

  // FCM Tokens
  async getFcmTokensByUserId(userId: string): Promise<FcmToken[]> {
    return await db.select().from(fcmTokens).where(and(
      eq(fcmTokens.userId, userId),
      eq(fcmTokens.isActive, true)
    ));
  }

  async getFcmToken(id: number): Promise<FcmToken | undefined> {
    const [token] = await db.select().from(fcmTokens).where(eq(fcmTokens.id, id));
    return token || undefined;
  }

  async getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmToken | undefined> {
    const [token] = await db.select().from(fcmTokens).where(
      and(eq(fcmTokens.userId, userId), eq(fcmTokens.deviceId, deviceId))
    );
    return token || undefined;
  }

  async createFcmToken(tokenData: InsertFcmToken): Promise<FcmToken> {
    // Check if token already exists and update it instead
    const [existingToken] = await db
      .select()
      .from(fcmTokens)
      .where(eq(fcmTokens.token, tokenData.token));

    if (existingToken) {
      // Update existing token with new data
      const [updatedToken] = await db
        .update(fcmTokens)
        .set({ 
          ...tokenData,
          isActive: true,
          lastUsed: new Date()
        })
        .where(eq(fcmTokens.token, tokenData.token))
        .returning();
      return updatedToken;
    } else {
      // Create new token
      const [token] = await db.insert(fcmTokens).values(tokenData).returning();
      return token;
    }
  }

  async updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmToken | undefined> {
    const [token] = await db
      .update(fcmTokens)
      .set(tokenData)
      .where(eq(fcmTokens.id, id))
      .returning();
    return token || undefined;
  }

  async deleteFcmToken(id: number): Promise<boolean> {
    const result = await db.delete(fcmTokens).where(eq(fcmTokens.id, id));
    return result.rowCount > 0;
  }

  async deleteFcmTokenByToken(token: string): Promise<boolean> {
    const result = await db.delete(fcmTokens).where(eq(fcmTokens.token, token));
    return result.rowCount > 0;
  }

  async updateFcmTokenLastUsed(token: string): Promise<boolean> {
    const result = await db
      .update(fcmTokens)
      .set({ lastUsed: new Date() })
      .where(eq(fcmTokens.token, token));
    return result.rowCount > 0;
  }

  // Shopping Cart
  async getCartItems(customerId: string): Promise<CartItem[]> {
    return await db.select().from(cartItems).where(eq(cartItems.customerId, customerId));
  }

  async addToCart(cartItemData: InsertCartItem): Promise<CartItem> {
    const [existingItem] = await db
      .select()
      .from(cartItems)
      .where(and(
        eq(cartItems.customerId, cartItemData.customerId),
        eq(cartItems.productId, cartItemData.productId)
      ));

    if (existingItem) {
      const [updatedItem] = await db
        .update(cartItems)
        .set({ quantity: existingItem.quantity + cartItemData.quantity })
        .where(eq(cartItems.id, existingItem.id))
        .returning();
      return updatedItem;
    } else {
      const [cartItem] = await db.insert(cartItems).values(cartItemData).returning();
      return cartItem;
    }
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem | undefined> {
    const [cartItem] = await db
      .update(cartItems)
      .set({ quantity })
      .where(eq(cartItems.id, id))
      .returning();
    return cartItem || undefined;
  }

  async removeFromCart(id: number): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.id, id));
    return result.rowCount > 0;
  }

  async clearCart(customerId: string): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.customerId, customerId));
    return result.rowCount >= 0;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.isActive, true));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    try {
      // First get the collection name by ID
      const [collection] = await db.select().from(collections).where(eq(collections.id, collectionId));
      if (!collection) {
        return [];
      }

      // Then find products that have this collection name in their collections field
      const productList = await db.select().from(products).where(and(
        eq(products.isActive, true),
        isNotNull(products.collections)
      ));
      
      return productList.filter(product => {
        if (!product.collections) return false;
        // Handle both string and array formats
        if (typeof product.collections === 'string') {
          return product.collections.includes(collection.name);
        }
        if (Array.isArray(product.collections)) {
          return product.collections.includes(collection.name);
        }
        return false;
      });
    } catch (error) {
      console.error('Error in getProductsByCollection:', error);
      return [];
    }
  }

  async getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const { page, limit, search, category, brand, collection, sortBy, sortOrder } = params;
      const offset = (page - 1) * limit;

      // Start building the query
      let query = db.select().from(products);
      let countQuery = db.select({ count: sql`count(*)` }).from(products);

      // Build WHERE conditions
      const conditions = [eq(products.isActive, true)];

      // Search in name, description, sku, vendor, type
      if (search) {
        const searchTerm = `%${search}%`;
        conditions.push(
          sql`(
            ${products.name} ILIKE ${searchTerm} OR 
            ${products.description} ILIKE ${searchTerm} OR 
            ${products.sku} ILIKE ${searchTerm} OR 
            ${products.vendor} ILIKE ${searchTerm} OR 
            ${products.type} ILIKE ${searchTerm}
          )`
        );
      }

      // Filter by category
      if (category) {
        conditions.push(eq(products.category, category));
      }

      // Filter by brand (vendor field)
      if (brand) {
        conditions.push(eq(products.vendor, brand));
      }

      // Filter by collection (collections field contains the collection name)
      if (collection) {
        conditions.push(sql`${products.collections} ILIKE ${'%' + collection + '%'}`);
      }

      // Apply WHERE conditions
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
        countQuery = countQuery.where(and(...conditions));
      }

      // Apply sorting
      const validSortFields = ['name', 'price', 'createdAt', 'stockQuantity', 'category', 'vendor'];
      const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
      
      if (sortOrder === 'asc') {
        query = query.orderBy(sql`${products[sortField as keyof typeof products]} ASC`);
      } else {
        query = query.orderBy(sql`${products[sortField as keyof typeof products]} DESC`);
      }

      // Apply pagination
      query = query.limit(limit).offset(offset);

      // Execute queries
      const [productsResult, [countResult]] = await Promise.all([
        query.execute(),
        countQuery.execute()
      ]);

      const total = parseInt(countResult.count as string);
      const totalPages = Math.ceil(total / limit);

      return {
        products: productsResult,
        total,
        page,
        limit,
        totalPages
      };
    } catch (error) {
      console.error('Error in getProductsWithPagination:', error);
      return {
        products: [],
        total: 0,
        page: params.page,
        limit: params.limit,
        totalPages: 0
      };
    }
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(productData).returning();
    return product;
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    const [product] = await db
      .update(products)
      .set(productData)
      .where(eq(products.id, id))
      .returning();
    return product || undefined;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return result.rowCount > 0;
  }

  // Categories with image support
  async getCategories(): Promise<Category[]> {
    const result = await pool.query(`
      SELECT id, name, description, is_active as "isActive", parent_id as "parentId", image_url as "imageUrl", created_at as "createdAt"
      FROM categories 
      ORDER BY name
    `);
    return result.rows;
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const result = await pool.query(`
      SELECT id, name, description, is_active as "isActive", parent_id as "parentId", image_url as "imageUrl", created_at as "createdAt"
      FROM categories 
      WHERE id = $1
    `, [id]);
    return result.rows[0] || undefined;
  }

  async createCategory(categoryData: InsertCategory): Promise<Category> {
    console.log("Creating category with data:", categoryData);
    
    const result = await pool.query(`
      INSERT INTO categories (name, description, is_active, parent_id, image_url, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING id, name, description, is_active as "isActive", parent_id as "parentId", image_url as "imageUrl", created_at as "createdAt"
    `, [
      categoryData.name,
      categoryData.description || null,
      categoryData.isActive ?? true,
      categoryData.parentId || null,
      categoryData.imageUrl || null
    ]);
    
    const category = result.rows[0];
    console.log("Category created:", category);
    return category;
  }

  async updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (categoryData.name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(categoryData.name);
    }
    if (categoryData.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(categoryData.description);
    }
    if (categoryData.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(categoryData.isActive);
    }
    if (categoryData.parentId !== undefined) {
      updates.push(`parent_id = $${paramIndex++}`);
      values.push(categoryData.parentId);
    }
    if (categoryData.imageUrl !== undefined) {
      updates.push(`image_url = $${paramIndex++}`);
      values.push(categoryData.imageUrl);
    }

    if (updates.length === 0) return undefined;

    values.push(id);
    const result = await pool.query(`
      UPDATE categories 
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, name, description, is_active as "isActive", parent_id as "parentId", image_url as "imageUrl", created_at as "createdAt"
    `, values);
    
    return result.rows[0] || undefined;
  }

  async deleteCategory(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  // Brands
  async getBrands(): Promise<Brand[]> {
    return await db.select().from(brands);
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.id, id));
    return brand || undefined;
  }

  async createBrand(brandData: InsertBrand): Promise<Brand> {
    const [brand] = await db.insert(brands).values(brandData).returning();
    return brand;
  }

  async updateBrand(id: number, brandData: Partial<InsertBrand>): Promise<Brand | undefined> {
    const [brand] = await db
      .update(brands)
      .set(brandData)
      .where(eq(brands.id, id))
      .returning();
    return brand || undefined;
  }

  async deleteBrand(id: number): Promise<boolean> {
    const result = await db.delete(brands).where(eq(brands.id, id));
    return result.rowCount > 0;
  }

  // Collections
  async getCollections(): Promise<Collection[]> {
    return await db.select().from(collections);
  }

  async getCollection(id: number): Promise<Collection | undefined> {
    const [collection] = await db.select().from(collections).where(eq(collections.id, id));
    return collection || undefined;
  }

  async createCollection(collectionData: InsertCollection): Promise<Collection> {
    const [collection] = await db.insert(collections).values(collectionData).returning();
    return collection;
  }

  async updateCollection(id: number, collectionData: Partial<InsertCollection>): Promise<Collection | undefined> {
    const [collection] = await db
      .update(collections)
      .set({ ...collectionData, updatedAt: new Date() })
      .where(eq(collections.id, id))
      .returning();
    return collection || undefined;
  }

  async deleteCollection(id: number): Promise<boolean> {
    const result = await db.delete(collections).where(eq(collections.id, id));
    return result.rowCount > 0;
  }

  async getProductsInCollection(collectionId: number): Promise<Product[]> {
    return this.getProductsByCollection(collectionId);
  }

  async removeCollectionFromProducts(collectionName: string): Promise<void> {
    // Get all products that have this collection
    const allProducts = await db.select().from(products);
    
    for (const product of allProducts) {
      if (product.collections && typeof product.collections === 'string' && product.collections.includes(collectionName)) {
        // Remove the collection from the product's collections string
        const updatedCollections = product.collections
          .split(',')
          .map(c => c.trim())
          .filter(c => c !== collectionName)
          .join(',');
        
        await db.update(products)
          .set({ 
            collections: updatedCollections || null,
            updatedAt: new Date() 
          })
          .where(eq(products.id, product.id));
      }
    }
  }

  // Shipping Zones
  async getShippingZones(): Promise<ShippingZone[]> {
    return await db.select().from(shippingZones).orderBy(shippingZones.name);
  }

  async getShippingZone(id: number): Promise<ShippingZone | undefined> {
    const [zone] = await db.select().from(shippingZones).where(eq(shippingZones.id, id));
    return zone || undefined;
  }

  async createShippingZone(zoneData: InsertShippingZone): Promise<ShippingZone> {
    const [zone] = await db.insert(shippingZones).values(zoneData).returning();
    return zone;
  }

  async updateShippingZone(id: number, zoneData: Partial<InsertShippingZone>): Promise<ShippingZone | undefined> {
    const [zone] = await db
      .update(shippingZones)
      .set(zoneData)
      .where(eq(shippingZones.id, id))
      .returning();
    return zone || undefined;
  }

  async deleteShippingZone(id: number): Promise<boolean> {
    const result = await db.delete(shippingZones).where(eq(shippingZones.id, id));
    return result.rowCount > 0;
  }

  // Shipping Regions
  async getShippingRegions(zoneId?: number): Promise<ShippingRegion[]> {
    if (zoneId) {
      return await db.select().from(shippingRegions).where(eq(shippingRegions.zoneId, zoneId)).orderBy(shippingRegions.name);
    }
    return await db.select().from(shippingRegions).orderBy(shippingRegions.name);
  }

  async getShippingRegion(id: number): Promise<ShippingRegion | undefined> {
    const [region] = await db.select().from(shippingRegions).where(eq(shippingRegions.id, id));
    return region || undefined;
  }

  async createShippingRegion(regionData: InsertShippingRegion): Promise<ShippingRegion> {
    const [region] = await db.insert(shippingRegions).values(regionData).returning();
    return region;
  }

  async updateShippingRegion(id: number, regionData: Partial<InsertShippingRegion>): Promise<ShippingRegion | undefined> {
    const [region] = await db
      .update(shippingRegions)
      .set(regionData)
      .where(eq(shippingRegions.id, id))
      .returning();
    return region || undefined;
  }

  async deleteShippingRegion(id: number): Promise<boolean> {
    const result = await db.delete(shippingRegions).where(eq(shippingRegions.id, id));
    return result.rowCount > 0;
  }

  // Shipping Methods
  async getShippingMethods(zoneId?: number): Promise<ShippingMethod[]> {
    if (zoneId) {
      return await db.select().from(shippingMethods).where(eq(shippingMethods.zoneId, zoneId)).orderBy(shippingMethods.name);
    }
    return await db.select().from(shippingMethods).where(eq(shippingMethods.isActive, true)).orderBy(shippingMethods.name);
  }

  async getShippingMethod(id: number): Promise<ShippingMethod | undefined> {
    const [method] = await db.select().from(shippingMethods).where(eq(shippingMethods.id, id));
    return method || undefined;
  }

  async createShippingMethod(methodData: InsertShippingMethod): Promise<ShippingMethod> {
    const [method] = await db.insert(shippingMethods).values(methodData).returning();
    return method;
  }

  async updateShippingMethod(id: number, methodData: Partial<InsertShippingMethod>): Promise<ShippingMethod | undefined> {
    const [method] = await db
      .update(shippingMethods)
      .set(methodData)
      .where(eq(shippingMethods.id, id))
      .returning();
    return method || undefined;
  }

  async deleteShippingMethod(id: number): Promise<boolean> {
    const result = await db.delete(shippingMethods).where(eq(shippingMethods.id, id));
    return result.rowCount > 0;
  }

  // Payment Methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return await db.select().from(paymentMethods).where(eq(paymentMethods.isActive, true));
  }

  async getPaymentMethod(id: number): Promise<PaymentMethod | undefined> {
    const [method] = await db.select().from(paymentMethods).where(eq(paymentMethods.id, id));
    return method || undefined;
  }

  async createPaymentMethod(methodData: InsertPaymentMethod): Promise<PaymentMethod> {
    const [method] = await db.insert(paymentMethods).values(methodData).returning();
    return method;
  }

  async updatePaymentMethod(id: number, methodData: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined> {
    const [method] = await db
      .update(paymentMethods)
      .set(methodData)
      .where(eq(paymentMethods.id, id))
      .returning();
    return method || undefined;
  }

  async deletePaymentMethod(id: number): Promise<boolean> {
    const result = await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
    return result.rowCount > 0;
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    return await db.select().from(orders);
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.customerId, customerId));
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set(orderData)
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  async deleteOrder(id: number): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id));
    return result.rowCount > 0;
  }

  // Order Items
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async getOrderItem(id: number): Promise<OrderItem | undefined> {
    const [item] = await db.select().from(orderItems).where(eq(orderItems.id, id));
    return item || undefined;
  }

  async createOrderItem(itemData: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db.insert(orderItems).values(itemData).returning();
    return item;
  }

  async updateOrderItem(id: number, itemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    const [item] = await db
      .update(orderItems)
      .set(itemData)
      .where(eq(orderItems.id, id))
      .returning();
    return item || undefined;
  }

  async updateOrderItemFulfillment(id: number, fulfillmentData: { fulfillmentStatus: string, trackingNumber?: string | null, shippingCarrier?: string | null, fulfilledQuantity?: number }): Promise<OrderItem | undefined> {
    const updateData: any = {
      fulfillmentStatus: fulfillmentData.fulfillmentStatus,
      trackingNumber: fulfillmentData.trackingNumber,
      shippingCarrier: fulfillmentData.shippingCarrier
    };
    
    if (fulfillmentData.fulfilledQuantity !== undefined) {
      updateData.fulfilledQuantity = fulfillmentData.fulfilledQuantity;
    }
    
    const [item] = await db
      .update(orderItems)
      .set(updateData)
      .where(eq(orderItems.id, id))
      .returning();
    return item || undefined;
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    const result = await db.delete(orderItems).where(eq(orderItems.id, id));
    return result.rowCount > 0;
  }

  // Activities
  async getActivities(limit = 10): Promise<Activity[]> {
    return await db.select().from(activities).limit(limit);
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values(activityData).returning();
    return activity;
  }

  // Dashboard Data
  async getDashboardStats(): Promise<DashboardStats> {
    const totalSales = await db.select().from(orders);
    const customersCount = await db.select().from(customers);
    const lowStockProducts = await db.select().from(products).where(eq(products.stockQuantity, 0));

    return {
      totalSales: totalSales.reduce((sum, order) => sum + order.totalAmount, 0),
      ordersCount: totalSales.length,
      customersCount: customersCount.length,
      lowStockCount: lowStockProducts.length,
    };
  }

  // Markets implementation
  async getMarkets(): Promise<Market[]> {
    const result = await db.select().from(markets);
    return result;
  }

  async getMarket(id: number): Promise<Market | undefined> {
    const result = await db.select().from(markets).where(eq(markets.id, id));
    return result[0] || undefined;
  }

  async createMarket(market: InsertMarket): Promise<Market> {
    const result = await db.insert(markets).values(market).returning();
    return result[0];
  }

  async updateMarket(id: number, market: Partial<InsertMarket>): Promise<Market> {
    const result = await db.update(markets)
      .set({
        ...market,
        updatedAt: new Date()
      })
      .where(eq(markets.id, id))
      .returning();
    if (!result[0]) {
      throw new Error("Market not found");
    }
    return result[0];
  }

  async deleteMarket(id: number): Promise<void> {
    await db.delete(markets).where(eq(markets.id, id));
  }

  // Market Shipping Methods
  async getMarketShippingMethods(marketId?: number): Promise<MarketShippingMethod[]> {
    if (marketId) {
      return await db.select().from(marketShippingMethods).where(eq(marketShippingMethods.marketId, marketId)).orderBy(marketShippingMethods.name);
    }
    return await db.select().from(marketShippingMethods).orderBy(marketShippingMethods.name);
  }

  async getMarketShippingMethod(id: number): Promise<MarketShippingMethod | undefined> {
    const [method] = await db.select().from(marketShippingMethods).where(eq(marketShippingMethods.id, id));
    return method || undefined;
  }

  async createMarketShippingMethod(methodData: InsertMarketShippingMethod): Promise<MarketShippingMethod> {
    const [method] = await db.insert(marketShippingMethods).values(methodData).returning();
    return method;
  }

  async updateMarketShippingMethod(id: number, methodData: Partial<InsertMarketShippingMethod>): Promise<MarketShippingMethod | undefined> {
    const [method] = await db
      .update(marketShippingMethods)
      .set({ ...methodData, updatedAt: new Date() })
      .where(eq(marketShippingMethods.id, id))
      .returning();
    return method || undefined;
  }

  async deleteMarketShippingMethod(id: number): Promise<boolean> {
    const result = await db.delete(marketShippingMethods).where(eq(marketShippingMethods.id, id));
    return result.rowCount > 0;
  }

  async getRecentOrders(limit = 5): Promise<OrderWithCustomer[]> {
    const recentOrders = await db.select().from(orders).limit(limit);
    const ordersWithCustomers: OrderWithCustomer[] = [];

    for (const order of recentOrders) {
      const customer = await this.getCustomer(order.customerId);
      if (customer) {
        ordersWithCustomers.push({ ...order, customer });
      }
    }

    return ordersWithCustomers;
  }

  async getTopProducts(limit = 5): Promise<TopProduct[]> {
    const allOrderItems = await db.select().from(orderItems);
    const productSales = new Map<number, { totalSold: number; totalRevenue: number }>();

    for (const item of allOrderItems) {
      const existing = productSales.get(item.productId) || { totalSold: 0, totalRevenue: 0 };
      productSales.set(item.productId, {
        totalSold: existing.totalSold + item.quantity,
        totalRevenue: existing.totalRevenue + item.totalPrice,
      });
    }

    const topProducts: TopProduct[] = [];
    for (const [productId, sales] of productSales.entries()) {
      const product = await this.getProduct(productId);
      if (product) {
        topProducts.push({ ...product, ...sales });
      }
    }

    return topProducts.sort((a, b) => b.totalSold - a.totalSold).slice(0, limit);
  }

  async getLowStockProducts(limit = 5): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.stockQuantity, 0)).limit(limit);
  }

  // Tags
  async getTags(): Promise<Tag[]> {
    return Array.from(this.tags.values());
  }

  async getTag(id: number): Promise<Tag | undefined> {
    return this.tags.get(id);
  }

  async getTagByName(name: string): Promise<Tag | undefined> {
    return Array.from(this.tags.values()).find(tag => tag.name.toLowerCase() === name.toLowerCase());
  }

  async createTag(tagData: InsertTag): Promise<Tag> {
    const id = this.tagCurrentId++;
    const now = new Date();
    const tag: Tag = { 
      ...tagData, 
      id, 
      createdAt: now,
      color: tagData.color || "#3B82F6"
    };
    this.tags.set(id, tag);
    return tag;
  }

  async updateTag(id: number, tagData: Partial<InsertTag>): Promise<Tag | undefined> {
    const tag = this.tags.get(id);
    if (!tag) return undefined;

    const updatedTag = { ...tag, ...tagData };
    this.tags.set(id, updatedTag);
    return updatedTag;
  }

  async deleteTag(id: number): Promise<boolean> {
    // Also remove all customer-tag associations
    const customerTagsToRemove = Array.from(this.customerTags.values())
      .filter(ct => ct.tagId === id);
    
    customerTagsToRemove.forEach(ct => this.customerTags.delete(ct.id!));
    
    return this.tags.delete(id);
  }

  // Customer Tags
  async getCustomerTags(customerId: number): Promise<Tag[]> {
    const customerTagAssociations = Array.from(this.customerTags.values())
      .filter(ct => ct.customerId === customerId);
    
    const tags: Tag[] = [];
    for (const association of customerTagAssociations) {
      const tag = this.tags.get(association.tagId!);
      if (tag) {
        tags.push(tag);
      }
    }
    return tags;
  }

  async addTagToCustomer(customerId: number, tagId: number): Promise<CustomerTag> {
    // Check if association already exists
    const existing = Array.from(this.customerTags.values())
      .find(ct => ct.customerId === customerId && ct.tagId === tagId);
    
    if (existing) {
      return existing;
    }

    const id = this.customerTagCurrentId++;
    const now = new Date();
    const customerTag: CustomerTag = {
      id,
      customerId,
      tagId,
      createdAt: now
    };
    
    this.customerTags.set(id, customerTag);
    return customerTag;
  }

  async removeTagFromCustomer(customerId: number, tagId: number): Promise<boolean> {
    const association = Array.from(this.customerTags.values())
      .find(ct => ct.customerId === customerId && ct.tagId === tagId);
    
    if (association && association.id) {
      return this.customerTags.delete(association.id);
    }
    
    return false;
  }

  // Discounts
  async getDiscounts(): Promise<Discount[]> {
    return await db.select().from(discounts);
  }

  async getActiveAutomaticDiscounts(): Promise<Discount[]> {
    const now = new Date();
    return await db.select().from(discounts).where(
      and(
        eq(discounts.code, null), // Automatic discounts have no code
        eq(discounts.isActive, true), // Must be active
        or(
          isNull(discounts.startsAt), // No start date
          lte(discounts.startsAt, now) // Already started
        ),
        or(
          isNull(discounts.expiresAt), // No expiry date
          gt(discounts.expiresAt, now) // Not yet expired
        )
      )
    );
  }

  async getDiscount(id: number): Promise<Discount | undefined> {
    const [discount] = await db.select().from(discounts).where(eq(discounts.id, id));
    return discount || undefined;
  }

  async getDiscountByCode(code: string): Promise<Discount | undefined> {
    const [discount] = await db.select().from(discounts).where(eq(discounts.code, code));
    return discount || undefined;
  }

  async createDiscount(discountData: InsertDiscount): Promise<Discount> {
    const [discount] = await db.insert(discounts).values({
      ...discountData,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return discount;
  }

  async updateDiscount(id: number, discountData: Partial<InsertDiscount>): Promise<Discount | undefined> {
    const [discount] = await db.update(discounts)
      .set({
        ...discountData,
        updatedAt: new Date(),
      })
      .where(eq(discounts.id, id))
      .returning();
    return discount || undefined;
  }

  async deleteDiscount(id: number): Promise<boolean> {
    const result = await db.delete(discounts).where(eq(discounts.id, id));
    return (result.rowCount || 0) > 0;
  }

  async validateDiscountCode(code: string, customerId?: number, orderAmount?: number, cartItems?: any[]): Promise<{ valid: boolean; discount?: Discount; error?: string }> {
    const discount = await this.getDiscountByCode(code);
    
    if (!discount) {
      return { valid: false, error: "Discount code not found" };
    }

    if (!discount.isActive) {
      return { valid: false, error: "Discount code is not active" };
    }

    const now = new Date();
    
    if (discount.startsAt && now < discount.startsAt) {
      return { valid: false, error: "Discount code is not yet active" };
    }

    if (discount.expiresAt && now > discount.expiresAt) {
      return { valid: false, error: "Discount code has expired" };
    }

    if (discount.usageLimit && discount.usedCount && discount.usedCount >= discount.usageLimit) {
      return { valid: false, error: "Discount code usage limit reached" };
    }

    if (discount.minimumOrderAmount && orderAmount !== undefined && orderAmount < discount.minimumOrderAmount) {
      return { valid: false, error: `Minimum order amount of $${discount.minimumOrderAmount} required` };
    }

    // Check product eligibility if discount applies to specific products
    if (discount.appliesTo === "specific_products" && discount.eligibleProductIds && cartItems) {
      const eligibleProductIds = Array.isArray(discount.eligibleProductIds) 
        ? discount.eligibleProductIds 
        : JSON.parse(discount.eligibleProductIds as string);
      
      const hasEligibleProducts = cartItems.some(item => 
        eligibleProductIds.includes(item.productId)
      );
      
      if (!hasEligibleProducts) {
        return { valid: false, error: "This discount code doesn't apply to any items in your cart" };
      }
    }

    // Check collection eligibility if discount applies to specific collections
    if (discount.appliesTo === "specific_collections" && discount.eligibleCollectionIds && cartItems) {
      const eligibleCollectionIds = Array.isArray(discount.eligibleCollectionIds) 
        ? discount.eligibleCollectionIds 
        : JSON.parse(discount.eligibleCollectionIds as string);
      
      // Get products in cart and check if any belong to eligible collections
      const cartProductIds = cartItems.map(item => item.productId);
      const productsData = await db.select().from(products).where(inArray(products.id, cartProductIds));
      
      const hasEligibleProducts = productsData.some(product => 
        product.collectionIds && eligibleCollectionIds.some(collectionId => 
          Array.isArray(product.collectionIds) 
            ? product.collectionIds.includes(collectionId)
            : JSON.parse(product.collectionIds as string).includes(collectionId)
        )
      );
      
      if (!hasEligibleProducts) {
        return { valid: false, error: "This discount code doesn't apply to any items in your cart" };
      }
    }

    if (discount.isFirstTimeCustomerOnly && customerId) {
      // Check if customer has any previous orders
      const customerOrders = await db.select().from(orders).where(eq(orders.customerId, customerId));
      if (customerOrders.length > 0) {
        return { valid: false, error: "Discount code is only valid for first-time customers" };
      }
    }

    return { valid: true, discount };
  }

  // Banner Slides
  async getBannerSlides(): Promise<BannerSlide[]> {
    return await db.select().from(bannerSlides).orderBy(bannerSlides.sortOrder);
  }

  async getBannerSlide(id: number): Promise<BannerSlide | undefined> {
    const [slide] = await db.select().from(bannerSlides).where(eq(bannerSlides.id, id));
    return slide;
  }

  async createBannerSlide(slideData: InsertBannerSlide): Promise<BannerSlide> {
    const [slide] = await db.insert(bannerSlides).values(slideData).returning();
    return slide;
  }

  async updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined> {
    const [slide] = await db.update(bannerSlides)
      .set({ ...slideData, updatedAt: new Date() })
      .where(eq(bannerSlides.id, id))
      .returning();
    return slide;
  }

  async deleteBannerSlide(id: number): Promise<boolean> {
    const result = await db.delete(bannerSlides).where(eq(bannerSlides.id, id));
    return result.rowCount! > 0;
  }

  // Membership Levels
  async getMembershipLevels(): Promise<MembershipLevel[]> {
    return await db.select().from(membershipLevels)
      .where(eq(membershipLevels.isActive, true))
      .orderBy(membershipLevels.sortOrder, membershipLevels.minSpendAmount);
  }

  async getMembershipLevel(id: number): Promise<MembershipLevel | undefined> {
    const [level] = await db.select().from(membershipLevels).where(eq(membershipLevels.id, id));
    return level;
  }

  async createMembershipLevel(levelData: InsertMembershipLevel): Promise<MembershipLevel> {
    const [level] = await db.insert(membershipLevels).values(levelData).returning();
    return level;
  }

  async updateMembershipLevel(id: number, levelData: Partial<InsertMembershipLevel>): Promise<MembershipLevel | undefined> {
    const [level] = await db.update(membershipLevels)
      .set({ ...levelData, updatedAt: new Date() })
      .where(eq(membershipLevels.id, id))
      .returning();
    return level;
  }

  async deleteMembershipLevel(id: number): Promise<boolean> {
    const result = await db.delete(membershipLevels).where(eq(membershipLevels.id, id));
    return result.rowCount! > 0;
  }

  // Customer Memberships
  async getCustomerMemberships(): Promise<CustomerMembership[]> {
    return await db.select().from(customerMemberships);
  }

  async getCustomerMembership(customerId: string): Promise<CustomerMembership | undefined> {
    const [membership] = await db.select().from(customerMemberships)
      .where(and(eq(customerMemberships.customerId, customerId), eq(customerMemberships.isActive, true)));
    return membership;
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<(CustomerMembership & { membershipLevel: MembershipLevel }) | undefined> {
    const result = await db.select({
      id: customerMemberships.id,
      customerId: customerMemberships.customerId,
      membershipLevelId: customerMemberships.membershipLevelId,
      totalSpent: customerMemberships.totalSpent,
      expirationDate: customerMemberships.expirationDate,
      isActive: customerMemberships.isActive,
      createdAt: customerMemberships.createdAt,
      updatedAt: customerMemberships.updatedAt,
      membershipLevel: membershipLevels,
    })
    .from(customerMemberships)
    .innerJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
    .where(and(eq(customerMemberships.customerId, customerId), eq(customerMemberships.isActive, true)));

    if (result[0]) {
      return result[0];
    }

    // If no membership exists, create one based on customer's current spending
    const customer = await this.getCustomerById(customerId);
    if (!customer) {
      return undefined;
    }

    const totalSpent = customer.totalSpent || 0;
    const membershipLevel = await this.calculateMembershipLevel(totalSpent);
    
    if (membershipLevel) {
      const newMembership = await this.createCustomerMembership({
        customerId,
        membershipLevelId: membershipLevel.id,
        totalSpent,
        expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        isActive: true
      });

      // Return the membership with level data
      return {
        ...newMembership,
        membershipLevel
      };
    }

    return undefined;
  }

  async createCustomerMembership(membershipData: InsertCustomerMembership): Promise<CustomerMembership> {
    const [membership] = await db.insert(customerMemberships).values(membershipData).returning();
    return membership;
  }

  async updateCustomerMembership(id: number, membershipData: Partial<InsertCustomerMembership>): Promise<CustomerMembership | undefined> {
    const [membership] = await db.update(customerMemberships)
      .set({ ...membershipData, updatedAt: new Date() })
      .where(eq(customerMemberships.id, id))
      .returning();
    return membership;
  }

  async updateCustomerSpending(customerId: number, additionalSpent: number): Promise<CustomerMembership | undefined> {
    // Get current membership
    const currentMembership = await this.getCustomerMembership(customerId);
    
    if (!currentMembership) {
      // Create new membership if doesn't exist
      const basicLevel = await this.calculateMembershipLevel(additionalSpent);
      if (basicLevel) {
        return await this.createCustomerMembership({
          customerId,
          membershipLevelId: basicLevel.id,
          totalSpent: additionalSpent,
          expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        });
      }
      return undefined;
    }

    // Update total spent
    const newTotalSpent = currentMembership.totalSpent + additionalSpent;
    
    // Check if membership level should be upgraded
    const newLevel = await this.calculateMembershipLevel(newTotalSpent);
    const membershipUpdate: Partial<InsertCustomerMembership> = {
      totalSpent: newTotalSpent,
    };

    if (newLevel && newLevel.id !== currentMembership.membershipLevelId) {
      membershipUpdate.membershipLevelId = newLevel.id;
      // Extend expiration by 1 year on level upgrade
      membershipUpdate.expirationDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    }

    return await this.updateCustomerMembership(currentMembership.id, membershipUpdate);
  }

  async calculateMembershipLevel(totalSpent: number): Promise<MembershipLevel | undefined> {
    const levels = await this.getMembershipLevels();
    
    // Find the highest level the customer qualifies for
    let qualifiedLevel: MembershipLevel | undefined = undefined;
    
    for (const level of levels) {
      if (totalSpent >= level.minSpendAmount && 
          (level.maxSpendAmount === null || totalSpent <= level.maxSpendAmount)) {
        if (!qualifiedLevel || level.minSpendAmount > qualifiedLevel.minSpendAmount) {
          qualifiedLevel = level;
        }
      }
    }
    
    return qualifiedLevel;
  }

  // Membership Reminders
  async getMembershipReminders(): Promise<MembershipReminder[]> {
    return await db.select().from(membershipReminders)
      .where(eq(membershipReminders.isActive, true));
  }

  async getExpiredMemberships(): Promise<CustomerMembership[]> {
    const now = new Date();
    return await db.select().from(customerMemberships)
      .where(and(
        eq(customerMemberships.isActive, true),
        // expirationDate is not null and is before now
        // Using string comparison since we need to handle the timestamp
      ));
  }

  async getExpiringMemberships(daysBeforeExpiration: number): Promise<CustomerMembership[]> {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysBeforeExpiration);
    
    return await db.select().from(customerMemberships)
      .where(and(
        eq(customerMemberships.isActive, true),
        // expirationDate is between now and target date
      ));
  }

  async createMembershipReminder(reminderData: InsertMembershipReminder): Promise<MembershipReminder> {
    const [reminder] = await db.insert(membershipReminders).values(reminderData).returning();
    return reminder;
  }

  async markReminderSent(reminderId: number): Promise<boolean> {
    const result = await db.update(membershipReminders)
      .set({ 
        sentAt: new Date(),
        emailSent: true,
      })
      .where(eq(membershipReminders.id, reminderId));
    return result.rowCount! > 0;
  }

  async processAutomaticReminders(): Promise<void> {
    // Get memberships expiring in 30 days
    const expiringMemberships = await this.getExpiringMemberships(30);
    
    for (const membership of expiringMemberships) {
      // Check if reminder already sent
      const existingReminder = await db.select().from(membershipReminders)
        .where(and(
          eq(membershipReminders.customerMembershipId, membership.id),
          eq(membershipReminders.reminderType, "expiring_soon"),
          eq(membershipReminders.emailSent, true)
        ));

      if (existingReminder.length === 0) {
        // Create reminder
        await this.createMembershipReminder({
          customerMembershipId: membership.id,
          reminderType: "expiring_soon",
          reminderDate: new Date(),
        });
      }
    }

    // Get expired memberships
    const expiredMemberships = await this.getExpiredMemberships();
    
    for (const membership of expiredMemberships) {
      // Mark as inactive and create expired reminder
      await this.updateCustomerMembership(membership.id, { isActive: false });
      
      const existingReminder = await db.select().from(membershipReminders)
        .where(and(
          eq(membershipReminders.customerMembershipId, membership.id),
          eq(membershipReminders.reminderType, "expired"),
          eq(membershipReminders.emailSent, true)
        ));

      if (existingReminder.length === 0) {
        await this.createMembershipReminder({
          customerMembershipId: membership.id,
          reminderType: "expired",
          reminderDate: new Date(),
        });
      }
    }
  }

  // Membership Settings methods
  async getMembershipSettings(): Promise<MembershipSettings | undefined> {
    const [settings] = await db.select().from(membershipSettings).limit(1);
    return settings;
  }

  async updateMembershipSettings(settingsData: InsertMembershipSettings): Promise<MembershipSettings> {
    // Check if settings exist
    const existing = await this.getMembershipSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db.update(membershipSettings)
        .set({
          ...settingsData,
          updatedAt: new Date(),
        })
        .where(eq(membershipSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db.insert(membershipSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  async recalculateAllMembershipLevels(): Promise<void> {
    // Get all customers with their total spending
    const customersWithSpending = await db.select({
      customerId: customers.id,
      totalSpent: sql<number>`COALESCE(SUM(${orders.totalAmount}), 0)`.as('totalSpent')
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(eq(customers.isActive, true))
    .groupBy(customers.id);

    // Get all membership levels
    const levels = await this.getMembershipLevels();

    for (const customer of customersWithSpending) {
      // Calculate appropriate membership level
      const appropriateLevel = await this.calculateMembershipLevel(customer.totalSpent);
      
      if (appropriateLevel) {
        // Check if customer already has a membership
        const existingMembership = await this.getCustomerMembership(customer.customerId);
        
        if (existingMembership) {
          // Update existing membership
          await this.updateCustomerMembership(existingMembership.id, {
            membershipLevelId: appropriateLevel.id,
            totalSpent: customer.totalSpent,
            updatedAt: new Date()
          });
        } else {
          // Create new membership
          await this.createCustomerMembership({
            customerId: customer.customerId,
            membershipLevelId: appropriateLevel.id,
            totalSpent: customer.totalSpent,
            isActive: true
          });
        }
      }
    }

    // Update last reset date in settings
    const settings = await this.getMembershipSettings();
    if (settings) {
      await this.updateMembershipSettings({
        ...settings,
        lastResetDate: new Date()
      });
    }
  }

  // Reward Points Settings methods
  async getRewardPointsSettings(): Promise<RewardPointsSettings[]> {
    return await db.select().from(rewardPointsSettings);
  }

  async createRewardPointsSettings(settingsData: InsertRewardPointsSettings): Promise<RewardPointsSettings> {
    const [settings] = await db.insert(rewardPointsSettings).values(settingsData).returning();
    return settings;
  }

  async updateRewardPointsSettings(id: number, settingsData: Partial<InsertRewardPointsSettings>): Promise<RewardPointsSettings | undefined> {
    const [settings] = await db.update(rewardPointsSettings)
      .set({ ...settingsData, updatedAt: new Date() })
      .where(eq(rewardPointsSettings.id, id))
      .returning();
    return settings;
  }

  // Menu methods
  async getMenus(): Promise<Menu[]> {
    return await db.select().from(menus);
  }

  async getMenu(id: number): Promise<Menu | undefined> {
    const [menu] = await db.select().from(menus).where(eq(menus.id, id));
    return menu;
  }

  async createMenu(menuData: InsertMenu): Promise<Menu> {
    const [menu] = await db.insert(menus).values(menuData).returning();
    return menu;
  }

  async updateMenu(id: number, menuData: Partial<InsertMenu>): Promise<Menu | undefined> {
    const [menu] = await db
      .update(menus)
      .set({ ...menuData, updatedAt: new Date() })
      .where(eq(menus.id, id))
      .returning();
    return menu;
  }

  async deleteMenu(id: number): Promise<boolean> {
    const result = await db.delete(menus).where(eq(menus.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Menu Item methods
  async getMenuItems(menuId: number): Promise<MenuItem[]> {
    return await db.select().from(menuItems).where(eq(menuItems.menuId, menuId));
  }

  async createMenuItem(itemData: InsertMenuItem): Promise<MenuItem> {
    const [item] = await db.insert(menuItems).values(itemData).returning();
    return item;
  }

  async updateMenuItem(id: number, itemData: Partial<InsertMenuItem>): Promise<MenuItem | undefined> {
    const [item] = await db
      .update(menuItems)
      .set({ ...itemData, updatedAt: new Date() })
      .where(eq(menuItems.id, id))
      .returning();
    return item;
  }

  async deleteMenuItem(id: number): Promise<boolean> {
    const result = await db.delete(menuItems).where(eq(menuItems.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Wishlist methods
  async getWishlistItems(customerId: string): Promise<WishlistItem[]> {
    return await db.select().from(wishlistItems).where(eq(wishlistItems.customerId, customerId));
  }

  async addToWishlist(wishlistItem: InsertWishlistItem): Promise<WishlistItem> {
    const [item] = await db.insert(wishlistItems).values(wishlistItem).returning();
    return item;
  }

  async removeFromWishlist(id: number): Promise<boolean> {
    const result = await db.delete(wishlistItems).where(eq(wishlistItems.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async clearWishlist(customerId: string): Promise<boolean> {
    const result = await db.delete(wishlistItems).where(eq(wishlistItems.customerId, customerId));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async isInWishlist(customerId: string, productId: number): Promise<boolean> {
    const [item] = await db.select().from(wishlistItems)
      .where(and(eq(wishlistItems.customerId, customerId), eq(wishlistItems.productId, productId)));
    return !!item;
  }

  // Push Notifications methods
  async getPushNotifications(): Promise<PushNotification[]> {
    return await db.select().from(pushNotifications);
  }

  async getPushNotification(id: number): Promise<PushNotification | undefined> {
    const [notification] = await db.select().from(pushNotifications).where(eq(pushNotifications.id, id));
    return notification;
  }

  async createPushNotification(notification: InsertPushNotification): Promise<PushNotification> {
    const [newNotification] = await db.insert(pushNotifications).values(notification).returning();
    return newNotification;
  }

  async updatePushNotification(id: number, notification: Partial<InsertPushNotification>): Promise<PushNotification | undefined> {
    const [updatedNotification] = await db
      .update(pushNotifications)
      .set({ ...notification, updatedAt: new Date() })
      .where(eq(pushNotifications.id, id))
      .returning();
    return updatedNotification;
  }

  async deletePushNotification(id: number): Promise<boolean> {
    const result = await db.delete(pushNotifications).where(eq(pushNotifications.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Fulfillment Batches methods
  async getFulfillmentBatches(orderId: number): Promise<FulfillmentBatch[]> {
    return await db.select().from(fulfillmentBatches).where(eq(fulfillmentBatches.orderId, orderId));
  }

  async getFulfillmentBatch(id: number): Promise<FulfillmentBatch | undefined> {
    const [batch] = await db.select().from(fulfillmentBatches).where(eq(fulfillmentBatches.id, id));
    return batch;
  }

  async createFulfillmentBatch(batchData: InsertFulfillmentBatch): Promise<FulfillmentBatch> {
    const [newBatch] = await db.insert(fulfillmentBatches).values(batchData).returning();
    return newBatch;
  }

  async updateFulfillmentBatch(id: number, batchData: Partial<InsertFulfillmentBatch>): Promise<FulfillmentBatch | undefined> {
    const [updatedBatch] = await db
      .update(fulfillmentBatches)
      .set({ ...batchData, updatedAt: new Date() })
      .where(eq(fulfillmentBatches.id, id))
      .returning();
    return updatedBatch;
  }

  async deleteFulfillmentBatch(id: number): Promise<boolean> {
    const result = await db.delete(fulfillmentBatches).where(eq(fulfillmentBatches.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Fulfillment Batch Items methods
  async getFulfillmentBatchItems(batchId: number): Promise<FulfillmentBatchItem[]> {
    return await db.select().from(fulfillmentBatchItems).where(eq(fulfillmentBatchItems.batchId, batchId));
  }

  async createFulfillmentBatchItem(itemData: InsertFulfillmentBatchItem): Promise<FulfillmentBatchItem> {
    const [newItem] = await db.insert(fulfillmentBatchItems).values(itemData).returning();
    return newItem;
  }

  async getNextBatchIdentifier(orderId: number): Promise<string> {
    const existingBatches = await this.getFulfillmentBatches(orderId);
    const batchNumbers = existingBatches
      .map(batch => batch.batchIdentifier)
      .filter(identifier => identifier.startsWith('F'))
      .map(identifier => parseInt(identifier.substring(1)))
      .filter(num => !isNaN(num));
    
    const nextNumber = batchNumbers.length > 0 ? Math.max(...batchNumbers) + 1 : 1;
    return `F${nextNumber}`;
  }

  // Customer Tags - Database implementation
  async getCustomerTags(customerId: string): Promise<Tag[]> {
    const customerTagsResult = await db
      .select({
        tagId: customerTags.tagId,
        tagName: tags.name,
        tagColor: tags.color,
        tagCreatedAt: tags.createdAt,
        id: tags.id
      })
      .from(customerTags)
      .innerJoin(tags, eq(customerTags.tagId, tags.id))
      .where(eq(customerTags.customerId, customerId));

    return customerTagsResult.map(result => ({
      id: result.id,
      name: result.tagName,
      color: result.tagColor || "#3B82F6",
      createdAt: result.tagCreatedAt
    }));
  }

  async addTagToCustomer(customerId: string, tagId: number): Promise<CustomerTag> {
    // Check if association already exists
    const [existing] = await db
      .select()
      .from(customerTags)
      .where(and(
        eq(customerTags.customerId, customerId),
        eq(customerTags.tagId, tagId)
      ));

    if (existing) {
      return existing;
    }

    const [customerTag] = await db
      .insert(customerTags)
      .values({
        customerId,
        tagId,
        createdAt: new Date()
      })
      .returning();

    return customerTag;
  }

  async removeTagFromCustomer(customerId: string, tagId: number): Promise<boolean> {
    const result = await db
      .delete(customerTags)
      .where(and(
        eq(customerTags.customerId, customerId),
        eq(customerTags.tagId, tagId)
      ));
    
    return result.rowCount > 0;
  }

  // Tags - Database implementation
  async getTags(): Promise<Tag[]> {
    return await db.select().from(tags);
  }

  async getTag(id: number): Promise<Tag | undefined> {
    const [tag] = await db.select().from(tags).where(eq(tags.id, id));
    return tag || undefined;
  }

  async getTagByName(name: string): Promise<Tag | undefined> {
    const [tag] = await db.select().from(tags).where(eq(tags.name, name));
    return tag || undefined;
  }

  async createTag(tagData: InsertTag): Promise<Tag> {
    const [tag] = await db.insert(tags).values(tagData).returning();
    return tag;
  }

  async updateTag(id: number, tagData: Partial<InsertTag>): Promise<Tag | undefined> {
    const [tag] = await db
      .update(tags)
      .set(tagData)
      .where(eq(tags.id, id))
      .returning();
    return tag || undefined;
  }

  async deleteTag(id: number): Promise<boolean> {
    // First remove all customer-tag associations
    await db.delete(customerTags).where(eq(customerTags.tagId, id));
    
    // Then delete the tag
    const result = await db.delete(tags).where(eq(tags.id, id));
    return result.rowCount > 0;
  }

  // Referral System Implementation
  async getReferralCodes(): Promise<ReferralCode[]> {
    return await db.select().from(referralCodes);
  }

  async getReferralCode(id: number): Promise<ReferralCode | undefined> {
    const [code] = await db.select().from(referralCodes).where(eq(referralCodes.id, id));
    return code || undefined;
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    const [referralCode] = await db.select().from(referralCodes).where(eq(referralCodes.code, code));
    return referralCode || undefined;
  }

  async getReferralCodeByCustomer(customerId: string): Promise<ReferralCode | undefined> {
    const [code] = await db.select().from(referralCodes).where(eq(referralCodes.customerId, customerId));
    return code || undefined;
  }

  async createReferralCode(codeData: InsertReferralCode): Promise<ReferralCode> {
    const [code] = await db.insert(referralCodes).values(codeData).returning();
    return code;
  }

  async updateReferralCode(id: number, codeData: Partial<InsertReferralCode>): Promise<ReferralCode | undefined> {
    const [code] = await db
      .update(referralCodes)
      .set(codeData)
      .where(eq(referralCodes.id, id))
      .returning();
    return code || undefined;
  }

  async deleteReferralCode(id: number): Promise<boolean> {
    const result = await db.delete(referralCodes).where(eq(referralCodes.id, id));
    return result.rowCount > 0;
  }

  async getReferrals(): Promise<Referral[]> {
    return await db.select().from(referrals);
  }

  async getReferralsWithDetails(): Promise<any[]> {
    const referrerCustomers = alias(customers, 'referrer');
    const referredCustomers = alias(customers, 'referred');
    const discountAlias = alias(discounts, 'discount');
    
    return await db
      .select({
        id: referrals.id,
        referrerId: referrals.referrerId,
        referredId: referrals.referredId,
        referralCodeId: referrals.referralCodeId,
        status: referrals.status,
        rewardClaimed: referrals.rewardClaimed,
        rewardType: referrals.rewardType,
        rewardValue: referrals.rewardValue,
        rewardDiscountId: referrals.rewardDiscountId,
        createdAt: referrals.createdAt,
        completedAt: referrals.completedAt,
        // Referrer customer details
        referrerFirstName: referrerCustomers.firstName,
        referrerLastName: referrerCustomers.lastName,
        referrerEmail: referrerCustomers.email,
        // Referred customer details
        referredFirstName: referredCustomers.firstName,
        referredLastName: referredCustomers.lastName,
        referredEmail: referredCustomers.email,
        // Referral code
        referralCode: referralCodes.code,
        // Discount details if applicable
        discountCode: discountAlias.code,
        discountName: discountAlias.name,
      })
      .from(referrals)
      .leftJoin(referrerCustomers, eq(referrals.referrerId, referrerCustomers.id))
      .leftJoin(referredCustomers, eq(referrals.referredId, referredCustomers.id))
      .leftJoin(referralCodes, eq(referrals.referralCodeId, referralCodes.id))
      .leftJoin(discountAlias, eq(referrals.rewardDiscountId, discountAlias.id))
      .orderBy(sql`${referrals.createdAt} DESC`);
  }

  async getReferral(id: number): Promise<Referral | undefined> {
    const [referral] = await db.select().from(referrals).where(eq(referrals.id, id));
    return referral || undefined;
  }

  async getReferralsByReferrer(referrerId: string): Promise<Referral[]> {
    return await db.select().from(referrals).where(eq(referrals.referrerId, referrerId));
  }

  async getReferralsByReferred(referredId: string): Promise<Referral[]> {
    return await db.select().from(referrals).where(eq(referrals.referredId, referredId));
  }

  async createReferral(referralData: InsertReferral): Promise<Referral> {
    const [referral] = await db.insert(referrals).values(referralData).returning();
    return referral;
  }

  async updateReferral(id: number, referralData: Partial<InsertReferral>): Promise<Referral | undefined> {
    const [referral] = await db
      .update(referrals)
      .set(referralData)
      .where(eq(referrals.id, id))
      .returning();
    return referral || undefined;
  }

  async deleteReferral(id: number): Promise<boolean> {
    const result = await db.delete(referrals).where(eq(referrals.id, id));
    return result.rowCount > 0;
  }

  async getReferralSettings(): Promise<ReferralSettings | undefined> {
    const [settings] = await db.select().from(referralSettings).limit(1);
    return settings || undefined;
  }

  async updateReferralSettings(settingsData: Partial<InsertReferralSettings>): Promise<ReferralSettings | undefined> {
    const settings = await this.getReferralSettings();
    if (settings) {
      const [updated] = await db
        .update(referralSettings)
        .set(settingsData)
        .where(eq(referralSettings.id, settings.id))
        .returning();
      return updated || undefined;
    }
    // If no settings exist, create new ones
    const [newSettings] = await db.insert(referralSettings).values(settingsData as InsertReferralSettings).returning();
    return newSettings;
  }

  async generateReferralCode(customerId: string): Promise<string> {
    const settings = await this.getReferralSettings();
    const prefix = settings?.codePrefix || "REF";
    const length = settings?.codeLength || 8;
    
    let code: string;
    let attempts = 0;
    const maxAttempts = 10;
    
    do {
      // Generate random alphanumeric code
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const randomPart = Array.from({ length: length - prefix.length }, 
        () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
      code = prefix + randomPart;
      
      // Check if code already exists
      const existing = await this.getReferralCodeByCode(code);
      if (!existing) break;
      
      attempts++;
    } while (attempts < maxAttempts);
    
    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique referral code after maximum attempts');
    }
    
    // Create the referral code record
    await this.createReferralCode({
      customerId,
      code,
      isActive: true,
      usageCount: 0
    });
    
    return code;
  }

  // System Settings Implementation
  async getSystemSettings(): Promise<SystemSettings | undefined> {
    const [settings] = await db.select().from(systemSettings).limit(1);
    return settings || undefined;
  }

  async updateSystemSettings(settingsData: Partial<InsertSystemSettings>): Promise<SystemSettings | undefined> {
    const settings = await this.getSystemSettings();
    if (settings) {
      const [updated] = await db
        .update(systemSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(systemSettings.id, settings.id))
        .returning();
      return updated;
    } else {
      // Create new settings record if none exists
      const [newSettings] = await db.insert(systemSettings).values(settingsData as InsertSystemSettings).returning();
      return newSettings;
    }
  }

  // Stripe Settings Implementation
  async getStripeSettings(): Promise<StripeSettings | undefined> {
    const [settings] = await db.select().from(stripeSettings).limit(1);
    return settings || undefined;
  }

  async updateStripeSettings(settingsData: Partial<InsertStripeSettings>): Promise<StripeSettings | undefined> {
    const settings = await this.getStripeSettings();
    if (settings) {
      const [updated] = await db
        .update(stripeSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(stripeSettings.id, settings.id))
        .returning();
      return updated;
    } else {
      // Create new settings record if none exists
      const [newSettings] = await db.insert(stripeSettings).values(settingsData as InsertStripeSettings).returning();
      return newSettings;
    }
  }
}

export const storage = new DatabaseStorage();
