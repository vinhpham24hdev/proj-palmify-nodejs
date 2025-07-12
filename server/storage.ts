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
  StripeSettings, InsertStripeSettings
} from "@shared/schema";
import { stripeStorage, IStripeStorage } from "./storage/stripe";
import { ordersStorage, IOrdersStorage, OrderWithCustomer } from "./storage/orders";
import { productsStorage, IProductsStorage } from "./storage/products";
import { customersStorage, ICustomersStorage } from "./storage/customers";
import { collectionsStorage, ICollectionsStorage } from "./storage/collections";
import { shopStorage, IShopStorage } from "./storage/shop";
import { discountsStorage, IDiscountsStorage } from "./storage/discounts";
import { brandsStorage, IBrandsStorage } from "./storage/brands";
import { db, pool } from "./db";
import { eq, and, sql, inArray, isNotNull, or, isNull, lte, gt, desc, asc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import bcrypt from "bcrypt";

// Storage interface with CRUD methods
export interface IStorage extends IStripeStorage, IOrdersStorage, IProductsStorage, ICustomersStorage, ICollectionsStorage, IShopStorage, IDiscountsStorage, IBrandsStorage {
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

  // Legacy customer methods (kept for backward compatibility)
  getCustomer(id: number): Promise<Customer | undefined>;
  getCustomerById(id: string): Promise<Customer | undefined>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  createCustomerWithId(id: string, customer: InsertCustomer): Promise<Customer>;
  authenticateCustomer(email: string, password: string): Promise<Customer | undefined>;

  // FCM Tokens
  getFcmTokensByUserId(userId: string): Promise<FcmToken[]>;
  getFcmToken(id: number): Promise<FcmToken | undefined>;
  getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmToken | undefined>;
  createFcmToken(token: InsertFcmToken): Promise<FcmToken>;
  updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmToken | undefined>;
  deleteFcmToken(id: number): Promise<boolean>;
  deleteFcmTokenByToken(token: string): Promise<boolean>;
  updateFcmTokenLastUsed(token: string): Promise<boolean>;



  // Wishlist
  getWishlistItems(customerId: string): Promise<WishlistItem[]>;
  addToWishlist(wishlistItem: InsertWishlistItem): Promise<WishlistItem>;
  removeFromWishlist(id: number): Promise<boolean>;
  clearWishlist(customerId: string): Promise<boolean>;
  isInWishlist(customerId: string, productId: number): Promise<boolean>;



  // Product Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<boolean>;
  
  // Product-Category Relationships
  createProductCategories(productId: number, categoryIds: number[]): Promise<void>;
  clearProductCategories(productId: number): Promise<void>;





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



  // Banner Slides
  getBannerSlides(): Promise<BannerSlide[]>;
  getBannerSlide(id: number): Promise<BannerSlide | undefined>;
  createBannerSlide(slide: InsertBannerSlide): Promise<BannerSlide>;
  updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined>;
  deleteBannerSlide(id: number): Promise<boolean>;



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



  // Referral System
  getReferralCodes(): Promise<ReferralCode[]>;
  getReferralCode(id: number): Promise<ReferralCode | undefined>;

  createReferralCode(codeData: InsertReferralCode): Promise<ReferralCode>;
  updateReferralCode(id: number, codeData: Partial<InsertReferralCode>): Promise<ReferralCode | undefined>;
  deleteReferralCode(id: number): Promise<boolean>;
  
  getReferrals(): Promise<Referral[]>;
  getReferral(id: number): Promise<Referral | undefined>;

  getReferralsByReferred(referredId: string): Promise<Referral[]>;
  createReferral(referralData: InsertReferral): Promise<Referral>;
  updateReferral(id: number, referralData: Partial<InsertReferral>): Promise<Referral | undefined>;
  deleteReferral(id: number): Promise<boolean>;
  
  getReferralSettings(): Promise<ReferralSettings | undefined>;
  updateReferralSettings(settingsData: Partial<InsertReferralSettings>): Promise<ReferralSettings | undefined>;


  // System Settings
  getSystemSettings(): Promise<SystemSettings | undefined>;
  updateSystemSettings(settingsData: Partial<InsertSystemSettings>): Promise<SystemSettings | undefined>;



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

// MemStorage class removed - using only DatabaseStorage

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

  // User management (legacy compatibility)
  async getUsers(): Promise<Profile[]> {
    return this.getProfiles();
  }

  async getUser(id: string): Promise<Profile | undefined> {
    return this.getProfile(id);
  }

  async getUserByUsername(username: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.username, username));
    return profile || undefined;
  }

  async getUserByEmail(email: string): Promise<Profile | undefined> {
    return this.getProfileByEmail(email);
  }

  // Legacy customer methods
  async getCustomer(id: number): Promise<Customer | undefined> {
    return customersStorage.getCustomer(id);
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    return customersStorage.getCustomerById(id);
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    return customersStorage.getCustomerByEmail(email);
  }

  async createCustomerWithId(id: string, customerData: InsertCustomer): Promise<Customer> {
    return customersStorage.createCustomerWithId(id, customerData);
  }

  async authenticateCustomer(email: string, password: string): Promise<Customer | undefined> {
    return customersStorage.authenticateCustomer(email, password);
  }

  // FCM Tokens
  async getFcmTokensByUserId(userId: string): Promise<FcmToken[]> {
    const tokens = await db.select().from(fcmTokens).where(eq(fcmTokens.userId, userId));
    return tokens;
  }

  async getFcmToken(id: number): Promise<FcmToken | undefined> {
    const [token] = await db.select().from(fcmTokens).where(eq(fcmTokens.id, id));
    return token || undefined;
  }

  async getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmToken | undefined> {
    const [token] = await db
      .select()
      .from(fcmTokens)
      .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.deviceId, deviceId)));
    return token || undefined;
  }

  async createFcmToken(tokenData: InsertFcmToken): Promise<FcmToken> {
    // Check if token already exists for this device
    const existingToken = await this.getFcmTokenByDeviceId(tokenData.userId, tokenData.deviceId);
    
    if (existingToken) {
      // Update existing token
      const [updated] = await db
        .update(fcmTokens)
        .set({
          ...tokenData,
          isActive: true,
          lastUsed: new Date()
        })
        .where(eq(fcmTokens.id, existingToken.id))
        .returning();
      return updated;
    } else {
      // Create new token
      const [token] = await db.insert(fcmTokens).values({
        ...tokenData,
        createdAt: new Date(),
        lastUsed: new Date()
      }).returning();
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

  // Products - Delegated to products storage
  async getProducts(): Promise<Product[]> {
    return productsStorage.getProducts();
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return productsStorage.getProduct(id);
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    return productsStorage.createProduct(productData);
  }

  async updateProduct(id: number, productData: Partial<InsertProduct>): Promise<Product | undefined> {
    return productsStorage.updateProduct(id, productData);
  }

  async deleteProduct(id: number): Promise<boolean> {
    return productsStorage.deleteProduct(id);
  }

  async getProductsByCollection(collectionId: number): Promise<Product[]> {
    return productsStorage.getProductsByCollection(collectionId);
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
    return productsStorage.getProductsWithPagination(params);
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  async createCategory(categoryData: InsertCategory): Promise<Category> {
    const [category] = await db.insert(categories).values({
      ...categoryData,
      createdAt: new Date()
    }).returning();
    return category;
  }

  async updateCategory(id: number, categoryData: Partial<InsertCategory>): Promise<Category | undefined> {
    const [category] = await db
      .update(categories)
      .set(categoryData)
      .where(eq(categories.id, id))
      .returning();
    return category || undefined;
  }

  async deleteCategory(id: number): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id));
    return result.rowCount > 0;
  }

  // Product-Category Relationships
  async createProductCategories(productId: number, categoryIds: number[]): Promise<void> {
    if (categoryIds.length === 0) return;
    
    const values = categoryIds.map(categoryId => `(${productId}, ${categoryId})`).join(', ');
    await pool.query(`
      INSERT INTO product_categories (product_id, category_id) 
      VALUES ${values}
      ON CONFLICT (product_id, category_id) DO NOTHING
    `);
  }

  async clearProductCategories(productId: number): Promise<void> {
    await pool.query('DELETE FROM product_categories WHERE product_id = $1', [productId]);
  }

  // Brands - Delegated to brands storage
  async getBrands(): Promise<Brand[]> {
    return brandsStorage.getBrands();
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    return brandsStorage.getBrand(id);
  }

  async createBrand(brandData: InsertBrand): Promise<Brand> {
    return brandsStorage.createBrand(brandData);
  }

  async updateBrand(id: number, brandData: Partial<InsertBrand>): Promise<Brand | undefined> {
    return brandsStorage.updateBrand(id, brandData);
  }

  async deleteBrand(id: number): Promise<boolean> {
    return brandsStorage.deleteBrand(id);
  }

  // Collections - Delegated to collections storage
  async getCollections(): Promise<Collection[]> {
    return collectionsStorage.getCollections();
  }

  async getCollection(id: number): Promise<Collection | undefined> {
    return collectionsStorage.getCollection(id);
  }

  async createCollection(collectionData: InsertCollection): Promise<Collection> {
    return collectionsStorage.createCollection(collectionData);
  }

  async updateCollection(id: number, collectionData: Partial<InsertCollection>): Promise<Collection | undefined> {
    return collectionsStorage.updateCollection(id, collectionData);
  }

  async deleteCollection(id: number): Promise<boolean> {
    return collectionsStorage.deleteCollection(id);
  }

  async getProductsInCollection(collectionId: number): Promise<Product[]> {
    return collectionsStorage.getProductsInCollection(collectionId);
  }

  async forceDeleteCollection(id: number): Promise<boolean> {
    return collectionsStorage.forceDeleteCollection(id);
  }

  // Customers - Delegated to customers storage
  async getCustomers(): Promise<Customer[]> {
    return customersStorage.getCustomers();
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    return customersStorage.getCustomer(id);
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    return customersStorage.getCustomerById(id);
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    return customersStorage.getCustomerByEmail(email);
  }

  async createCustomer(customerData: InsertCustomer): Promise<Customer> {
    return customersStorage.createCustomer(customerData);
  }

  async createCustomerWithId(id: string, customerData: InsertCustomer): Promise<Customer> {
    return customersStorage.createCustomerWithId(id, customerData);
  }

  async updateCustomer(id: number, customerData: Partial<InsertCustomer>): Promise<Customer | undefined> {
    return customersStorage.updateCustomer(id, customerData);
  }

  async deleteCustomer(id: number): Promise<boolean> {
    return customersStorage.deleteCustomer(id);
  }

  async authenticateCustomer(email: string, password: string): Promise<Customer | undefined> {
    return customersStorage.authenticateCustomer(email, password);
  }

  async getCustomerRewardPoints(customerId: number): Promise<number> {
    return customersStorage.getCustomerRewardPoints(customerId);
  }

  async updateCustomerRewardPoints(customerId: number, points: number): Promise<boolean> {
    return customersStorage.updateCustomerRewardPoints(customerId, points);
  }

  async getCustomerTags(): Promise<CustomerTag[]> {
    return customersStorage.getCustomerTags();
  }

  async addTagToCustomer(customerId: number, tagId: number): Promise<boolean> {
    return customersStorage.addTagToCustomer(customerId, tagId);
  }

  async removeTagFromCustomer(customerId: number, tagId: number): Promise<boolean> {
    return customersStorage.removeTagFromCustomer(customerId, tagId);
  }

  async getReferralCodeByCustomer(customerId: number): Promise<ReferralCode | undefined> {
    return customersStorage.getReferralCodeByCustomer(customerId);
  }

  async generateReferralCode(customerId: number, code: string): Promise<ReferralCode> {
    return customersStorage.generateReferralCode(customerId, code);
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    return customersStorage.getReferralCodeByCode(code);
  }

  async getReferralsByReferrer(referrerCustomerId: number): Promise<Referral[]> {
    return customersStorage.getReferralsByReferrer(referrerCustomerId);
  }

  // Orders - Delegated to orders storage
  async getOrders(): Promise<Order[]> {
    return ordersStorage.getOrders();
  }

  async getOrder(id: number): Promise<Order | undefined> {
    return ordersStorage.getOrder(id);
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    return ordersStorage.createOrder(orderData);
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    return ordersStorage.updateOrder(id, orderData);
  }

  async deleteOrder(id: number): Promise<boolean> {
    return ordersStorage.deleteOrder(id);
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    return ordersStorage.getOrdersByCustomerId(customerId);
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return ordersStorage.getOrderItems(orderId);
  }

  async getOrderItem(id: number): Promise<OrderItem | undefined> {
    return ordersStorage.getOrderItem(id);
  }

  async createOrderItem(orderItemData: InsertOrderItem): Promise<OrderItem> {
    return ordersStorage.createOrderItem(orderItemData);
  }

  async updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    return ordersStorage.updateOrderItem(id, orderItemData);
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    return ordersStorage.deleteOrderItem(id);
  }

  // Activities 
  async getActivities(): Promise<Activity[]> {
    return await db.select().from(activities);
  }

  async getActivity(id: number): Promise<Activity | undefined> {
    const [activity] = await db.select().from(activities).where(eq(activities.id, id));
    return activity || undefined;
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values({
      ...activityData,
      createdAt: new Date()
    }).returning();
    return activity;
  }

  async updateActivity(id: number, activityData: Partial<InsertActivity>): Promise<Activity | undefined> {
    const [activity] = await db
      .update(activities)
      .set(activityData)
      .where(eq(activities.id, id))
      .returning();
    return activity || undefined;
  }

  async deleteActivity(id: number): Promise<boolean> {
    const result = await db.delete(activities).where(eq(activities.id, id));
    return result.rowCount > 0;
  }

  // Dashboard stats - Database implementation
  async getDashboardStats(): Promise<DashboardStats> {
    try {
      // Get total sales from orders
      const salesResult = await db
        .select({ 
          totalSales: sql<number>`COALESCE(SUM(CAST(final_total AS DECIMAL)), 0)`,
          ordersCount: sql<number>`COUNT(*)`
        })
        .from(orders)
        .where(eq(orders.status, 'paid'));

      // Get customers count
      const customersResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(customers);

      // Get low stock count
      const lowStockResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(products)
        .where(sql`stock_quantity < 10`);

      return {
        totalSales: salesResult[0]?.totalSales || 0,
        ordersCount: salesResult[0]?.ordersCount || 0,
        customersCount: customersResult[0]?.count || 0,
        lowStockCount: lowStockResult[0]?.count || 0
      };
    } catch (error) {
      console.error('Error getting dashboard stats:', error);
      return {
        totalSales: 0,
        ordersCount: 0,
        customersCount: 0,
        lowStockCount: 0
      };
    }
  }

  async getRecentOrders(limit: number = 5): Promise<OrderWithCustomer[]> {
    try {
      const recentOrders = await db
        .select({
          order: orders,
          customer: customers
        })
        .from(orders)
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .orderBy(desc(orders.createdAt))
        .limit(limit);

      return recentOrders.map(result => ({
        ...result.order,
        customer: result.customer!
      }));
    } catch (error) {
      console.error('Error getting recent orders:', error);
      return [];
    }
  }

  async getTopProducts(limit: number = 5): Promise<TopProduct[]> {
    try {
      const topProducts = await db
        .select({
          product: products,
          totalSold: sql<number>`COALESCE(SUM(CAST(order_items.quantity AS INTEGER)), 0)`,
          totalRevenue: sql<number>`COALESCE(SUM(CAST(order_items.quantity AS INTEGER) * CAST(order_items.unit_price AS DECIMAL)), 0)`
        })
        .from(products)
        .leftJoin(orderItems, eq(products.id, orderItems.productId))
        .leftJoin(orders, eq(orderItems.orderId, orders.id))
        .where(eq(orders.status, 'paid'))
        .groupBy(products.id)
        .orderBy(desc(sql`COALESCE(SUM(CAST(order_items.quantity AS INTEGER)), 0)`))
        .limit(limit);

      return topProducts.map(result => ({
        ...result.product,
        totalSold: result.totalSold || 0,
        totalRevenue: result.totalRevenue || 0
      }));
    } catch (error) {
      console.error('Error getting top products:', error);
      return [];
    }
  }

  async getLowStockProducts(limit: number = 10): Promise<Product[]> {
    try {
      return await db
        .select()
        .from(products)
        .where(sql`stock_quantity < 10`)
        .orderBy(asc(products.stockQuantity))
        .limit(limit);
    } catch (error) {
      console.error('Error getting low stock products:', error);
      return [];
    }
  }

  // Shipping Methods
  async getShippingMethods(): Promise<ShippingMethod[]> {
    return await db.select().from(shippingMethods);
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
    return await db.select().from(paymentMethods).orderBy(paymentMethods.id);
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

  // Banner Slides Implementation
  async getBannerSlides(): Promise<BannerSlide[]> {
    return await db.select().from(bannerSlides).orderBy(bannerSlides.sortOrder, bannerSlides.id);
  }

  async getBannerSlide(id: number): Promise<BannerSlide | undefined> {
    const [slide] = await db.select().from(bannerSlides).where(eq(bannerSlides.id, id));
    return slide || undefined;
  }

  async createBannerSlide(slideData: InsertBannerSlide): Promise<BannerSlide> {
    const [slide] = await db.insert(bannerSlides).values({
      ...slideData,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    return slide;
  }

  async updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined> {
    const [slide] = await db
      .update(bannerSlides)
      .set({ ...slideData, updatedAt: new Date() })
      .where(eq(bannerSlides.id, id))
      .returning();
    return slide || undefined;
  }

  async deleteBannerSlide(id: number): Promise<boolean> {
    const result = await db.delete(bannerSlides).where(eq(bannerSlides.id, id));
    return result.rowCount > 0;
  }

  // Stripe Settings Implementation - delegated to stripeStorage
  async getStripeSettings(): Promise<StripeSettings | undefined> {
    return stripeStorage.getStripeSettings();
  }

  async updateStripeSettings(settingsData: Partial<InsertStripeSettings>): Promise<StripeSettings | undefined> {
    return stripeStorage.updateStripeSettings(settingsData);
  }
}

export const storage = new DatabaseStorage();
