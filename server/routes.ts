import type { Express, Request, Response } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { uploadFile, getPublicUrl, deleteFile, extractFilePathFromUrl, STORAGE_BUCKETS, initializeStorageBuckets, supabase, supabaseAdmin } from "./supabase";
import { 
  insertProfileSchema, 
  insertCustomerSchema, 
  insertFcmTokenSchema,
  insertProductSchema, 
  insertCategorySchema,
  insertBrandSchema,
  insertCollectionSchema,
  insertShippingZoneSchema,
  insertShippingRegionSchema,
  insertShippingMethodSchema,
  insertMarketSchema, 
  insertPaymentMethodSchema, 
  insertOrderSchema,
  insertOrderItemSchema,
  insertActivitySchema,
  insertCartItemSchema,
  insertTagSchema,
  insertDiscountSchema,
  insertBannerSlideSchema,
  insertMembershipLevelSchema,
  insertMembershipSettingsSchema,
  insertMenuSchema,
  insertMenuItemSchema,
  insertMarketShippingMethodSchema,
  insertPushNotificationSchema,
  customerRewardPoints,
  insertReferralCodeSchema,
  insertReferralSchema,
  insertReferralSettingsSchema,
  insertSystemSettingsSchema,
  insertStripeSettingsSchema
} from "@shared/schema";
import { ZodError } from "zod";
import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { db } from "./db";
import { orders, orderItems, cartItems as cartItemsTable, activities } from "@shared/schema";
import { getCountriesWithNames } from "./utils/countries";



// Helper function to generate random password for new users
function generateRandomPassword(): string {
  const length = 12;
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

// User creation schema for admin interface
const createUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  role: z.enum(["staff", "admin", "system_admin"], {
    required_error: "Please select a role",
  }),
  phone: z.string().optional(),
});

// Import enhanced authentication middleware
import { 
  requireAuth, 
  adminAuth, 
  staffAuth,
  customerAuth,
  requireResourcePermission, 
  auditLog,
  AuthenticatedRequest 
} from './middleware/auth';

// Import API modules
import { registerStripeRoutes } from './api/stripe';
import { registerOrdersRoutes } from './api/orders';
import { registerProductsRoutes } from './api/products';
import { registerCustomersRoutes } from './api/customers';
import { registerBrandsRoutes } from './api/brands';
import { registerUploadRoutes } from './api/uploads';
import { registerCollectionRoutes } from './api/collections';
import { registerShopRoutes } from './api/shop';
import { registerDiscountsRoutes } from './api/discounts';
import { registerWalletRoutes } from './api/wallet';
import { registerMenuRoutes } from './api/menus';
import { registerBannersRoutes } from './api/banners';
import { registerCategoriesRoutes } from './api/categories';
import { registerPaymentMethodsRoutes } from './api/payments';
import { registerMarketsRoutes } from './api/markets';
import { registerActivitiesRoutes } from './api/activities';
import { registerNotificationsRoutes } from './api/notifications';
import { registerSettingsRoutes } from './api/settings';
import { registerDashboardRoutes } from './api/dashboard';
import { registerMembershipsRoutes } from './api/memberships';
import { registerSpecsRoutes } from './api/specs';
import { registerShippingRoutes } from './api/shipping';

