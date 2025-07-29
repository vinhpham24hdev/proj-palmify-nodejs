import { pgTable, text, serial, integer, boolean, timestamp, json, doublePrecision, jsonb, varchar, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Profiles Schema (syncs with Supabase auth.users)
export const profiles = pgTable("profiles", {
  id: text("id").primaryKey(), // UUID from Supabase auth
  email: text("email").notNull().unique(),
  role: text("role").default("customer").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  role: z.enum(["customer", "staff", "admin", "system_admin"]),
});

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

// Customer Schema (for shop customers who register and purchase)
export const customers = pgTable("customers", {
  id: text("id").primaryKey(), // Use text for Supabase Auth UUID or generated UUID for guest
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  isGuest: boolean("is_guest").notNull().default(false),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  country: text("country"),
  zipCode: text("zip_code"),
  birthMonth: integer("birth_month"),
  birthDay: integer("birth_day"),
  birthYear: integer("birth_year"),
  ageGroup: text("age_group"),
  gender: text("gender"),
  languagePreference: text("language_preference").default("en"),
  referrer: text("referrer"),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  termsAccepted: boolean("terms_accepted").notNull().default(false),
  privacyPolicyAccepted: boolean("privacy_policy_accepted").notNull().default(false),
  dataCollectionConsent: boolean("data_collection_consent").notNull().default(false),
  emailNotifications: boolean("email_notifications").notNull().default(false),
  mobileAppPush: boolean("mobile_app_push").notNull().default(false),
  totalSpent: doublePrecision("total_spent").notNull().default(0),
  referralCode: text("referral_code").unique(),
  stripeCustomerId: text("stripe_customer_id").unique(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
}).extend({
  ageGroup: z.enum(["under-18", "18-24", "25-34", "35-44", "45-54", "55-64", "65-plus"]).optional(),
  gender: z.enum(["male", "female", "non-binary", "prefer-not-to-say"]).nullable().optional(),
  languagePreference: z.enum(["en", "es", "fr", "de", "it", "pt", "ja", "ko", "zh"]).optional(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

// FCM Tokens Schema (for push notifications - multiple tokens per user)
export const fcmTokens = pgTable("fcm_tokens", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // Links to profiles.id (Supabase Auth UUID)
  token: text("token").notNull().unique(), // FCM token string
  deviceType: text("device_type"), // "android", "ios", "web"
  deviceId: text("device_id"), // Optional device identifier
  appVersion: text("app_version"), // App version when token was registered
  isActive: boolean("is_active").notNull().default(true),
  lastUsed: timestamp("last_used").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFcmTokenSchema = createInsertSchema(fcmTokens).omit({
  id: true,
  createdAt: true,
  lastUsed: true,
}).extend({
  deviceType: z.enum(["android", "ios", "web"]).optional(),
});

export type FcmToken = typeof fcmTokens.$inferSelect;
export type InsertFcmToken = z.infer<typeof insertFcmTokenSchema>;

// Shopping Cart Schema
export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
});

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;

// Wishlist Schema
export const wishlistItems = pgTable("wishlist_items", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertWishlistItemSchema = createInsertSchema(wishlistItems).omit({
  id: true,
  createdAt: true,
});

export type WishlistItem = typeof wishlistItems.$inferSelect;
export type InsertWishlistItem = z.infer<typeof insertWishlistItemSchema>;

// Product Schema
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sku: text("sku").notNull().unique(),
  price: doublePrecision("price").notNull(),
  comparePrice: doublePrecision("compare_price"),
  costPerItem: doublePrecision("cost_per_item"),
  // New 3-field inventory system
  stockAvailable: integer("stock_available").notNull().default(0),
  stockReserved: integer("stock_reserved").notNull().default(0),
  stockSold: integer("stock_sold").notNull().default(0),
  trackQuantity: boolean("track_quantity").notNull().default(true),
  chargeTax: boolean("charge_tax").notNull().default(true),
  continueSelling: boolean("continue_selling").notNull().default(false),
  type: text("type"),
  brandId: integer("brand_id").references(() => brands.id),
  collections: text("collections"),
  tags: text("tags"),
  imageUrl: text("image_url"),
  imageGallery: json("image_gallery").$type<string[]>().default([]),
  variants: json("variants").$type<any[]>().default([]),
  isPhysicalProduct: boolean("is_physical_product").notNull().default(true),
  weight: doublePrecision("weight"),
  weightUnit: text("weight_unit").default("lb"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});



// Payment Method Schema
export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull().default("manual"), // "integration" or "manual"
  provider: text("provider"), // For integrations: "stripe", "paypal", etc.
  config: jsonb("config"), // For integration-specific configuration
  instructions: text("instructions"), // For manual payment instructions
  iconType: text("icon_type"), // "provider" (uses provider logo) or "custom" (uses icon_name)
  iconName: text("icon_name"), // Custom icon name for manual methods
  isActive: boolean("is_active").notNull().default(true),
  order: integer("order").notNull().default(0), // For ordering in checkout
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  type: z.enum(["integration", "manual"]),
  provider: z.enum(["stripe", "paypal", "apple_pay", "google_pay"]).optional(),
  iconType: z.enum(["provider", "custom"]).optional(),
});

export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;

// Order Schema
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  orderNumber: text("order_number").notNull().unique(),
  status: text("status").notNull().default("pending"), // pending, paid, processing, shipped, completed, cancelled, payment_failed
  fulfillmentStatus: text("fulfillment_status").notNull().default("unfulfilled"),
  subtotalAmount: doublePrecision("subtotal_amount"),
  // Enhanced discount tracking with full discount details
  appliedDiscounts: jsonb("applied_discounts"), // Complete discount details for tracking
  ignoredDiscounts: jsonb("ignored_discounts"), // Discounts that were considered but not applied
  shippingAmount: doublePrecision("shipping_amount").default(0),
  taxAmount: doublePrecision("tax_amount").default(0),
  shippingMethodId: integer("shipping_method_id").notNull(),
  paymentMethodId: integer("payment_method_id").references(() => paymentMethods.id),
  shippingAddress: jsonb("shipping_address").notNull(),
  billingAddress: jsonb("billing_address").notNull(),
  // Payment tracking fields
  paymentIntentId: text("payment_intent_id"), // Stripe PaymentIntent ID
  paidAt: timestamp("paid_at"), // When payment was completed
  paymentFailedAt: timestamp("payment_failed_at"), // When payment failed
  cancelledAt: timestamp("cancelled_at"), // When order was cancelled
  currency: text("currency").default("HKD"),
  finalTotal: doublePrecision("final_total").notNull(), // Final calculated total
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

// Order Item Schema
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: doublePrecision("unit_price").notNull(),
  totalPrice: doublePrecision("total_price").notNull(),
  fulfillmentStatus: text("fulfillment_status").default("unfulfilled"),
  fulfilledQuantity: integer("fulfilled_quantity").default(0),
  trackingNumber: text("tracking_number"),
  shippingCarrier: text("shipping_carrier"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  createdAt: true,
});

// Activity Schema
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  description: text("description").notNull(),
  entityId: text("entity_id"),
  entityType: text("entity_type"),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

// Inventory Changes Audit Table
export const inventoryChanges = pgTable("inventory_changes", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id),
  changeType: text("change_type").notNull(), // "reserve", "release", "finalize", "adjustment", "initial"
  reason: text("reason").notNull(), // "order_placed", "order_cancelled", "order_fulfilled", "admin_adjustment", "migration"
  stockAvailableBefore: integer("stock_available_before").notNull(),
  stockReservedBefore: integer("stock_reserved_before").notNull(),
  stockSoldBefore: integer("stock_sold_before").notNull(),
  stockAvailableAfter: integer("stock_available_after").notNull(),
  stockReservedAfter: integer("stock_reserved_after").notNull(),
  stockSoldAfter: integer("stock_sold_after").notNull(),
  quantityChanged: integer("quantity_changed").notNull(),
  adminUserId: text("admin_user_id"), // User who made the change (for admin adjustments)
  notes: text("notes"), // Additional context
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertInventoryChangeSchema = createInsertSchema(inventoryChanges).omit({
  id: true,
  createdAt: true,
});

export type InventoryChange = typeof inventoryChanges.$inferSelect;
export type InsertInventoryChange = z.infer<typeof insertInventoryChangeSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

// Product Categories Schema  
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at").defaultNow(),
  imageUrl: text("image_url"),
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;

// Product Categories Junction Table (Many-to-Many)
export const productCategories = pgTable("product_categories", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Ensure unique product-category combinations
  index("unique_product_category").on(table.productId, table.categoryId),
]);

