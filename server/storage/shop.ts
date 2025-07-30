import { eq, and, sql, desc, asc, like, ilike, or } from 'drizzle-orm';
import { db } from '../db';
import { 
  cartItems, 
  wishlistItems, 
  categories, 
  paymentMethods, 
  customers, 
  membershipLevels, 
  customerMemberships,
  referralCodes, 
  referrals,
  profiles,
  orders,
  orderItems,
  products,
  brands
} from '../../shared/schema';
import type { 
  CartItem, 
  InsertCartItem, 
  WishlistItem, 
  InsertWishlistItem, 
  Category, 
  PaymentMethod, 
  Customer, 
  MembershipLevel, 
  CustomerMembership,
  ReferralCode, 
  Referral,
  Profile,
  Order,
  OrderItem,
  Product
} from '../../shared/schema';

// Shop Storage Interface
export interface IShopStorage {
  // Cart management
  getCartItems(customerId: string): Promise<CartItem[]>;
  addToCart(cartData: InsertCartItem): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem | null>;
  removeFromCart(id: number): Promise<boolean>;
  clearCart(customerId: string): Promise<boolean>;

  // Wishlist management
  getWishlistItems(customerId: string): Promise<WishlistItem[]>;
  addToWishlist(wishlistData: InsertWishlistItem): Promise<WishlistItem>;
  removeFromWishlist(id: number): Promise<boolean>;
  clearWishlist(customerId: string): Promise<boolean>;
  isInWishlist(customerId: string, productId: number): Promise<boolean>;

  // Public data access
  getShopCategories(): Promise<Category[]>;
  getActivePaymentMethods(): Promise<PaymentMethod[]>;

  // Customer profile and membership
  getCustomerProfile(customerId: string): Promise<Profile | null>;
  getCustomer(customerId: string): Promise<Customer | null>;
  getCustomerMembership(customerId: string): Promise<MembershipLevel | null>;
  getCustomerMembershipWithLevel(customerId: string): Promise<any>;
  getMembershipLevels(): Promise<MembershipLevel[]>;
  getMembershipSummary(customerId: string): Promise<{
    currentTier: MembershipLevel | null;
    nextTier: MembershipLevel | null;
    totalSpent: number;
    remainingSpend: number;
    progress: number;
  }>;

  // Referral system
  getCustomerReferralCode(customerId: string): Promise<ReferralCode | null>;
  getCustomerReferrals(customerId: string): Promise<Referral[]>;

  // Discount management
  getAutomaticDiscounts(): Promise<any[]>;

  // Order management for shop API
  getOrdersByCustomerId(customerId: string): Promise<Order[]>;
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  getProduct(productId: number): Promise<Product | null>;
}

// Database Shop Storage Implementation
export class DatabaseShopStorage implements IShopStorage {
  // Cart management
  async getCartItems(customerId: string): Promise<CartItem[]> {
    return await db.select()
      .from(cartItems)
      .where(eq(cartItems.customerId, customerId))
      .orderBy(desc(cartItems.createdAt));
  }