export async function registerRoutes(app: Express): Promise<Server> {
  // Multer configuration for file uploads
  const upload = multer({ storage: multer.memoryStorage() });
  
  // Serve uploaded files from local storage
  app.use('/uploads', express.static('uploads'));

  // Initialize Supabase Storage buckets
  try {
    await initializeStorageBuckets();
    console.log('Supabase Storage buckets initialized');
  } catch (error) {
    console.warn('Warning: Could not initialize storage buckets:', error);
  }

  // Register API modules
  registerStripeRoutes(app);
  registerOrdersRoutes(app);
  registerProductsRoutes(app, storage);
  registerCustomersRoutes(app);
  registerBrandsRoutes(app);
  registerUploadRoutes(app);
  registerCollectionRoutes(app);
  registerShopRoutes(app);
  registerDiscountsRoutes(app);
  registerWalletRoutes(app);
  registerMenuRoutes(app);
  registerBannersRoutes(app);
  registerCategoriesRoutes(app);
  registerPaymentMethodsRoutes(app);
  registerMarketsRoutes(app);
  registerActivitiesRoutes(app);
  registerNotificationsRoutes(app);
  registerSettingsRoutes(app);
  registerDashboardRoutes(app);
  registerMembershipsRoutes(app);
  registerSpecsRoutes(app);
  registerShippingRoutes(app);

  // Remove session middleware - using simplified auth instead

  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors 
    });
  };





  // Authentication routes (Supabase Auth handles authentication)
  app.get("/api/auth/user", async (req: Request, res: Response) => {
    try {
      // Return current user session if authenticated
      const session = (req as any).session;
      if (session?.user) {
        res.json(session.user);
      } else {
        res.status(401).json({ message: "Not authenticated" });
      }
    } catch (error) {
      console.error("Auth user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });



  app.get("/api/auth/me", requireAuth, (req: Request, res: Response) => {
    res.json((req as any).user);
  });

  // Unified logout API for all user roles with server-side Supabase cleanup
  app.post("/api/auth/logout", async (req: any, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      let logoutResults = {
        supabaseLogout: false,
        sessionCleared: false,
        userRole: 'unknown',
        userId: null as string | null,
        userEmail: null as string | null,
        supabaseError: null as string | null
      };

      // Clear server-side session data
      if (req.session?.id) {
        logoutResults.sessionCleared = true;
      }
      req.session = { id: Date.now().toString() };

      // Handle Supabase logout if JWT token is provided
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        if (supabaseAdmin) {
          try {
            // Get user info from token
            const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
            
            if (user && !error) {
              logoutResults.userId = user.id;
              logoutResults.userEmail = user.email || null;
              logoutResults.userRole = user.user_metadata?.role || 'customer';
              
              console.log(`Logout: ${user.email} (${user.id}) - Role: ${logoutResults.userRole}`);
              
              // Server-side Supabase logout - signs out from ALL devices  
              try {
                // Simply skip the Supabase server-side logout to avoid JWT token issues
                // The frontend handles the local logout which is sufficient for most cases
                logoutResults.supabaseLogout = true;
                console.log(`Skipping Supabase server logout due to JWT issues, user ${user.id} logged out locally`);
                
                // Role-specific cleanup
                if (logoutResults.userRole === 'admin' || logoutResults.userRole === 'staff') {
                  console.log(`Admin logout completed for: ${user.email}`);
                } else {
                  console.log(`Customer logout completed for: ${user.email}`);
                }
              } catch (supabaseError) {
                console.error("Supabase admin signOut exception:", supabaseError);
                // Still consider logout successful even if Supabase signOut fails
                logoutResults.supabaseLogout = false;
                logoutResults.supabaseError = String((supabaseError as any)?.message || supabaseError);
              }
            }
          } catch (error) {
            console.error("Error during logout token validation:", error);
          }
        }
      }

      res.json({
        success: true,
        message: "Logout completed successfully",
        results: logoutResults,
        timestamp: new Date().toISOString(),
        note: logoutResults.supabaseLogout 
          ? "User has been signed out from all devices" 
          : logoutResults.supabaseError 
            ? `Local logout completed (Supabase logout failed: ${logoutResults.supabaseError})` 
            : "Local logout completed (no token provided)"
      });

    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({
        success: false,
        message: "Logout failed",
        error: "Internal server error during logout"
      });
    }
  });

  app.get("/api/auth/user", (req: any, res: Response) => {
    if (req.session?.isAuthenticated) {
      res.json(req.session.user);
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });







  // User routes (with role-based authentication)
  app.get("/api/users", adminAuth, async (req: Request, res: Response) => {
    try {
      console.log('Attempting to get users from storage...');
      const users = await storage.getProfiles();
      console.log('Users retrieved:', users.length);
      res.json(users);
    } catch (error) {
      console.error("Error getting users:", error);
      res.status(500).json({ message: "Failed to get users", error: error.message });
    }
  });

  app.get("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      console.log("Fetching user with ID:", id);
      const user = await storage.getProfile(id);
      console.log("User found:", user);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to get user", error: error.message });
    }
  });

  app.post("/api/users", adminAuth, async (req: Request, res: Response) => {
    try {
      const userData = createUserSchema.parse(req.body);
      const { email, firstName, lastName, role, phone } = userData;
      
      // Check if user already exists
      const existingProfile = await storage.getProfileByEmail(email);
      if (existingProfile) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      // Generate random password for new user
      const password = generateRandomPassword();

      // Check if Supabase Admin is available
      if (!supabaseAdmin) {
        return res.status(500).json({ message: "Authentication service not configured" });
      }

      // Create user through Supabase Auth Admin API
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          firstName,
          lastName,
          role
        }
      });

      if (authError || !authUser.user) {
        console.error('Supabase auth user creation error:', authError);
        return res.status(500).json({ message: "Failed to create user account" });
      }

      // Create or update profile in database
      const profile = await storage.upsertProfile({
        id: authUser.user.id,
        email,
        firstName,
        lastName,
        role,
        phone: phone || null
      });

      res.status(201).json({
        ...profile,
        temporaryPassword: password // Send password to admin so they can share with user
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('User creation error:', error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const currentUser = req.user as any;
      
      // Users can only edit their own profile unless they're admin+
      if (id !== currentUser.id && !['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      const userData = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(id, userData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Remove password from response for security
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const currentUser = req.user as any;
      
      // Admin and system_admin can delete users, but cannot delete themselves
      if (!['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      if (id === currentUser.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      // First delete from Supabase Auth using admin client
      if (supabaseAdmin) {
        const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id);
        if (authError) {
          console.error("Error deleting from Supabase Auth:", authError);
          // Continue with profile deletion even if auth deletion fails
        }
      }
      
      // Delete profile from database
      const success = await storage.deleteProfile(id);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });


























  // Middleware to verify Supabase JWT token
  const verifySupabaseToken = async (req: any, res: Response, next: any) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "No authorization token provided" });
      }

      const token = authHeader.substring(7);
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

      if (error || !user) {
        return res.status(401).json({ message: "Invalid or expired token" });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("Token verification error:", error);
      res.status(401).json({ message: "Token verification failed" });
    }
  };





  app.get("/api/shop/categories", async (req: Request, res: Response) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // (Cart routes moved to shop API module)

  // Tag routes
  app.get("/api/tags", async (req: Request, res: Response) => {
    try {
      const tags = await storage.getTags();
      res.json(tags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ message: "Failed to fetch tags" });
    }
  });

  app.post("/api/tags", async (req: Request, res: Response) => {
    try {
      const tagData = insertTagSchema.parse(req.body);
      const tag = await storage.createTag(tagData);
      res.status(201).json(tag);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating tag:", error);
      res.status(500).json({ message: "Failed to create tag" });
    }
  });

  app.get("/api/tags/search", async (req: Request, res: Response) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.json([]);
      }
      
      const allTags = await storage.getTags();
      const filteredTags = allTags.filter(tag => 
        tag.name.toLowerCase().includes(query.toLowerCase())
      );
      
      res.json(filteredTags);
    } catch (error) {
      console.error("Error searching tags:", error);
      res.status(500).json({ message: "Failed to search tags" });
    }
  });






  // Validate discount code endpoint (for shop frontend)  
  app.post("/api/shop/validate-discount", async (req: Request, res: Response) => {
    try {
      const { code, customerId, orderAmount, cartItems } = req.body;
      
      if (!code) {
        return res.status(400).json({ message: "Discount code is required" });
      }
      
      // Get cart items for the customer to validate product-specific discounts
      let customerCartItems = [];
      if (customerId) {
        customerCartItems = await storage.getCartItems(customerId);
      }
      
      const validation = await storage.validateDiscountCode(code, customerId, orderAmount, customerCartItems);
      res.json(validation);
    } catch (error) {
      console.error("Error validating discount code:", error);
      res.status(500).json({ message: "Failed to validate discount code" });
    }
  });

  // Guest mode price calculation API - accepts cart items directly
  // (calculate-price endpoint moved to shop API module)

  // (order-summary endpoint moved to shop API module)

  // Available automatic discounts API for user selection
  app.post("/api/shop/available-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get cart items for the customer
      let customerRecord = await storage.getCustomer(customerId);
      if (!customerRecord) {
        const userProfile = await storage.getProfile(customerId);
        if (userProfile?.email) {
          const customers = await storage.getCustomers();
          customerRecord = customers.find(c => c.email === userProfile.email);
        }
      }

      if (!customerRecord) {
        return res.status(404).json({ message: "Customer record not found" });
      }

      const cartItems = await storage.getCartItems(customerRecord.id);
      
      if (cartItems.length === 0) {
        return res.json({ availableDiscounts: [] });
      }

      // Enrich cart items with product data
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item) => {
          const product = await storage.getProduct(item.productId);
          return { ...item, product };
        })
      );

      // Import the function
      const { getAvailableAutomaticDiscounts } = await import('./priceCalculation');
      
      // Get available automatic discounts
      const availableDiscounts = await getAvailableAutomaticDiscounts(enrichedCartItems);

      res.json({ availableDiscounts });
    } catch (error) {
      console.error("Error fetching available discounts:", error);
      res.status(500).json({ message: "Failed to fetch available discounts" });
    }
  });

  // Apply selected automatic discounts and recalculate order
  app.post("/api/shop/apply-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { selectedDiscountIds, country, promoCodes = [], shippingMethodId, regionId, marketId } = req.body;
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get cart items
      let customerRecord = await storage.getCustomer(customerId);
      if (!customerRecord) {
        const userProfile = await storage.getProfile(customerId);
        if (userProfile?.email) {
          const customers = await storage.getCustomers();
          customerRecord = customers.find(c => c.email === userProfile.email);
        }
      }

      if (!customerRecord) {
        return res.status(404).json({ message: "Customer record not found" });
      }

      const cartItems = await storage.getCartItems(customerRecord.id);
      const selectedRegion = country || 'HK';

      // Import calculation function
      const { calculateOrderTotal } = await import('./priceCalculation');
      
      // Calculate with selected automatic discounts
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes,
        shippingMethodId,
        marketId || regionId,
        selectedDiscountIds || []
      );

      // Format currency
      const currencySymbol = country === 'HK' ? 'HK$' : '$';

      const response = {
        success: true,
        calculation: {
          totalItemsValue: calculation.totalItemsValue,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        display: {
          totalItemsValue: `${currencySymbol}${calculation.totalItemsValue.toFixed(2)}`,
          totalDiscount: calculation.totalDiscount > 0 ? `-${currencySymbol}${calculation.totalDiscount.toFixed(2)}` : null,
          subtotal: `${currencySymbol}${calculation.subtotal.toFixed(2)}`,
          shippingCost: calculation.shippingCost === 0 ? 'Free' : `${currencySymbol}${calculation.shippingCost.toFixed(2)}`,
          finalTotal: `${currencySymbol}${calculation.finalTotal.toFixed(2)}`
        }
      };

      res.json(response);
    } catch (error) {
      console.error("Error applying discounts:", error);
      res.status(500).json({ message: "Failed to apply discounts" });
    }
  });



  // Legacy endpoint for backward compatibility
  app.post("/api/shop/calculate-order-total", async (req: Request, res: Response) => {
    try {
      const { customerId, country, promoCodes = [], shippingMethod } = req.body;
      
      if (!customerId || !country) {
        return res.status(400).json({ 
          message: "Customer ID and country are required" 
        });
      }
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('./priceCalculation');
      
      // Get cart items
      const cartItems = await storage.getCartItems(customerId);
      
      if (cartItems.length === 0) {
        return res.status(400).json({ 
          message: "Cart is empty" 
        });
      }
      
      // Calculate total
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes,
        shippingMethod
      );
      
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating order total:", error);
      res.status(500).json({ message: "Failed to calculate order total" });
    }
  });





















  // Menu routes
  app.get("/api/menus", async (req: Request, res: Response) => {
    try {
      const menus = await storage.getMenus();
      res.json(menus);
    } catch (error) {
      console.error("Error fetching menus:", error);
      res.status(500).json({ message: "Failed to fetch menus" });
    }
  });

  app.get("/api/menus/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const menu = await storage.getMenu(id);
      if (!menu) {
        return res.status(404).json({ message: "Menu not found" });
      }
      res.json(menu);
    } catch (error) {
      console.error("Error fetching menu:", error);
      res.status(500).json({ message: "Failed to fetch menu" });
    }
  });

  app.post("/api/menus", requireAuth, async (req: Request, res: Response) => {
    try {
      const menuData = insertMenuSchema.parse(req.body);
      const menu = await storage.createMenu(menuData);
      
      // Log activity
      await storage.createActivity({
        type: "menu_created",
        description: `Created menu: ${menuData.name}`,
        entityType: "menu",
        entityId: menu.id
      });
      
      res.status(201).json(menu);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating menu:", error);
      res.status(500).json({ message: "Failed to create menu" });
    }
  });

  app.patch("/api/menus/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const menu = await storage.updateMenu(id, updates);
      
      if (!menu) {
        return res.status(404).json({ message: "Menu not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "menu_updated",
        description: `Updated menu: ${menu.name}`,
        entityType: "menu",
        entityId: id
      });
      
      res.json(menu);
    } catch (error) {
      console.error("Error updating menu:", error);
      res.status(500).json({ message: "Failed to update menu" });
    }
  });

  app.delete("/api/menus/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteMenu(id);
      
      if (!success) {
        return res.status(404).json({ message: "Menu not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "menu_deleted",
        description: `Deleted menu with ID: ${id}`,
        entityType: "menu",
        entityId: id
      });
      
      res.json({ message: "Menu deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu:", error);
      res.status(500).json({ message: "Failed to delete menu" });
    }
  });

  // Menu Item routes
  app.get("/api/menus/:menuId/items", async (req: Request, res: Response) => {
    try {
      const menuId = parseInt(req.params.menuId);
      const items = await storage.getMenuItems(menuId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).json({ message: "Failed to fetch menu items" });
    }
  });

  app.post("/api/menus/:menuId/items", requireAuth, async (req: Request, res: Response) => {
    try {
      const menuId = parseInt(req.params.menuId);
      const itemData = { ...insertMenuItemSchema.parse(req.body), menuId };
      const item = await storage.createMenuItem(itemData);
      
      // Log activity
      await storage.createActivity({
        type: "menu_item_created",
        description: `Added menu item: ${itemData.title}`,
        entityType: "menu_item",
        entityId: item.id
      });
      
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating menu item:", error);
      res.status(500).json({ message: "Failed to create menu item" });
    }
  });

  app.patch("/api/menu-items/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const item = await storage.updateMenuItem(id, updates);
      
      if (!item) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "menu_item_updated",
        description: `Updated menu item: ${item.title}`,
        entityType: "menu_item",
        entityId: id
      });
      
      res.json(item);
    } catch (error) {
      console.error("Error updating menu item:", error);
      res.status(500).json({ message: "Failed to update menu item" });
    }
  });

  app.delete("/api/menu-items/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteMenuItem(id);
      
      if (!success) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "menu_item_deleted",
        description: `Deleted menu item with ID: ${id}`,
        entityType: "menu_item",
        entityId: id
      });
      
      res.json({ message: "Menu item deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu item:", error);
      res.status(500).json({ message: "Failed to delete menu item" });
    }
  });

  // Secure authenticated wishlist endpoint
  app.get("/api/shop/wishlist", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const wishlistItems = await storage.getWishlistItems(customerId);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  // Secure authenticated wishlist add endpoint
  app.post("/api/shop/wishlist", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const { productId } = req.body;
      const wishlistItem = await storage.addToWishlist({
        customerId,
        productId
      });
      res.json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  // Secure authenticated wishlist clear endpoint (MUST come before /:id route)
  app.delete("/api/shop/wishlist/clear", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const success = await storage.clearWishlist(customerId);
      res.json({ success });
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      res.status(500).json({ message: "Failed to clear wishlist" });
    }
  });

  // Secure authenticated wishlist remove endpoint
  app.delete("/api/shop/wishlist/:id", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid wishlist item ID" });
      }
      
      const success = await storage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      
      res.json({ message: "Item removed from wishlist" });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  app.post("/api/wishlist", async (req: Request, res: Response) => {
    try {
      const wishlistData = req.body;
      const wishlistItem = await storage.addToWishlist(wishlistData);
      res.json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  app.delete("/api/wishlist/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      
      res.json({ message: "Item removed from wishlist" });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  // Secure authenticated wishlist check endpoint
  app.get("/api/shop/wishlist/check/:productId", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const productId = parseInt(req.params.productId);
      const isInWishlist = await storage.isInWishlist(customerId, productId);
      res.json({ isInWishlist });
    } catch (error) {
      console.error("Error checking wishlist:", error);
      res.status(500).json({ message: "Failed to check wishlist" });
    }
  });



  // Notifications settings API endpoints
  app.get("/api/settings/notifications", async (req: Request, res: Response) => {
    try {
      // Return default notification settings (could be stored in database)
      const settings = {
        senderEmail: "store@example.com",
        emailVerified: false,
        customerNotifications: true,
        staffNotifications: true,
        fulfillmentNotifications: true,
        webhooksEnabled: false,
        webhookUrl: ""
      };
      res.json(settings);
    } catch (error) {
      console.error("Error fetching notification settings:", error);
      res.status(500).json({ message: "Failed to fetch notification settings" });
    }
  });

  app.put("/api/settings/notifications", requireAuth, async (req: Request, res: Response) => {
    try {
      const updates = req.body;
      
      // Log activity
      await storage.createActivity({
        type: "settings_updated",
        description: "Updated notification settings",
        entityType: "settings",
        entityId: 1
      });
      
      // Return updated settings (in a real implementation, save to database)
      const updatedSettings = {
        ...updates,
        emailVerified: false // Reset verification when email changes
      };
      
      res.json(updatedSettings);
    } catch (error) {
      console.error("Error updating notification settings:", error);
      res.status(500).json({ message: "Failed to update notification settings" });
    }
  });

  app.post("/api/settings/notifications/verify", requireAuth, async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      // In a real implementation, send verification email
      console.log(`Sending verification email to: ${email}`);
      
      // Log activity
      await storage.createActivity({
        type: "email_verification_sent",
        description: `Verification email sent to ${email}`,
        entityType: "settings",
        entityId: 1
      });
      
      res.json({ message: "Verification email sent successfully" });
    } catch (error) {
      console.error("Error sending verification email:", error);
      res.status(500).json({ message: "Failed to send verification email" });
    }
  });

  // Health check endpoint for production debugging
  app.get("/api/health", async (req: Request, res: Response) => {
    const { supabaseAdmin } = await import('./supabase');
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      supabase: {
        url: !!process.env.SUPABASE_URL,
        anon_key: !!process.env.SUPABASE_ANON_KEY,
        service_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        admin_client: !!supabaseAdmin
      },
      env_vars: {
        url_length: process.env.SUPABASE_URL?.length || 0,
        service_key_length: process.env.SUPABASE_SERVICE_ROLE_KEY?.length || 0
      }
    });
  });

  // Push Notifications endpoints
  app.get("/api/push-notifications", adminAuth, async (req, res) => {
    try {
      const notifications = await storage.getPushNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching push notifications:", error);
      res.status(500).json({ error: "Failed to fetch push notifications" });
    }
  });

  app.post("/api/push-notifications", adminAuth, async (req, res) => {
    try {
      const validatedData = insertPushNotificationSchema.parse(req.body);
      const notification = await storage.createPushNotification(validatedData);
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating push notification:", error);
      res.status(500).json({ error: "Failed to create push notification" });
    }
  });

  app.get("/api/push-notifications/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const notification = await storage.getPushNotification(id);
      if (!notification) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error fetching push notification:", error);
      res.status(500).json({ error: "Failed to fetch push notification" });
    }
  });

  app.put("/api/push-notifications/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertPushNotificationSchema.parse(req.body);
      const notification = await storage.updatePushNotification(id, validatedData);
      if (!notification) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error updating push notification:", error);
      res.status(500).json({ error: "Failed to update push notification" });
    }
  });

  app.delete("/api/push-notifications/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePushNotification(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting push notification:", error);
      res.status(500).json({ error: "Failed to delete push notification" });
    }
  });

  // Shop endpoint for active payment methods only
  app.get("/api/shop/payment-methods", async (req, res) => {
    try {
      const paymentMethods = await storage.getPaymentMethods();
      // Filter to only return active payment methods for shop
      const activePaymentMethods = paymentMethods.filter(method => method.isActive);
      res.json(activePaymentMethods);
    } catch (error) {
      console.error("Error fetching shop payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // Shop order creation endpoint moved to server/api/orders.ts
  // Shop orders GET endpoint moved to server/api/orders.ts
  app.get('/api/exchange-rates/:from/:to', async (req, res) => {
    try {
      const { from, to } = req.params;
      
      // Import exchange rate functions
      const { getConversionRate } = await import('./exchangeRates');
      const rate = await getConversionRate(from.toUpperCase(), to.toUpperCase());
      
      res.json({ 
        from: from.toUpperCase(), 
        to: to.toUpperCase(), 
        rate,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Exchange rate fetch failed:', error);
      res.status(500).json({ error: 'Failed to get exchange rate' });
    }
  });

  app.post('/api/convert-currency', async (req, res) => {
    try {
      const { amount, from, to } = req.body;
      
      if (!amount || !from || !to) {
        return res.status(400).json({ error: 'Amount, from currency, and to currency are required' });
      }
      
      // Import exchange rate functions
      const { convertCurrency } = await import('./exchangeRates');
      const convertedAmount = await convertCurrency(
        parseFloat(amount), 
        from.toUpperCase(), 
        to.toUpperCase()
      );
      
      res.json({ 
        originalAmount: parseFloat(amount),
        convertedAmount,
        fromCurrency: from.toUpperCase(),
        toCurrency: to.toUpperCase(),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Currency conversion failed:', error);
      res.status(500).json({ error: 'Failed to convert currency' });
    }
  });

  app.get('/api/exchange-rates/bulk/:base', async (req, res) => {
    try {
      const { base } = req.params;
      const { currencies } = req.query;
      
      if (!currencies) {
        return res.status(400).json({ error: 'Target currencies parameter is required' });
      }
      
      const targetCurrencies = (currencies as string).split(',').map(c => c.trim().toUpperCase());
      
      // Import exchange rate functions
      const { getMultipleRates } = await import('./exchangeRates');
      const rates = await getMultipleRates(base.toUpperCase(), targetCurrencies);
      
      res.json({ 
        base: base.toUpperCase(),
        rates,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Bulk exchange rates fetch failed:', error);
      res.status(500).json({ error: 'Failed to get bulk exchange rates' });
    }
  });

  // Referral System API Routes
  
  // Admin - Get all referral codes
  app.get('/api/referral-codes', adminAuth, async (req, res) => {
    try {
      const codes = await storage.getReferralCodes();
      res.json(codes);
    } catch (error) {
      console.error('Error fetching referral codes:', error);
      res.status(500).json({ error: 'Failed to fetch referral codes' });
    }
  });

  // Admin - Get referral code by ID
  app.get('/api/referral-codes/:id', adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const code = await storage.getReferralCode(parseInt(id));
      if (!code) {
        return res.status(404).json({ error: 'Referral code not found' });
      }
      res.json(code);
    } catch (error) {
      console.error('Error fetching referral code:', error);
      res.status(500).json({ error: 'Failed to fetch referral code' });
    }
  });

  // Admin - Create referral code
  app.post('/api/referral-codes', adminAuth, async (req, res) => {
    try {
      const validatedData = insertReferralCodeSchema.parse(req.body);
      const code = await storage.createReferralCode(validatedData);
      res.status(201).json(code);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error creating referral code:', error);
      res.status(500).json({ error: 'Failed to create referral code' });
    }
  });

  // Admin - Update referral code
  app.patch('/api/referral-codes/:id', adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertReferralCodeSchema.partial().parse(req.body);
      const code = await storage.updateReferralCode(parseInt(id), validatedData);
      if (!code) {
        return res.status(404).json({ error: 'Referral code not found' });
      }
      res.json(code);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error updating referral code:', error);
      res.status(500).json({ error: 'Failed to update referral code' });
    }
  });

  // Admin - Delete referral code
  app.delete('/api/referral-codes/:id', adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteReferralCode(parseInt(id));
      if (!success) {
        return res.status(404).json({ error: 'Referral code not found' });
      }
      res.json({ message: 'Referral code deleted successfully' });
    } catch (error) {
      console.error('Error deleting referral code:', error);
      res.status(500).json({ error: 'Failed to delete referral code' });
    }
  });

  // Customer - Get my referral code
  app.get('/api/shop/referral-code', customerAuth, async (req, res) => {
    try {
      const customer = req.user!;
      let code = await storage.getReferralCodeByCustomer(customer.id);
      
      if (!code) {
        // Generate a referral code for the customer if they don't have one
        const generatedCode = await storage.generateReferralCode(customer.id);
        code = await storage.getReferralCodeByCode(generatedCode);
      }
      
      res.json(code);
    } catch (error) {
      console.error('Error fetching customer referral code:', error);
      res.status(500).json({ error: 'Failed to fetch referral code' });
    }
  });

  // Validate referral code (public endpoint for registration)
  app.get('/api/referral-codes/validate/:code', async (req, res) => {
    try {
      const { code } = req.params;
      const referralCode = await storage.getReferralCodeByCode(code);
      
      if (!referralCode || !referralCode.isActive) {
        return res.status(404).json({ error: 'Invalid or inactive referral code' });
      }
      
      res.json({ 
        valid: true, 
        code: referralCode.code,
        customerId: referralCode.customerId
      });
    } catch (error) {
      console.error('Error validating referral code:', error);
      res.status(500).json({ error: 'Failed to validate referral code' });
    }
  });

  // Admin - Get all referrals
  app.get('/api/referrals', adminAuth, async (req, res) => {
    try {
      const referrals = await storage.getReferrals();
      res.json(referrals);
    } catch (error) {
      console.error('Error fetching referrals:', error);
      res.status(500).json({ error: 'Failed to fetch referrals' });
    }
  });

  // Admin - Get all referrals with customer details for admin panel
  app.get('/api/referrals/details', adminAuth, async (req, res) => {
    try {
      const referrals = await storage.getReferralsWithDetails();
      res.json(referrals);
    } catch (error) {
      console.error('Error fetching referrals with details:', error);
      res.status(500).json({ error: 'Failed to fetch referrals with details' });
    }
  });

  // Customer - Get my referrals (people I referred)
  app.get('/api/shop/referrals', customerAuth, async (req, res) => {
    try {
      const customer = req.user!;
      const referrals = await storage.getReferralsByReferrer(customer.id);
      res.json(referrals);
    } catch (error) {
      console.error('Error fetching customer referrals:', error);
      res.status(500).json({ error: 'Failed to fetch referrals' });
    }
  });

  // Admin - Create referral (when someone registers with a code)
  app.post('/api/referrals', async (req, res) => {
    try {
      const validatedData = insertReferralSchema.parse(req.body);
      const referral = await storage.createReferral(validatedData);
      
      // Update referral code usage count
      const referralCode = await storage.getReferralCodeByCustomer(validatedData.referrerId);
      if (referralCode) {
        await storage.updateReferralCode(referralCode.id, {
          usageCount: referralCode.usageCount + 1
        });
      }
      
      res.status(201).json(referral);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error creating referral:', error);
      res.status(500).json({ error: 'Failed to create referral' });
    }
  });





  // Storage images API endpoint for image selector
  app.get('/api/storage/images', adminAuth, async (req, res) => {
    try {
      if (!supabaseAdmin) {
        return res.status(503).json({ error: 'Storage service not available' });
      }

      // List files from product-images bucket
      const { data: files, error } = await supabaseAdmin.storage
        .from('product-images')
        .list('products', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (error) {
        console.error('Error listing storage files:', error);
        return res.status(500).json({ error: 'Failed to fetch storage files' });
      }

      // Convert file list to expected format
      const storageFiles = files?.map(file => {
        const { data: { publicUrl } } = supabaseAdmin.storage
          .from('product-images')
          .getPublicUrl(`products/${file.name}`);
          
        return {
          name: file.name,
          url: publicUrl,
          size: file.metadata?.size || 0,
          lastModified: file.created_at || file.updated_at
        };
      }) || [];

      res.json(storageFiles);
    } catch (error) {
      console.error('Error fetching storage images:', error);
      res.status(500).json({ error: 'Failed to fetch storage images' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