export const insertProductCategorySchema = createInsertSchema(productCategories).omit({
  id: true,
  createdAt: true,
});

export type ProductCategory = typeof productCategories.$inferSelect;
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;

// Brands Schema
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertBrandSchema = createInsertSchema(brands).omit({
  id: true,
  createdAt: true,
});

export type Brand = typeof brands.$inferSelect;
export type InsertBrand = z.infer<typeof insertBrandSchema>;

// Collections Schema
export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  brandId: integer("brand_id").references(() => brands.id, { onDelete: "set null" }),
  collectionType: text("collection_type").notNull().default("manual"), // "manual" or "smart"
  onlineStore: boolean("online_store").notNull().default(true),
  pointOfSale: boolean("point_of_sale").notNull().default(false),
  themeTemplate: text("theme_template").notNull().default("default"),
  searchEngineTitle: text("search_engine_title"),
  searchEngineDescription: text("search_engine_description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCollectionSchema = createInsertSchema(collections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Collection = typeof collections.$inferSelect;
export type InsertCollection = z.infer<typeof insertCollectionSchema>;

// Product Collections junction table
export const productCollections = pgTable("product_collections", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }),
  collectionId: integer("collection_id").references(() => collections.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tags Schema
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  color: text("color").default("#3B82F6"), // Default blue color
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTagSchema = createInsertSchema(tags).omit({
  id: true,
  createdAt: true,
});

export type Tag = typeof tags.$inferSelect;
export type InsertTag = z.infer<typeof insertTagSchema>;

// Customer Tags junction table
export const customerTags = pgTable("customer_tags", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type CustomerTag = typeof customerTags.$inferSelect;
export type InsertCustomerTag = typeof customerTags.$inferInsert;

// Discounts Schema
export const discounts = pgTable("discounts", {
  id: serial("id").primaryKey(),
  code: text("code").unique(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull().default("amount_off_products"), // "amount_off_products", "buy_x_get_y", "amount_off_order", "free_shipping"
  type: text("type").notNull(), // "percentage", "fixed_amount", "free_shipping"
  value: doublePrecision("value").notNull(), // percentage (0-100) or fixed amount
  minimumOrderAmount: doublePrecision("minimum_order_amount"),
  maximumDiscountAmount: doublePrecision("maximum_discount_amount"),
  usageLimit: integer("usage_limit"), // null = unlimited total uses
  usageLimitPerCustomer: integer("usage_limit_per_customer"), // null = no per-customer limit
  usedCount: integer("used_count").default(0),
  isActive: boolean("is_active").default(true),
  startsAt: timestamp("starts_at"),
  expiresAt: timestamp("expires_at"),
  appliesTo: text("applies_to").default("specific_products"), // "specific_products", "specific_collections"
  eligibleProductIds: json("eligible_product_ids"), // array of product IDs
  eligibleCollectionIds: json("eligible_collection_ids"), // array of collection IDs
  customerEligibility: text("customer_eligibility").default("all"), // "all", "specific_customers", "customer_groups", "first_time_registration"
  eligibleCustomerIds: json("eligible_customer_ids"), // array of customer IDs
  isFirstTimeCustomerOnly: boolean("is_first_time_customer_only").default(false),
  combinable: boolean("combinable").default(false), // can be combined with other discounts
  combineWithProductDiscounts: boolean("combine_with_product_discounts").default(false),
  combineWithOrderDiscounts: boolean("combine_with_order_discounts").default(false),
  combineWithShippingDiscounts: boolean("combine_with_shipping_discounts").default(false),
  
  // Buy X Get Y specific fields
  customerBuys: text("customer_buys"), // "minimum_quantity", "minimum_amount"
  customerBuysValue: doublePrecision("customer_buys_value"), // quantity or amount required
  customerGets: text("customer_gets"), // "percentage_off", "amount_off", "free"
  customerGetsValue: doublePrecision("customer_gets_value"), // discount percentage or amount
  customerGetsProductIds: json("customer_gets_product_ids"), // products that get the discount
  maxUsesPerOrder: integer("max_uses_per_order"), // limit per order
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertDiscountSchema = createInsertSchema(discounts).omit({
  id: true,
  usedCount: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  category: z.enum(["amount_off_products", "buy_x_get_y", "amount_off_order", "free_shipping"]).default("amount_off_products"),
  type: z.enum(["percentage", "fixed_amount", "free_shipping"]),
  appliesTo: z.enum(["all_products", "specific_products", "specific_collections"]).default("specific_products"),
  customerEligibility: z.enum(["all", "specific_customers", "customer_groups", "first_time_registration"]).default("all"),
  startsAt: z.string().or(z.date()).transform((val) => new Date(val)).optional(),
  expiresAt: z.string().or(z.date()).transform((val) => new Date(val)).nullable().optional(),
});

export type Discount = typeof discounts.$inferSelect;
export type InsertDiscount = z.infer<typeof insertDiscountSchema>;

// Discount Usage tracking
export const discountUsages = pgTable("discount_usages", {
  id: serial("id").primaryKey(),
  discountId: integer("discount_id").references(() => discounts.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }),
  customerEmail: text("customer_email").notNull(),
  discountAmount: doublePrecision("discount_amount").notNull(),
  usedAt: timestamp("used_at").defaultNow(),
});

export type DiscountUsage = typeof discountUsages.$inferSelect;
export type InsertDiscountUsage = typeof discountUsages.$inferInsert;

// Banner Slider Schema
export const bannerSlides = pgTable("banner_slides", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  desktopImageUrl: text("desktop_image_url").notNull(),
  mobileImageUrl: text("mobile_image_url").notNull(),
  bannerUrl: text("banner_url"),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBannerSlideSchema = createInsertSchema(bannerSlides).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type BannerSlide = typeof bannerSlides.$inferSelect;
export type InsertBannerSlide = z.infer<typeof insertBannerSlideSchema>;

// Promo Banner Schema
export const promoBanners = pgTable("promo_banners", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  desktopImageUrl: text("desktop_image_url").notNull(),
  mobileImageUrl: text("mobile_image_url").notNull(),
  bannerUrl: text("banner_url"),
  description: text("description"),
  promoCode: text("promo_code"),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPromoBannerSchema = createInsertSchema(promoBanners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type PromoBanner = typeof promoBanners.$inferSelect;
export type InsertPromoBanner = z.infer<typeof insertPromoBannerSchema>;

// Membership Level Schema
export const membershipLevels = pgTable("membership_levels", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  minSpendAmount: doublePrecision("min_spend_amount").notNull().default(0),
  maxSpendAmount: doublePrecision("max_spend_amount"), // null for unlimited
  discountPercentage: doublePrecision("discount_percentage").notNull().default(0),
  color: text("color").default("#6B7280"), // hex color for UI display
  icon: text("icon").default("Star"), // lucide-react icon name
  benefits: json("benefits").$type<string[]>(), // array of benefit strings
  cardImageUrl: text("card_image_url"), // URL to membership card image
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMembershipLevelSchema = createInsertSchema(membershipLevels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type MembershipLevel = typeof membershipLevels.$inferSelect;
export type InsertMembershipLevel = z.infer<typeof insertMembershipLevelSchema>;

// Customer Membership Schema
export const customerMemberships = pgTable("customer_memberships", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  membershipLevelId: integer("membership_level_id").notNull().references(() => membershipLevels.id, { onDelete: "cascade" }),
  totalSpent: doublePrecision("total_spent").notNull().default(0),
  expirationDate: timestamp("expiration_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCustomerMembershipSchema = createInsertSchema(customerMemberships).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type CustomerMembership = typeof customerMemberships.$inferSelect;
export type InsertCustomerMembership = z.infer<typeof insertCustomerMembershipSchema>;

// Reward Points Settings Schema
export const rewardPointsSettings = pgTable("reward_points_settings", {
  id: serial("id").primaryKey(),
  earnRateAmount: doublePrecision("earn_rate_amount").notNull().default(1.0), // amount spent to earn 1 point
  earnRatePoints: integer("earn_rate_points").notNull().default(1), // points earned per amount
  redeemRatePoints: integer("redeem_rate_points").notNull().default(100), // points needed for redemption
  redeemRateAmount: doublePrecision("redeem_rate_amount").notNull().default(1.0), // dollar value of redemption
  minimumRedemption: integer("minimum_redemption").notNull().default(100), // minimum points to redeem
  maximumRedemption: integer("maximum_redemption"), // maximum points per order (null = unlimited)
  expiryType: text("expiry_type").default("never"), // "never", "days", "date"
  pointsExpiryDays: integer("points_expiry_days"), // days until points expire (when expiryType = "days")
  pointsExpiryDate: timestamp("points_expiry_date"), // specific expiry date (when expiryType = "date")
  isActive: boolean("is_active").default(true),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertRewardPointsSettingsSchema = createInsertSchema(rewardPointsSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  expiryType: z.enum(["never", "days", "date"]).default("never"),
});

export type RewardPointsSettings = typeof rewardPointsSettings.$inferSelect;
export type InsertRewardPointsSettings = z.infer<typeof insertRewardPointsSettingsSchema>;

// Customer Reward Points Schema
export const customerRewardPoints = pgTable("customer_reward_points", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  points: integer("points").notNull().default(0),
  earnedFromOrderId: integer("earned_from_order_id").references(() => orders.id),
  earnedDate: timestamp("earned_date").defaultNow(),
  expiryDate: timestamp("expiry_date"), // null = never expires
  isActive: boolean("is_active").default(true),
  description: text("description"), // reason for earning/losing points
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCustomerRewardPointsSchema = createInsertSchema(customerRewardPoints).omit({
  id: true,
  createdAt: true,
});

export type CustomerRewardPoints = typeof customerRewardPoints.$inferSelect;
export type InsertCustomerRewardPoints = z.infer<typeof insertCustomerRewardPointsSchema>;

// Membership Reminders Schema
export const membershipReminders = pgTable("membership_reminders", {
  id: serial("id").primaryKey(),
  customerMembershipId: integer("customer_membership_id").notNull().references(() => customerMemberships.id, { onDelete: "cascade" }),
  reminderType: text("reminder_type").notNull(), // "expiring_soon", "expired", "renewal_available"
  reminderDate: timestamp("reminder_date").notNull(),
  sentAt: timestamp("sent_at"),
  emailSent: boolean("email_sent").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMembershipReminderSchema = createInsertSchema(membershipReminders).omit({
  id: true,
  createdAt: true,
});

export type MembershipReminder = typeof membershipReminders.$inferSelect;
export type InsertMembershipReminder = z.infer<typeof insertMembershipReminderSchema>;

// Membership Settings Schema
export const membershipSettings = pgTable("membership_settings", {
  id: serial("id").primaryKey(),
  resetType: text("reset_type").notNull().default("never"), // "never", "monthly", "annual", "custom"
  resetDate: timestamp("reset_date"), // for custom reset date
  resetDay: integer("reset_day"), // for monthly reset (1-28)
  resetMonth: integer("reset_month"), // for annual reset (1-12)
  lastResetDate: timestamp("last_reset_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMembershipSettingsSchema = createInsertSchema(membershipSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type MembershipSettings = typeof membershipSettings.$inferSelect;
export type InsertMembershipSettings = z.infer<typeof insertMembershipSettingsSchema>;

// Menu Schema
export const menus = pgTable("menus", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  handle: text("handle").notNull().unique(),
  description: text("description"),
  position: text("position").notNull().default("main"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMenuSchema = createInsertSchema(menus).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  position: z.enum(["main", "secondary", "footer", "top"]).default("main"),
});

export type Menu = typeof menus.$inferSelect;
export type InsertMenu = z.infer<typeof insertMenuSchema>;

// Menu Items Schema
export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  menuId: integer("menu_id").notNull().references(() => menus.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  parentId: integer("parent_id").references(() => menuItems.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  openInNewTab: boolean("open_in_new_tab").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMenuItemSchema = createInsertSchema(menuItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type MenuItem = typeof menuItems.$inferSelect;
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;

// Markets Schema (for managing shipping countries/regions)
export const markets = pgTable("markets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  countries: json("countries").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMarketSchema = createInsertSchema(markets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Market = typeof markets.$inferSelect;
export type InsertMarket = z.infer<typeof insertMarketSchema>;

// Market Shipping Methods Schema (linked to markets)
export const marketShippingMethods = pgTable("market_shipping_methods", {
  id: serial("id").primaryKey(),
  marketId: integer("market_id").references(() => markets.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'flat_rate', 'free_shipping', 'pickup'
  price: doublePrecision("price").notNull().default(0),
  minAmount: doublePrecision("min_amount"), // for free shipping minimum
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMarketShippingMethodSchema = createInsertSchema(marketShippingMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  type: z.enum(["flat_rate", "free_shipping", "pickup"]),
});

export type MarketShippingMethod = typeof marketShippingMethods.$inferSelect;
export type InsertMarketShippingMethod = z.infer<typeof insertMarketShippingMethodSchema>;

// Exchange Rates Schema
export const exchangeRates = pgTable("exchange_rates", {
  id: serial("id").primaryKey(),
  fromCurrency: text("from_currency").notNull(),
  toCurrency: text("to_currency").notNull(),
  rate: doublePrecision("rate").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_exchange_rates_currencies").on(table.fromCurrency, table.toCurrency),
]);

export const insertExchangeRateSchema = createInsertSchema(exchangeRates).omit({
  id: true,
  updatedAt: true,
});

export type ExchangeRate = typeof exchangeRates.$inferSelect;
export type InsertExchangeRate = z.infer<typeof insertExchangeRateSchema>;

// Push Notifications Schema
export const pushNotifications = pgTable("push_notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content").notNull(),
  type: text("type").notNull(), // announcement, promotion, update, reminder
  audience: text("audience").notNull(), // all_customers, premium_customers, etc.
  status: text("status").default("draft").notNull(), // draft, scheduled, sent
  startDateTime: timestamp("start_date_time"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPushNotificationSchema = createInsertSchema(pushNotifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type PushNotification = typeof pushNotifications.$inferSelect;
export type InsertPushNotification = z.infer<typeof insertPushNotificationSchema>;

// Fulfillment Batches Schema (for tracking F1, F2, F3 identifiers)
export const fulfillmentBatches = pgTable("fulfillment_batches", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  batchIdentifier: text("batch_identifier").notNull(), // F1, F2, F3, etc.
  trackingNumber: text("tracking_number"),
  shippingCarrier: text("shipping_carrier"),
  notifyCustomer: boolean("notify_customer").default(true),
  status: text("status").default("fulfilled").notNull(), // fulfilled, shipped, delivered
  itemsCount: integer("items_count").notNull().default(0),
  totalQuantity: integer("total_quantity").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFulfillmentBatchSchema = createInsertSchema(fulfillmentBatches).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type FulfillmentBatch = typeof fulfillmentBatches.$inferSelect;
export type InsertFulfillmentBatch = z.infer<typeof insertFulfillmentBatchSchema>;

// Fulfillment Batch Items Schema (for tracking which items belong to which batch)
export const fulfillmentBatchItems = pgTable("fulfillment_batch_items", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").notNull().references(() => fulfillmentBatches.id, { onDelete: "cascade" }),
  orderItemId: integer("order_item_id").notNull().references(() => orderItems.id, { onDelete: "cascade" }),
  quantityFulfilled: integer("quantity_fulfilled").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFulfillmentBatchItemSchema = createInsertSchema(fulfillmentBatchItems).omit({
  id: true,
  createdAt: true,
});

export type FulfillmentBatchItem = typeof fulfillmentBatchItems.$inferSelect;
export type InsertFulfillmentBatchItem = z.infer<typeof insertFulfillmentBatchItemSchema>;

// Referral Codes Schema (for customer referral system)
export const referralCodes = pgTable("referral_codes", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  maxUsage: integer("max_usage"), // null = unlimited
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertReferralCodeSchema = createInsertSchema(referralCodes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type ReferralCode = typeof referralCodes.$inferSelect;
export type InsertReferralCode = z.infer<typeof insertReferralCodeSchema>;

// Referrals Schema (tracks who referred whom)
export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerId: text("referrer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  referredId: text("referred_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  referralCodeId: integer("referral_code_id").notNull().references(() => referralCodes.id, { onDelete: "cascade" }),
  status: text("status").default("pending").notNull(), // pending, completed, expired
  
  // Referrer rewards (person who refers)
  referrerRewardClaimed: boolean("referrer_reward_claimed").default(false).notNull(),
  referrerRewardType: text("referrer_reward_type"), // points, coupon
  referrerRewardValue: doublePrecision("referrer_reward_value"), // amount or percentage
  referrerRewardDiscountId: integer("referrer_reward_discount_id").references(() => discounts.id),
  
  // New customer rewards (person who gets referred)
  newCustomerRewardClaimed: boolean("new_customer_reward_claimed").default(false).notNull(),
  newCustomerRewardType: text("new_customer_reward_type"), // points, coupon
  newCustomerRewardValue: doublePrecision("new_customer_reward_value"), // amount or percentage
  newCustomerRewardDiscountId: integer("new_customer_reward_discount_id").references(() => discounts.id),
  
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
});

export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = z.infer<typeof insertReferralSchema>;

// Referral Settings Schema (for admin configuration)
export const referralSettings = pgTable("referral_settings", {
  id: serial("id").primaryKey(),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  
  // Referrer benefits (person who refers)
  referrerPointsEnabled: boolean("referrer_points_enabled").default(true).notNull(),
  referrerPointsAmount: doublePrecision("referrer_points_amount").default(100).notNull(),
  referrerCouponsEnabled: boolean("referrer_coupons_enabled").default(false).notNull(),
  referrerSelectedDiscountIds: integer("referrer_selected_discount_ids").array(), // discount IDs for referrer coupons
  
  // New customer benefits (person who gets referred)
  newCustomerPointsEnabled: boolean("new_customer_points_enabled").default(false).notNull(),
  newCustomerPointsAmount: doublePrecision("new_customer_points_amount").default(50).notNull(),
  newCustomerCouponsEnabled: boolean("new_customer_coupons_enabled").default(true).notNull(),
  newCustomerSelectedDiscountIds: integer("new_customer_selected_discount_ids").array(), // discount IDs for new customer coupons
  
  minOrderAmount: doublePrecision("min_order_amount"), // minimum order for referral to be valid
  maxRewards: integer("max_rewards"), // max rewards per referrer
  codeLength: integer("code_length").default(8).notNull(),
  codePrefix: text("code_prefix").default("REF").notNull(),
  validityDays: integer("validity_days").default(30).notNull(), // how long referral is valid
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertReferralSettingsSchema = createInsertSchema(referralSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type ReferralSettings = typeof referralSettings.$inferSelect;
export type InsertReferralSettings = z.infer<typeof insertReferralSettingsSchema>;



// System Settings Schema (for general application configuration)
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").default("Your Business Name"),
  businessEmail: text("business_email").default("business@example.com"),
  businessPhone: text("business_phone").default("+1 (555) 123-4567"),
  businessAddress: text("business_address").default("123 Business St, City, State 12345"),
  taxRate: doublePrecision("tax_rate").default(8.5),
  currency: text("currency").default("USD"),
  timezone: text("timezone").default("America/New_York"),
  enableNotifications: boolean("enable_notifications").default(true),
  enableInventoryAlerts: boolean("enable_inventory_alerts").default(true),
  lowStockThreshold: integer("low_stock_threshold").default(10),
  enableGuestCheckout: boolean("enable_guest_checkout").default(true),
  enableEmailReceipts: boolean("enable_email_receipts").default(true),
  maxLoginAttempts: integer("max_login_attempts").default(5),
  sessionTimeout: integer("session_timeout").default(30),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;

// Stripe Settings Schema (dedicated table for Stripe configuration)
export const stripeSettings = pgTable("stripe_settings", {
  id: serial("id").primaryKey(),
  publishableKey: text("publishable_key").default(""),
  secretKey: text("secret_key").default(""),
  testMode: boolean("test_mode").default(true),
  webhookSecret: text("webhook_secret").default(""),
  // Live mode keys
  livePublishableKey: text("live_publishable_key").default(""),
  liveSecretKey: text("live_secret_key").default(""),
  liveWebhookSecret: text("live_webhook_secret").default(""),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertStripeSettingsSchema = createInsertSchema(stripeSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type StripeSettings = typeof stripeSettings.$inferSelect;
export type InsertStripeSettings = z.infer<typeof insertStripeSettingsSchema>;





// Blog Categories Schema
export const blogCategories = pgTable("blog_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").default(""),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBlogCategorySchema = createInsertSchema(blogCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type BlogCategory = typeof blogCategories.$inferSelect;
export type InsertBlogCategory = z.infer<typeof insertBlogCategorySchema>;

// Wallet Pass Design Templates Schema (for admin-designed wallet templates)
export const walletPassTemplates = pgTable("wallet_pass_templates", {
  id: serial("id").primaryKey(),
  passType: text("pass_type").notNull(), // 'gift_card', 'loyalty_card', 'coupon', 'store_card'
  membershipLevelId: integer("membership_level_id").references(() => membershipLevels.id), // Optional: link to specific membership tier
  passHeader: text("pass_header").notNull(),
  cardColor: text("card_color").notNull(), // Hex color
  regularTextColor: text("regular_text_color").notNull(), // Hex color
  secondaryTextColor: text("secondary_text_color").notNull(), // Hex color
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  isActive: boolean("is_active").notNull().default(true),
  activateForGiftCards: boolean("activate_for_gift_cards").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWalletPassTemplateSchema = createInsertSchema(walletPassTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  passType: z.enum(["gift_card", "loyalty_card", "coupon", "store_card"]),
  membershipLevelId: z.number().optional(),
  cardColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Must be valid hex color"),
  regularTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Must be valid hex color"),
  secondaryTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Must be valid hex color"),
});

export type WalletPassTemplate = typeof walletPassTemplates.$inferSelect;
export type InsertWalletPassTemplate = z.infer<typeof insertWalletPassTemplateSchema>;

// Customer Wallet Pass Instances Schema (actual passes issued to customers)
export const walletPassInstances = pgTable("wallet_pass_instances", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => customers.id),
  templateId: integer("template_id").notNull().references(() => walletPassTemplates.id),
  serialNumber: text("serial_number").notNull().unique(),
  authenticationToken: text("authentication_token").notNull().unique(),
  passData: json("pass_data").notNull().default({}),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWalletPassInstanceSchema = createInsertSchema(walletPassInstances).omit({
  id: true,
  serialNumber: true,
  authenticationToken: true,
  createdAt: true,
  updatedAt: true,
});

export type WalletPassInstance = typeof walletPassInstances.$inferSelect;
export type InsertWalletPassInstance = z.infer<typeof insertWalletPassInstanceSchema>;

// Blog Posts Schema - Content stores HTML with image URLs, not base64
export const blogPosts = pgTable("blog_posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt").default(""),
  content: text("content").notNull(), // HTML content with Supabase image URLs only
  featuredImageUrl: text("featured_image_url"),
  authorId: text("author_id").notNull().references(() => profiles.id),
  categoryId: integer("category_id").references(() => blogCategories.id),
  tags: text("tags").array().default(sql`'{}'::text[]`),
  status: text("status").notNull().default("draft"), // draft, published, archived
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  publishedAt: timestamp("published_at"),
  viewCount: integer("view_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBlogPostSchema = createInsertSchema(blogPosts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export type BlogPost = typeof blogPosts.$inferSelect;
export type InsertBlogPost = z.infer<typeof insertBlogPostSchema>;

// Product Blogs Schema (for product-specific featured content)
export const productBlogs = pgTable("product_blogs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt"),
  content: text("content").notNull(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("draft"), // draft, published, archived
  featuredImageUrl: text("featured_image_url"),
  tags: text("tags").array().default([]),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  publishedAt: timestamp("published_at"),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProductBlogSchema = createInsertSchema(productBlogs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  tags: z.array(z.string()).default([]),
});

export type ProductBlog = typeof productBlogs.$inferSelect;
export type InsertProductBlog = z.infer<typeof insertProductBlogSchema>;