  async addToCart(cartData: InsertCartItem): Promise<CartItem> {
    // Check if item already exists in cart
    const existingItem = await db.select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.customerId, cartData.customerId),
          eq(cartItems.productId, cartData.productId)
        )
      );

    if (existingItem.length > 0) {
      // Update quantity of existing item
      const [updatedItem] = await db.update(cartItems)
        .set({ 
          quantity: existingItem[0].quantity + cartData.quantity,
          updatedAt: new Date() 
        })
        .where(eq(cartItems.id, existingItem[0].id))
        .returning();
      return updatedItem;
    } else {
      // Add new item
      const [cartItem] = await db.insert(cartItems)
        .values({
          ...cartData,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
      return cartItem;
    }
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem | null> {
    if (quantity <= 0) {
      await this.removeFromCart(id);
      return null;
    }

    const [updatedItem] = await db.update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, id))
      .returning();
    return updatedItem || null;
  }

  async removeFromCart(id: number): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.id, id));
    return result.rowCount > 0;
  }

  async clearCart(customerId: string): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.customerId, customerId));
    return result.rowCount >= 0; // Allow clearing empty cart
  }

  // Wishlist management
  async getWishlistItems(customerId: string): Promise<WishlistItem[]> {
    return await db.select()
      .from(wishlistItems)
      .where(eq(wishlistItems.customerId, customerId))
      .orderBy(desc(wishlistItems.createdAt));
  }

  async addToWishlist(wishlistData: InsertWishlistItem): Promise<WishlistItem> {
    // Check if item already exists in wishlist
    const existingItem = await db.select()
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.customerId, wishlistData.customerId),
          eq(wishlistItems.productId, wishlistData.productId)
        )
      );

    if (existingItem.length > 0) {
      return existingItem[0]; // Return existing item if already in wishlist
    }

    const [wishlistItem] = await db.insert(wishlistItems)
      .values({
        ...wishlistData,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return wishlistItem;
  }

  async removeFromWishlist(id: number): Promise<boolean> {
    const result = await db.delete(wishlistItems).where(eq(wishlistItems.id, id));
    return result.rowCount > 0;
  }

  async clearWishlist(customerId: string): Promise<boolean> {
    const result = await db.delete(wishlistItems).where(eq(wishlistItems.customerId, customerId));
    return result.rowCount >= 0; // Allow clearing empty wishlist
  }

  async isInWishlist(customerId: string, productId: number): Promise<boolean> {
    const item = await db.select()
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.customerId, customerId),
          eq(wishlistItems.productId, productId)
        )
      );
    return item.length > 0;
  }

  // Public data access
  async getShopCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async getActivePaymentMethods(): Promise<PaymentMethod[]> {
    return await db.select()
      .from(paymentMethods)
      .where(eq(paymentMethods.isActive, true))
      .orderBy(paymentMethods.name);
  }

  // Customer profile and membership
  async getCustomerProfile(customerId: string): Promise<Profile | null> {
    const [profile] = await db.select()
      .from(profiles)
      .where(eq(profiles.id, customerId));
    return profile || null;
  }

  async getCustomerMembership(customerId: string): Promise<MembershipLevel | null> {
    // Get customer's current membership level
    const [customer] = await db.select()
      .from(customers)
      .where(eq(customers.id, customerId));
    
    if (!customer || !customer.membershipLevelId) {
      return null;
    }

    const [membershipLevel] = await db.select()
      .from(membershipLevels)
      .where(eq(membershipLevels.id, customer.membershipLevelId));
    
    return membershipLevel || null;
  }

  async getMembershipSummary(customerId: string): Promise<{
    currentTier: MembershipLevel | null;
    nextTier: MembershipLevel | null;
    totalSpent: number;
    remainingSpend: number;
    progress: number;
  }> {
    // Get customer data
    const [customer] = await db.select()
      .from(customers)
      .where(eq(customers.id, customerId));

    const totalSpent = customer?.totalSpent || 0;
    
    // Get all membership levels ordered by spending requirement
    const allLevels = await db.select()
      .from(membershipLevels)
      .orderBy(membershipLevels.minSpendAmount);

    // Find current tier
    let currentTier: MembershipLevel | null = null;
    for (const level of allLevels) {
      if (totalSpent >= level.minSpendAmount) {
        currentTier = level;
      } else {
        break;
      }
    }

    // Find next tier
    let nextTier: MembershipLevel | null = null;
    for (const level of allLevels) {
      if (totalSpent < level.minSpendAmount) {
        nextTier = level;
        break;
      }
    }

    // Calculate progress
    let remainingSpend = 0;
    let progress = 0;

    if (nextTier) {
      remainingSpend = nextTier.minSpendAmount - totalSpent;
      if (currentTier) {
        const tierRange = nextTier.minSpendAmount - currentTier.minSpendAmount;
        const currentProgress = totalSpent - currentTier.minSpendAmount;
        progress = tierRange > 0 ? (currentProgress / tierRange) * 100 : 0;
      } else {
        progress = (totalSpent / nextTier.minSpendAmount) * 100;
      }
    } else {
      // Already at highest tier
      progress = 100;
    }

    return {
      currentTier,
      nextTier,
      totalSpent,
      remainingSpend: Math.max(0, remainingSpend),
      progress: Math.min(100, Math.max(0, progress))
    };
  }

  // Customer management
  async getCustomer(customerId: string): Promise<Customer | null> {
    const [customer] = await db.select()
      .from(customers)
      .where(eq(customers.id, customerId));
    return customer || null;
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<any> {
    const [membership] = await db.select()
      .from(customerMemberships)
      .leftJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
      .where(and(
        eq(customerMemberships.customerId, customerId),
        eq(customerMemberships.isActive, true)
      ));
    
    if (!membership) {
      return null;
    }
    
    return {
      ...membership.customer_memberships,
      membershipLevel: membership.membership_levels
    };
  }

  async getMembershipLevels(): Promise<MembershipLevel[]> {
    return await db.select()
      .from(membershipLevels)
      .orderBy(membershipLevels.minSpendAmount);
  }

  // Referral system
  async getCustomerReferralCode(customerId: string): Promise<ReferralCode | null> {
    const [referralCode] = await db.select()
      .from(referralCodes)
      .where(eq(referralCodes.customerId, customerId));
    return referralCode || null;
  }

  async getCustomerReferrals(customerId: string): Promise<Referral[]> {
    return await db.select()
      .from(referrals)
      .where(eq(referrals.referrerId, customerId))
      .orderBy(desc(referrals.createdAt));
  }

  // Discount management
  async getAutomaticDiscounts(): Promise<any[]> {
    const { discounts } = await import('../../shared/schema');
    
    // Get automatic discounts (ones without manual codes)
    // For validation, we'll generate temporary codes for processing
    const automaticDiscounts = await db.select()
      .from(discounts)
      .where(
        and(
          eq(discounts.isActive, true),
          sql`${discounts.code} IS NULL`, // Automatic discounts have no manual code
          sql`COALESCE(${discounts.startsAt}, NOW()) <= NOW()`,
          sql`COALESCE(${discounts.expiresAt}, NOW() + INTERVAL '1 day') > NOW()`
        )
      )
      .orderBy(discounts.name);
    
    // Add generated codes for validation processing
    return automaticDiscounts.map(discount => ({
      ...discount,
      code: `AUTO_${discount.id}` // Generate temporary code for validation
    }));
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    const orderResults = await db.select()
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt));
    return orderResults;
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    const items = await db.select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));
    return items;
  }

  async getProduct(productId: number): Promise<Product | null> {
    const [result] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId));
    
    if (!result) return null;
    
    // Get brand name if product has brandId
    let brandName = null;
    if (result.brandId) {
      const [brand] = await db
        .select()
        .from(brands)
        .where(eq(brands.id, result.brandId));
      brandName = brand?.name || null;
    }
    
    return {
      ...result,
      brand: brandName,
    };
  }
}

// Memory Shop Storage Implementation
export class MemoryShopStorage implements IShopStorage {
  private cartItems: Map<number, CartItem> = new Map();
  private wishlistItems: Map<number, WishlistItem> = new Map();
  private cartCurrentId = 1;
  private wishlistCurrentId = 1;

  // Cart management
  async getCartItems(customerId: string): Promise<CartItem[]> {
    return Array.from(this.cartItems.values())
      .filter(item => item.customerId === customerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async addToCart(cartData: InsertCartItem): Promise<CartItem> {
    // Check if item already exists
    const existingItem = Array.from(this.cartItems.values())
      .find(item => 
        item.customerId === cartData.customerId && 
        item.productId === cartData.productId
      );

    if (existingItem) {
      // Update quantity
      existingItem.quantity += cartData.quantity;
      existingItem.updatedAt = new Date();
      this.cartItems.set(existingItem.id, existingItem);
      return existingItem;
    } else {
      // Add new item
      const id = this.cartCurrentId++;
      const cartItem: CartItem = {
        id,
        ...cartData,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.cartItems.set(id, cartItem);
      return cartItem;
    }
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem | null> {
    if (quantity <= 0) {
      await this.removeFromCart(id);
      return null;
    }

    const item = this.cartItems.get(id);
    if (!item) return null;

    item.quantity = quantity;
    item.updatedAt = new Date();
    this.cartItems.set(id, item);
    return item;
  }

  async removeFromCart(id: number): Promise<boolean> {
    return this.cartItems.delete(id);
  }

  async clearCart(customerId: string): Promise<boolean> {
    const itemsToDelete = Array.from(this.cartItems.values())
      .filter(item => item.customerId === customerId);
    
    itemsToDelete.forEach(item => this.cartItems.delete(item.id));
    return true;
  }

  // Wishlist management
  async getWishlistItems(customerId: string): Promise<WishlistItem[]> {
    return Array.from(this.wishlistItems.values())
      .filter(item => item.customerId === customerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async addToWishlist(wishlistData: InsertWishlistItem): Promise<WishlistItem> {
    // Check if item already exists
    const existingItem = Array.from(this.wishlistItems.values())
      .find(item => 
        item.customerId === wishlistData.customerId && 
        item.productId === wishlistData.productId
      );

    if (existingItem) {
      return existingItem;
    }

    const id = this.wishlistCurrentId++;
    const wishlistItem: WishlistItem = {
      id,
      ...wishlistData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.wishlistItems.set(id, wishlistItem);
    return wishlistItem;
  }

  async removeFromWishlist(id: number): Promise<boolean> {
    return this.wishlistItems.delete(id);
  }

  async clearWishlist(customerId: string): Promise<boolean> {
    const itemsToDelete = Array.from(this.wishlistItems.values())
      .filter(item => item.customerId === customerId);
    
    itemsToDelete.forEach(item => this.wishlistItems.delete(item.id));
    return true;
  }

  async isInWishlist(customerId: string, productId: number): Promise<boolean> {
    return Array.from(this.wishlistItems.values())
      .some(item => item.customerId === customerId && item.productId === productId);
  }

  // Public data access - use direct database access
  async getShopCategories(): Promise<Category[]> {
    const { categoriesStorage } = await import('./categories');
    return categoriesStorage.getCategories();
  }

  async getActivePaymentMethods(): Promise<PaymentMethod[]> {
    // Use direct database access
    const { paymentsStorage } = await import('./payments');
    const methods = await paymentsStorage.getPaymentMethods();
    return methods.filter(method => method.isActive);
  }

  // Customer profile and membership - use direct database access
  async getCustomerProfile(customerId: string): Promise<Profile | null> {
    const { db } = await import('../db');
    const { profiles } = await import('@shared/schema');
    const { eq } = await import('drizzle-orm');
    
    const result = await db.select().from(profiles).where(eq(profiles.id, customerId));
    return result[0] || null;
  }

  async getCustomerMembership(customerId: string): Promise<MembershipLevel | null> {
    // Use direct database access
    const { customersStorage } = await import('./customers');
    const { membershipsStorage } = await import('./memberships');
    
    const customer = await customersStorage.getCustomer(customerId);
    if (!customer || !customer.membershipLevelId) {
      return null;
    }
    return membershipsStorage.getMembershipLevel(customer.membershipLevelId);
  }

  async getMembershipSummary(customerId: string): Promise<{
    currentTier: MembershipLevel | null;
    nextTier: MembershipLevel | null;
    totalSpent: number;
    remainingSpend: number;
    progress: number;
  }> {
    // Use direct modular storage access
    const { customersStorage } = await import('./customers');
    const { membershipsStorage } = await import('./memberships');
    
    const customer = await customersStorage.getCustomer(customerId);
    const totalSpent = customer?.totalSpent || 0;
    
    const allLevels = await membershipsStorage.getMembershipLevels();
    const sortedLevels = allLevels.sort((a, b) => a.spendingRequirement - b.spendingRequirement);

    let currentTier: MembershipLevel | null = null;
    for (const level of sortedLevels) {
      if (totalSpent >= level.spendingRequirement) {
        currentTier = level;
      } else {
        break;
      }
    }

    let nextTier: MembershipLevel | null = null;
    for (const level of sortedLevels) {
      if (totalSpent < level.spendingRequirement) {
        nextTier = level;
        break;
      }
    }

    let remainingSpend = 0;
    let progress = 0;

    if (nextTier) {
      remainingSpend = nextTier.spendingRequirement - totalSpent;
      if (currentTier) {
        const tierRange = nextTier.spendingRequirement - currentTier.spendingRequirement;
        const currentProgress = totalSpent - currentTier.spendingRequirement;
        progress = tierRange > 0 ? (currentProgress / tierRange) * 100 : 0;
      } else {
        progress = (totalSpent / nextTier.spendingRequirement) * 100;
      }
    } else {
      progress = 100;
    }

    return {
      currentTier,
      nextTier,
      totalSpent,
      remainingSpend: Math.max(0, remainingSpend),
      progress: Math.min(100, Math.max(0, progress))
    };
  }

  async getCustomerReferralCode(customerId: string): Promise<ReferralCode | null> {
    // Use direct modular storage access
    const { referralsStorage } = await import('./referrals');
    return referralsStorage.getReferralCodeByCustomer(customerId);
  }

  async getCustomerReferrals(customerId: string): Promise<Referral[]> {
    // Use direct modular storage access
    const { referralsStorage } = await import('./referrals');
    return referralsStorage.getReferralsByReferrer(customerId);
  }

  // Discount management
  async getAutomaticDiscounts(): Promise<any[]> {
    // Use direct modular storage access for memory implementation
    const { discountsStorage } = await import('./discounts');
    const allDiscounts = await discountsStorage.getDiscounts();
    
    // Filter for automatic discounts (ones without manual codes)
    const automaticDiscounts = allDiscounts.filter(discount => 
      discount.isActive && 
      !discount.code &&
      (!discount.startsAt || new Date(discount.startsAt) <= new Date()) &&
      (!discount.expiresAt || new Date(discount.expiresAt) > new Date())
    );
    
    // Add generated codes for validation processing
    return automaticDiscounts.map(discount => ({
      ...discount,
      code: `AUTO_${discount.id}` // Generate temporary code for validation
    }));
  }

  // Customer management - use direct modular storage access
  async getCustomer(customerId: string): Promise<Customer | null> {
    const { customersStorage } = await import('./customers');
    return customersStorage.getCustomer(customerId);
  }

  async getCustomerMembershipWithLevel(customerId: string): Promise<any> {
    // Use memberships storage for proper membership_number field inclusion
    const { membershipsStorage } = await import('./memberships');
    return membershipsStorage.getCustomerMembershipWithLevel(customerId);
  }

  async getMembershipLevels(): Promise<MembershipLevel[]> {
    // Use direct modular storage access
    const { membershipsStorage } = await import('./memberships');
    return membershipsStorage.getMembershipLevels();
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    // Use direct modular storage access
    const { ordersStorage } = await import('./orders');
    return ordersStorage.getOrdersByCustomerId(customerId);
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    // Use direct modular storage access
    const { ordersStorage } = await import('./orders');
    return ordersStorage.getOrderItems(orderId);
  }

  async getProduct(productId: number): Promise<Product | null> {
    // Use direct modular storage access
    const { productsStorage } = await import('./products');
    return productsStorage.getProduct(productId);
  }
}

// Create storage instances
export const databaseShopStorage = new DatabaseShopStorage();
export const memoryShopStorage = new MemoryShopStorage();

// Export the storage instance based on environment
export const shopStorage = process.env.NODE_ENV === 'test' 
  ? memoryShopStorage 
  : databaseShopStorage;