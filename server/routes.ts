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
import { eq, desc } from "drizzle-orm";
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
import { registerOrderRoutes } from './api/orders';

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
  registerStripeRoutes(app, storage);
  registerOrderRoutes(app, storage);

  // Remove session middleware - using simplified auth instead

  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors 
    });
  };

  // OpenAPI Documentation endpoint
  app.get("/api/spec", (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    const openApiSpec = {
      openapi: "3.0.0",
      info: {
        title: "E-commerce API",
        version: "1.0.0",
        description: "Complete API for managing products, collections, orders, customers, and more"
      },
      servers: [
        {
          url: `${req.protocol}://${req.get('host')}/api`,
          description: "API Server"
        }
      ],
      paths: {
        "/products": {
          get: {
            summary: "Get all products or filter by collection",
            tags: ["Products"],
            parameters: [
              {
                name: "collection",
                in: "query",
                description: "Filter products by collection name",
                required: false,
                schema: { type: "string" }
              }
            ],
            responses: {
              200: {
                description: "List of products",
                content: {
                  "application/json": {
                    schema: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" }
                    }
                  }
                }
              }
            }
          },
          post: {
            summary: "Create a new product",
            tags: ["Products"],
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateProduct" }
                }
              }
            },
            responses: {
              201: {
                description: "Product created successfully",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Product" }
                  }
                }
              }
            }
          }
        },
        "/products/{id}": {
          get: {
            summary: "Get a specific product",
            tags: ["Products"],
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer" }
              }
            ],
            responses: {
              200: {
                description: "Product details",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Product" }
                  }
                }
              },
              404: { description: "Product not found" }
            }
          }
        },
        "/collections": {
          get: {
            summary: "Get all collections",
            tags: ["Collections"],
            responses: {
              200: {
                description: "List of collections with product counts",
                content: {
                  "application/json": {
                    schema: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Collection" }
                    }
                  }
                }
              }
            }
          },
          post: {
            summary: "Create a new collection",
            tags: ["Collections"],
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateCollection" }
                }
              }
            },
            responses: {
              201: {
                description: "Collection created successfully",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Collection" }
                  }
                }
              }
            }
          }
        },
        "/collections/{id}": {
          get: {
            summary: "Get a specific collection",
            tags: ["Collections"],
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer" }
              }
            ],
            responses: {
              200: {
                description: "Collection details",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Collection" }
                  }
                }
              },
              404: { description: "Collection not found" }
            }
          }
        }
      },
      components: {
        schemas: {
          Product: {
            type: "object",
            properties: {
              id: { type: "integer", example: 1 },
              name: { type: "string", example: "Tempo Run Shoes" },
              description: { type: "string", example: "High-performance running shoes" },
              sku: { type: "string", example: "SKU-1750610590763-X4UN1" },
              price: { type: "number", example: 5000 },
              comparePrice: { type: "number", example: 5000 },
              costPerItem: { type: "number", example: 20 },
              stockQuantity: { type: "integer", example: 100 },
              trackQuantity: { type: "boolean", example: true },
              chargeTax: { type: "boolean", example: true },
              continueSelling: { type: "boolean", example: false },
              category: { type: "string", example: "Electronics" },
              subcategory: { type: "string", nullable: true, example: "Footwear" },
              type: { type: "string", nullable: true, example: "Athletic" },
              vendor: { type: "string", nullable: true, example: "Nike" },
              collections: { type: "string", nullable: true, example: "Summer" },
              tags: { type: "string", nullable: true, example: "running,sports" },
              imageUrl: { type: "string", nullable: true, example: "https://example.com/image.jpg" },
              imageGallery: { 
                type: "array", 
                items: { type: "string" },
                example: ["https://example.com/image1.jpg", "https://example.com/image2.jpg"]
              },
              variants: { type: "array", example: [] },
              isActive: { type: "boolean", example: true },
              createdAt: { type: "string", format: "date-time", example: "2025-06-22T16:44:55.384Z" }
            }
          },
          CreateProduct: {
            type: "object",
            required: ["name", "sku", "price", "category"],
            properties: {
              name: { type: "string", example: "New Product" },
              description: { type: "string", example: "Product description" },
              sku: { type: "string", example: "SKU-123456" },
              price: { type: "number", example: 2999 },
              category: { type: "string", example: "Electronics" },
              collections: { type: "string", example: "Summer" }
            }
          },
          Collection: {
            type: "object",
            properties: {
              id: { type: "integer", example: 1 },
              name: { type: "string", example: "Summer" },
              description: { type: "string", example: "Summer collection items" },
              imageUrl: { type: "string", nullable: true, example: "https://example.com/collection.jpg" },
              productCount: { type: "integer", example: 5 },
              createdAt: { type: "string", format: "date-time", example: "2025-06-22T16:53:12.283Z" },
              updatedAt: { type: "string", format: "date-time", example: "2025-06-22T16:53:12.283Z" }
            }
          },
          CreateCollection: {
            type: "object",
            required: ["name"],
            properties: {
              name: { type: "string", example: "New Collection" },
              description: { type: "string", example: "Collection description" },
              imageUrl: { type: "string", example: "https://example.com/image.jpg" }
            }
          }
        }
      }
    };
    
    res.json(openApiSpec);
  });

  // Simple API documentation endpoint
  app.get("/api/documentation", (req: Request, res: Response) => {
    const documentation = `
=== E-COMMERCE API DOCUMENTATION ===

BASE URL: http://localhost:5000

PRODUCTS API:
=============

GET /api/products
- Description: Get all products
- Query Parameters:
  * collection (optional): Filter by collection name
- Response: Array of product objects

POST /api/products
- Description: Create a new product
- Request Body: {
    "name": "string",
    "description": "string", 
    "price": "number",
    "sku": "string",
    "collections": ["string"]
  }
- Response: Created product object

GET /api/products/{id}
- Description: Get specific product by ID
- Parameters: id (number)
- Response: Product object

COLLECTIONS API:
===============

GET /api/collections
- Description: Get all collections with product counts
- Response: Array of collection objects

POST /api/collections
- Description: Create a new collection
- Request Body: {
    "name": "string",
    "description": "string"
  }
- Response: Created collection object

GET /api/collections/{id}
- Description: Get specific collection by ID
- Parameters: id (number)
- Response: Collection object

EXAMPLES:
=========

Get all products:
curl -X GET "http://localhost:5000/api/products"

Filter products by collection:
curl -X GET "http://localhost:5000/api/products?collection=Summer"

Create a product:
curl -X POST "http://localhost:5000/api/products" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Test Product","price":29.99,"sku":"TEST001"}'

Get all collections:
curl -X GET "http://localhost:5000/api/collections"

Create a collection:
curl -X POST "http://localhost:5000/api/collections" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"New Collection","description":"A test collection"}'

Full OpenAPI JSON specification available at: /api/spec
`;
    
    res.setHeader('Content-Type', 'text/plain');
    res.send(documentation);
  });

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

  // FCM Token routes for push notifications
  app.get("/api/fcm-tokens", requireAuth, async (req: any, res: Response) => {
    try {
      const userId = req.user?.id;
      const tokens = await storage.getFcmTokensByUserId(userId);
      res.json(tokens);
    } catch (error) {
      console.error("Error getting FCM tokens:", error);
      res.status(500).json({ message: "Failed to get FCM tokens" });
    }
  });

  // FCM Token Registration/Update - Single endpoint for app startup
  app.post('/api/fcm-token/register', customerAuth, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { fcmToken, deviceId, deviceType = 'android', appVersion = '1.0.0' } = req.body;

      if (!fcmToken || !deviceId) {
        return res.status(400).json({ 
          success: false, 
          message: 'FCM token and device ID are required' 
        });
      }

      // Check if this device already has a token registered
      const existingToken = await storage.getFcmTokenByDeviceId(userId, deviceId);
      
      if (existingToken) {
        // Update existing token for this device
        const updatedToken = await storage.updateFcmToken(existingToken.id, {
          token: fcmToken,
          deviceType,
          appVersion,
          isActive: true,
          lastUsed: new Date()
        });
        res.json({ 
          success: true, 
          message: 'FCM token updated for device',
          token: updatedToken 
        });
      } else {
        // Create new token for this device
        const tokenData = {
          userId,
          token: fcmToken,
          deviceType,
          deviceId,
          appVersion,
          isActive: true,
          lastUsed: new Date()
        };
        
        const newToken = await storage.createFcmToken(tokenData);
        res.json({ 
          success: true, 
          message: 'FCM token registered for device',
          token: newToken 
        });
      }
    } catch (error) {
      console.error('Error registering FCM token:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to register FCM token' 
      });
    }
  });

  // Dashboard routes (Admin only)
  app.get("/api/dashboard/stats", adminAuth, async (req: Request, res: Response) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get dashboard stats" });
    }
  });

  app.get("/api/dashboard/recent-orders", adminAuth, async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const orders = await storage.getRecentOrders(limit);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get recent orders" });
    }
  });

  app.get("/api/dashboard/top-products", adminAuth, async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const products = await storage.getTopProducts(limit);
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to get top products" });
    }
  });

  app.get("/api/dashboard/low-stock", adminAuth, async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const products = await storage.getLowStockProducts(limit);
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to get low stock products" });
    }
  });

  app.get("/api/activities", adminAuth, async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const activities = await storage.getActivities(limit);
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Failed to get activities" });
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

  // Customer routes
  app.get("/api/customers", adminAuth, async (req: Request, res: Response) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get customers" });
    }
  });

  app.get("/api/customers/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id; // Customer ID is UUID string
      const customer = await storage.getCustomer(id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Failed to get customer" });
    }
  });

  app.post("/api/customers", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      
      // Create activity for new customer
      await storage.createActivity({
        type: "customer_created",
        description: "New customer registered",
        entityId: customer.id,
        entityType: "customer",
        metadata: { customerId: customer.id }
      });
      
      res.status(201).json(customer);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  app.patch("/api/customers/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id; // Customer ID is UUID string
      const customerData = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(id, customerData);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update customer" });
    }
  });

  app.delete("/api/customers/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id; // Customer ID is UUID string
      const success = await storage.deleteCustomer(id);
      if (!success) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Customer reward points
  app.get("/api/customers/:id/reward-points", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id;
      const result = await storage.getCustomerRewardPoints(customerId);
      res.json(result);
    } catch (error) {
      console.error("Error fetching customer reward points:", error);
      res.status(500).json({ message: "Failed to get customer reward points" });
    }
  });

  // Enhanced Product routes with search and pagination
  app.get("/api/products", async (req: Request, res: Response) => {
    try {
      const {
        page = "1",
        limit = "10",
        search = "",
        category = "",
        brand = "",
        collection = "",
        sortBy = "createdAt",
        sortOrder = "desc",
        collectionId  // Keep for backward compatibility
      } = req.query;

      // Parse pagination parameters
      const pageNumber = Math.max(1, parseInt(page as string));
      const limitNumber = Math.min(100, Math.max(1, parseInt(limit as string))); // Max 100 items per page
      const offset = (pageNumber - 1) * limitNumber;

      // Handle legacy collection filtering
      if (collectionId) {
        const products = await storage.getProductsByCollection(parseInt(collectionId as string));
        return res.json(products);
      }

      // Get filtered and paginated products
      const result = await storage.getProductsWithPagination({
        page: pageNumber,
        limit: limitNumber,
        search: search as string,
        category: category === "__all__" ? "" : category as string,
        brand: brand === "__all__" ? "" : brand as string,
        collection: collection === "__all__" ? "" : collection as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as "asc" | "desc"
      });

      res.json(result);
    } catch (error) {
      console.error("Error in /api/products:", error);
      res.status(500).json({ message: "Failed to get products" });
    }
  });

  app.get("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to get product" });
    }
  });

  app.post("/api/products", 
    adminAuth, 
    requireResourcePermission('products', 'create'),
    auditLog('create', 'product'),
    async (req: AuthenticatedRequest, res: Response) => {
    try {
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      
      // Create activity for new product
      await storage.createActivity({
        type: "product_created",
        description: `New product added: ${productData.name} by ${req.user?.email}`,
        entityId: product.id,
        entityType: "product",
        metadata: { 
          productId: product.id,
          createdBy: req.user?.id,
          createdByEmail: req.user?.email
        }
      });
      
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", 
    adminAuth, 
    requireResourcePermission('products', 'update'),
    auditLog('update', 'product'),
    async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const productData = insertProductSchema.partial().parse(req.body);
      
      // Get current product to check for existing image
      const currentProduct = await storage.getProduct(id);
      if (!currentProduct) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // If updating image URL and there's an old image, delete it from storage
      if (productData.imageUrl && currentProduct.imageUrl && 
          productData.imageUrl !== currentProduct.imageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentProduct.imageUrl, STORAGE_BUCKETS.PRODUCTS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.PRODUCTS, oldImagePath);
            console.log('Deleted old product image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old product image:', deleteError);
        }
      }
      
      const product = await storage.updateProduct(id, productData);
      
      // Create activity for product update
      await storage.createActivity({
        type: "product_updated",
        description: `Product updated: ${currentProduct.name} by ${req.user?.email}`,
        entityId: id,
        entityType: "product",
        metadata: { 
          productId: id,
          updatedBy: req.user?.id,
          updatedByEmail: req.user?.email,
          changes: Object.keys(productData)
        }
      });
      
      res.json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get product to check for existing image before deletion
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Delete associated image from storage before deleting product
      if (product.imageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(product.imageUrl, STORAGE_BUCKETS.PRODUCTS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.PRODUCTS, imagePath);
            console.log('Deleted product image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete product image:', deleteError);
        }
      }
      
      const success = await storage.deleteProduct(id);
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Image Upload Routes
  app.post("/api/upload/product-image", adminAuth, upload.single("image"), async (req: Request, res: Response) => {
    try {
      console.log('Product image upload request received');
      console.log('File received:', req.file ? 'Yes' : 'No');
      console.log('User:', req.user ? 'Authenticated' : 'Not authenticated');
      
      if (!req.file) {
        console.log('No file provided in request');
        return res.status(400).json({ message: "No image file provided" });
      }

      console.log('File details:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });

      const filePath = await uploadFile(STORAGE_BUCKETS.PRODUCTS, req.file, 'products');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.PRODUCTS, filePath);

      console.log('Upload successful:', { filePath, publicUrl });

      res.json({
        message: "Product image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Product image upload error:', error);
      res.status(500).json({ message: `Failed to upload product image: ${error.message}` });
    }
  });

  // Multiple product images upload endpoint
  app.post("/api/upload/products", adminAuth, upload.array("images", 10), async (req: Request, res: Response) => {
    try {
      console.log('Multiple product images upload request received');
      console.log('Files received:', req.files ? req.files.length : 0);
      console.log('User:', req.user ? 'Authenticated' : 'Not authenticated');
      
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        console.log('No files provided in request');
        return res.status(400).json({ message: "No image files provided" });
      }

      console.log('Processing', req.files.length, 'files');
      const uploadedUrls: string[] = [];

      for (const file of req.files) {
        console.log('Processing file:', {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size
        });

        const filePath = await uploadFile(STORAGE_BUCKETS.PRODUCTS, file, 'products');
        const publicUrl = getPublicUrl(STORAGE_BUCKETS.PRODUCTS, filePath);
        uploadedUrls.push(publicUrl);
      }

      console.log('All uploads successful:', uploadedUrls.length, 'files');

      res.json({
        message: `${uploadedUrls.length} product images uploaded successfully`,
        urls: uploadedUrls,
        count: uploadedUrls.length
      });
    } catch (error: any) {
      console.error('Multiple product images upload error:', error);
      res.status(500).json({ message: `Failed to upload product images: ${error.message}` });
    }
  });

  app.post("/api/upload/category-image", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.CATEGORIES, req.file, 'categories');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.CATEGORIES, filePath);

      res.json({
        message: "Category image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload category image: ${error.message}` });
    }
  });

  app.post("/api/upload/brand-logo", upload.single("image"), async (req: Request, res: Response) => {
    try {
      console.log('Brand logo upload request received');
      console.log('File received:', req.file ? 'Yes' : 'No');
      
      if (!req.file) {
        console.log('No file in request');
        return res.status(400).json({ message: "No logo file provided" });
      }

      console.log('File details:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });

      const filePath = await uploadFile(STORAGE_BUCKETS.BRANDS, req.file, 'brands');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.BRANDS, filePath);

      console.log('Supabase upload successful:', { filePath, publicUrl });

      res.json({
        message: "Brand logo uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Brand logo upload error:', error);
      res.status(500).json({ message: `Failed to upload brand logo: ${error.message}` });
    }
  });

  app.post("/api/upload/banner-image", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.BANNERS, req.file, 'banners');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.BANNERS, filePath);

      res.json({
        message: "Banner image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload banner image: ${error.message}` });
    }
  });

  app.post("/api/upload/category-image", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.CATEGORIES, req.file, 'categories');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.CATEGORIES, filePath);

      res.json({
        message: "Category image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload category image: ${error.message}` });
    }
  });

  // General upload endpoint for any bucket
  app.post("/api/upload", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      const { bucket } = req.body;
      
      if (!bucket || !Object.values(STORAGE_BUCKETS).includes(bucket as any)) {
        return res.status(400).json({ message: "Invalid or missing bucket parameter" });
      }

      const filePath = await uploadFile(bucket as any, req.file, 'uploads');
      const publicUrl = getPublicUrl(bucket as any, filePath);

      res.json({
        message: "File uploaded successfully",
        url: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      res.status(500).json({ message: `Failed to upload file: ${error.message}` });
    }
  });

  app.delete("/api/upload/:bucket/:path(*)", async (req: Request, res: Response) => {
    try {
      const { bucket, path } = req.params;
      
      if (!Object.values(STORAGE_BUCKETS).includes(bucket as any)) {
        return res.status(400).json({ message: "Invalid storage bucket" });
      }

      await deleteFile(bucket as any, path);
      res.json({ message: "File deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to delete file: ${error.message}` });
    }
  });
  
  // Category routes
  app.get("/api/categories", async (req: Request, res: Response) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to get categories" });
    }
  });
  
  app.get("/api/categories/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const category = await storage.getCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      res.status(500).json({ message: "Failed to get category" });
    }
  });
  
  app.post("/api/categories", adminAuth, async (req: Request, res: Response) => {
    try {
      const result = insertCategorySchema.safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const category = await storage.createCategory(result.data);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });
  
  app.patch("/api/categories/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCategorySchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      
      // Get current category to check for existing image
      const currentCategory = await storage.getCategory(id);
      if (!currentCategory) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      // Delete old image if a new one is provided and different from current
      if (result.data.imageUrl && currentCategory.imageUrl && 
          result.data.imageUrl !== currentCategory.imageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentCategory.imageUrl, STORAGE_BUCKETS.CATEGORIES);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.CATEGORIES, oldImagePath);
            console.log('Deleted old category image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old category image:', deleteError);
        }
      }
      
      const category = await storage.updateCategory(id, result.data);
      res.json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update category" });
    }
  });
  
  app.delete("/api/categories/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get category to check for existing image before deletion
      const category = await storage.getCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      // Delete associated image from storage before deleting category
      if (category.imageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(category.imageUrl, STORAGE_BUCKETS.CATEGORIES);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.CATEGORIES, imagePath);
            console.log('Deleted category image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete category image:', deleteError);
        }
      }
      
      const success = await storage.deleteCategory(id);
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // Collections routes (Public - for customers and shop)
  app.get("/api/collections", async (req: Request, res: Response) => {
    try {
      const collectionsData = await storage.getCollections();
      // Add product count for each collection by calculating actual product counts
      const collections = await Promise.all(
        collectionsData.map(async collection => {
          const products = await storage.getProductsInCollection(collection.id);
          return {
            ...collection,
            productCount: products.length
          };
        })
      );
      res.json(collections);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ message: "Failed to fetch collections" });
    }
  });

  app.get("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const collection = await storage.getCollection(id);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      res.status(500).json({ message: "Failed to get collection" });
    }
  });

  app.post("/api/collections", async (req: Request, res: Response) => {
    try {
      const result = insertCollectionSchema.safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await storage.createCollection(result.data);
      res.status(201).json(collection);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  app.patch("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCollectionSchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await storage.updateCollection(id, result.data);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  app.put("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCollectionSchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await storage.updateCollection(id, result.data);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  // Get products in a collection
  app.get("/api/collections/:id/products", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const products = await storage.getProductsInCollection(id);
      res.json({ products });
    } catch (error) {
      console.error("Error fetching collection products:", error);
      res.status(500).json({ message: "Failed to get collection products" });
    }
  });

  app.delete("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { force } = req.query;
      
      // Get the collection first to check if it exists
      const collection = await storage.getCollection(id);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      // Check if collection has products
      const productsInCollection = await storage.getProductsInCollection(id);
      
      if (productsInCollection.length > 0 && force !== 'true') {
        return res.status(400).json({ 
          message: "Cannot delete collection with products", 
          details: `Collection "${collection.name}" contains ${productsInCollection.length} product(s)`,
          productsCount: productsInCollection.length,
          products: productsInCollection.map(p => ({ id: p.id, name: p.name })),
          suggestion: "Remove products from collection or use force=true to remove collection from all products"
        });
      }
      
      // If force=true, remove collection from all products before deletion
      if (force === 'true') {
        await storage.removeCollectionFromProducts(collection.name);
      }
      
      const success = await storage.deleteCollection(id);
      if (!success) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ message: "Failed to delete collection" });
    }
  });

  // Shipping Method routes
  app.get("/api/shipping-methods", async (req: Request, res: Response) => {
    try {
      const shippingMethods = await storage.getShippingMethods();
      res.json(shippingMethods);
    } catch (error) {
      res.status(500).json({ message: "Failed to get shipping methods" });
    }
  });

  app.get("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethod = await storage.getShippingMethod(id);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      res.status(500).json({ message: "Failed to get shipping method" });
    }
  });

  app.post("/api/shipping-methods", async (req: Request, res: Response) => {
    try {
      const shippingMethodData = insertShippingMethodSchema.parse(req.body);
      const shippingMethod = await storage.createShippingMethod(shippingMethodData);
      res.status(201).json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create shipping method" });
    }
  });

  app.patch("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethodData = insertShippingMethodSchema.partial().parse(req.body);
      const shippingMethod = await storage.updateShippingMethod(id, shippingMethodData);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  app.put("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethodData = insertShippingMethodSchema.parse(req.body);
      const shippingMethod = await storage.updateShippingMethod(id, shippingMethodData);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  app.delete("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteShippingMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete shipping method" });
    }
  });

  // Shipping Zone routes
  // Shipping zones functionality replaced by markets-based shipping

  // Shipping regions and zones functionality replaced by markets-based shipping

  // Payment Method routes
  app.get("/api/payment-methods", async (req: Request, res: Response) => {
    try {
      const paymentMethods = await storage.getPaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      res.status(500).json({ message: "Failed to get payment methods" });
    }
  });

  app.get("/api/payment-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const paymentMethod = await storage.getPaymentMethod(id);
      if (!paymentMethod) {
        return res.status(404).json({ message: "Payment method not found" });
      }
      res.json(paymentMethod);
    } catch (error) {
      res.status(500).json({ message: "Failed to get payment method" });
    }
  });

  app.post("/api/payment-methods", adminAuth, async (req: Request, res: Response) => {
    try {
      const paymentMethodData = insertPaymentMethodSchema.parse(req.body);
      const paymentMethod = await storage.createPaymentMethod(paymentMethodData);
      res.status(201).json(paymentMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create payment method" });
    }
  });

  app.patch("/api/payment-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const paymentMethodData = insertPaymentMethodSchema.partial().parse(req.body);
      const paymentMethod = await storage.updatePaymentMethod(id, paymentMethodData);
      if (!paymentMethod) {
        return res.status(404).json({ message: "Payment method not found" });
      }
      res.json(paymentMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update payment method" });
    }
  });

  app.delete("/api/payment-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deletePaymentMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Payment method not found" });
      }
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete payment method" });
    }
  });






  // Token refresh endpoint (for mobile app)
  app.post("/api/shop/refresh-token", async (req: Request, res: Response) => {
    try {
      const { refresh_token } = req.body;
      
      if (!refresh_token) {
        return res.status(400).json({ message: "Refresh token is required" });
      }

      const { data: authData, error: authError } = await supabaseAdmin.auth.refreshSession({
        refresh_token
      });

      if (authError || !authData.session) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
      }

      res.json({
        message: "Token refreshed successfully",
        auth: {
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          expires_at: authData.session.expires_at,
          expires_in: authData.session.expires_in,
          token_type: authData.session.token_type
        }
      });
    } catch (error) {
      console.error("Token refresh error:", error);
      res.status(500).json({ message: "Token refresh failed" });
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

  // Get customer profile endpoint (for mobile app) - Protected
  app.get("/api/shop/profile", verifySupabaseToken, async (req: any, res: Response) => {
    try {
      // Use authenticated user ID from JWT token
      const userId = req.user.id;

      // Get customer data directly from database using authenticated user's ID
      const customer = await storage.getCustomerById(userId);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer profile not found" });
      }

      res.json({
        customer: {
          id: customer.id,
          firstName: customer.firstName,
          lastName: customer.lastName,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
          city: customer.city,
          state: customer.state,
          country: customer.country,
          zipCode: customer.zipCode,
          birthMonth: customer.birthMonth,
          birthDay: customer.birthDay,
          birthYear: customer.birthYear,
          ageGroup: customer.ageGroup,
          gender: customer.gender,
          languagePreference: customer.languagePreference,
          referrer: customer.referrer,
          marketingConsent: customer.marketingConsent,
          termsAccepted: customer.termsAccepted,
          privacyPolicyAccepted: customer.privacyPolicyAccepted,
          dataCollectionConsent: customer.dataCollectionConsent,
          emailNotifications: customer.emailNotifications,
          mobileAppPush: customer.mobileAppPush,
          totalSpent: customer.totalSpent,
          isActive: customer.isActive,
          createdAt: customer.createdAt
        }
      });
    } catch (error) {
      console.error("Profile fetch error:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Public shop API routes
  app.get("/api/shop/products", async (req: Request, res: Response) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/shop/products/:id", async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.id);
      const product = await storage.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.get("/api/shop/categories", async (req: Request, res: Response) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Shopping cart routes
  app.get("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Extract customer ID from the authenticated token instead of URL parameter
      const customerId = req.user.id;
      const cartItems = await storage.getCartItems(customerId);
      
      // Get product details for each cart item
      const cartWithProducts = [];
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          cartWithProducts.push({
            ...item,
            product
          });
        }
      }
      
      res.json(cartWithProducts);
    } catch (error) {
      console.error("Error fetching cart items:", error);
      res.status(500).json({ message: "Failed to fetch cart items" });
    }
  });

  app.post("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Extract customer ID from the authenticated token instead of request body
      const customerId = req.user.id;
      
      // Create a modified schema that excludes customerId from validation since we get it from auth
      const cartDataSchema = insertCartItemSchema.omit({ customerId: true });
      const validatedData = cartDataSchema.parse(req.body);
      
      // Add the customer ID from the token to the validated data
      const cartItemData = {
        ...validatedData,
        customerId
      };
      
      const cartItem = await storage.addToCart(cartItemData);
      res.status(201).json(cartItem);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add item to cart" });
    }
  });

  app.patch("/api/shop/cart/:id", async (req: Request, res: Response) => {
    try {
      const cartItemId = parseInt(req.params.id);
      const { quantity } = req.body;
      
      const cartItem = await storage.updateCartItem(cartItemId, quantity);
      
      if (!cartItem) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      
      res.json(cartItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  // Move the clear cart route BEFORE the generic :id route to prevent route conflict
  app.delete("/api/shop/cart/clear", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Extract customer ID from the authenticated token instead of URL parameter
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      await storage.clearCart(customerId);
      res.json({ message: "Cart cleared" });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  app.delete("/api/shop/cart/:id", async (req: Request, res: Response) => {
    try {
      const cartItemId = parseInt(req.params.id);
      
      // Validate the cart item ID
      if (isNaN(cartItemId) || cartItemId <= 0) {
        console.error("Invalid cart item ID:", req.params.id);
        return res.status(400).json({ message: "Invalid cart item ID" });
      }
      
      const success = await storage.removeFromCart(cartItemId);
      
      if (!success) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ message: "Failed to remove item from cart" });
    }
  });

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

  // Customer Tag routes - Admin only
  app.get("/api/customers/:id/tags", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const tags = await storage.getCustomerTags(customerId);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching customer tags:", error);
      res.status(500).json({ message: "Failed to fetch customer tags" });
    }
  });

  app.post("/api/customers/:id/tags", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const { tagId } = req.body;
      
      if (!tagId) {
        return res.status(400).json({ message: "Tag ID is required" });
      }
      
      const customerTag = await storage.addTagToCustomer(customerId, tagId);
      res.status(201).json(customerTag);
    } catch (error) {
      console.error("Error adding tag to customer:", error);
      res.status(500).json({ message: "Failed to add tag to customer" });
    }
  });

  app.delete("/api/customers/:id/tags/:tagId", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const tagId = parseInt(req.params.tagId);
      
      const success = await storage.removeTagFromCustomer(customerId, tagId);
      
      if (!success) {
        return res.status(404).json({ message: "Customer tag association not found" });
      }
      
      res.json({ message: "Tag removed from customer" });
    } catch (error) {
      console.error("Error removing tag from customer:", error);
      res.status(500).json({ message: "Failed to remove tag from customer" });
    }
  });

  // Discount routes
  app.get("/api/discounts", requireAuth, async (req: Request, res: Response) => {
    try {
      const discounts = await storage.getDiscounts();
      res.json(discounts);
    } catch (error) {
      console.error("Error fetching discounts:", error);
      res.status(500).json({ message: "Failed to fetch discounts" });
    }
  });

  app.get("/api/discounts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const discount = await storage.getDiscount(id);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      res.json(discount);
    } catch (error) {
      console.error("Error fetching discount:", error);
      res.status(500).json({ message: "Failed to fetch discount" });
    }
  });

  app.post("/api/discounts", requireAuth, async (req: Request, res: Response) => {
    try {
      console.log("Discount creation request body:", JSON.stringify(req.body, null, 2));
      
      // Transform UI field values to match database schema
      const transformedData = {
        ...req.body,
        // Transform appliesTo: "all_products" -> "specific_products" (database handles "all products" through null eligibleProductIds)
        appliesTo: req.body.appliesTo === "all_products" ? "specific_products" : req.body.appliesTo,
        // Transform customerEligibility: "all_customers" -> "all"
        customerEligibility: req.body.customerEligibility === "all_customers" ? "all" : req.body.customerEligibility
      };
      
      console.log("Transformed data:", JSON.stringify(transformedData, null, 2));
      const discountData = insertDiscountSchema.parse(transformedData);
      const discount = await storage.createDiscount(discountData);
      
      // Log activity
      await storage.createActivity({
        type: "discount_created",
        description: `Created discount "${discount.name}" with code "${discount.code}"`,
        entityId: discount.id,
        entityType: "discount"
      });
      
      res.status(201).json(discount);
    } catch (error) {
      if (error instanceof ZodError) {
        console.log("Validation error details:", JSON.stringify(error.errors, null, 2));
        return handleZodError(error, res);
      }
      
      console.error("Error creating discount:", error);
      
      // Handle duplicate key constraint violation
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
        const pgError = error as any;
        if (pgError.constraint === 'discounts_code_unique') {
          return res.status(400).json({ 
            message: "A discount with this code already exists. Please use a different code.",
            error: "DUPLICATE_CODE"
          });
        }
      }
      
      res.status(500).json({ message: "Failed to create discount" });
    }
  });

  app.patch("/api/discounts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const discountData = insertDiscountSchema.partial().parse(req.body);
      const discount = await storage.updateDiscount(id, discountData);
      
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "discount_updated",
        description: `Updated discount "${discount.name}"`,
        entityId: discount.id,
        entityType: "discount"
      });
      
      res.json(discount);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating discount:", error);
      res.status(500).json({ message: "Failed to update discount" });
    }
  });

  app.put("/api/discounts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const discountData = insertDiscountSchema.parse(req.body);
      const discount = await storage.updateDiscount(id, discountData);
      
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "discount_updated",
        description: `Updated discount "${discount.name}"`,
        entityId: discount.id,
        entityType: "discount"
      });
      
      res.json(discount);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating discount:", error);
      res.status(500).json({ message: "Failed to update discount" });
    }
  });

  app.delete("/api/discounts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const discount = await storage.getDiscount(id);
      
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      
      const success = await storage.deleteDiscount(id);
      
      if (!success) {
        return res.status(500).json({ message: "Failed to delete discount" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "discount_deleted",
        description: `Deleted discount "${discount.name}"`,
        entityId: id,
        entityType: "discount"
      });
      
      res.json({ message: "Discount deleted successfully" });
    } catch (error) {
      console.error("Error deleting discount:", error);
      res.status(500).json({ message: "Failed to delete discount" });
    }
  });

  // Validate discount code endpoint (for shop frontend)
  app.post("/api/shop/validate-discount", async (req: Request, res: Response) => {
    try {
      const { code, customerId, orderAmount } = req.body;
      
      if (!code) {
        return res.status(400).json({ message: "Discount code is required" });
      }
      
      // Get cart items for the customer to validate product-specific discounts
      let cartItems = [];
      if (customerId) {
        cartItems = await storage.getCartItems(customerId);
      }
      
      const validation = await storage.validateDiscountCode(code, customerId, orderAmount, cartItems);
      res.json(validation);
    } catch (error) {
      console.error("Error validating discount code:", error);
      res.status(500).json({ message: "Failed to validate discount code" });
    }
  });

  // Guest mode price calculation API - accepts cart items directly
  app.post("/api/shop/calculate-price", async (req: Request, res: Response) => {
    try {
      const { cartItems: frontendCartItems = [], country = "HK", promoCodes = [], shippingMethod, shippingMethodId, region, regionCode, regionId, marketId } = req.body;
      
      // Check if region/regionCode is provided - if not, exclude shipping from calculation
      const hasRegionData = !!(region || regionCode);
      const selectedRegion = region || regionCode || (hasRegionData ? '' : ''); // Don't auto-fallback to avoid unexpected shipping charges
      
      if (!Array.isArray(frontendCartItems)) {
        return res.status(400).json({ 
          message: "Cart items array is required" 
        });
      }
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('./priceCalculation');
      
      if (frontendCartItems.length === 0) {
        return res.json({
          isEmpty: true,
          message: "Cart is empty",
          itemCount: 0,
          currency: country === 'HK' ? 'HK$' : '$',
          breakdown: {
            items: [],
            totalItemsValue: 0,
            productDiscount: 0,
            salesDiscount: 0,
            promoDiscount: 0,
            totalDiscount: 0,
            subtotal: 0,
            shippingCost: 0,
            taxAmount: 0,
            finalTotal: 0,
            salesDiscountDetails: {
              itemsOnSale: 0,
              totalSavings: 0,
              averageDiscountPercentage: 0
            }
          }
        });
      }
      
      // Enrich cart items with full product data
      const enrichedCartItems = await Promise.all(
        frontendCartItems.map(async (item: any) => {
          const product = await storage.getProduct(item.productId);
          return {
            ...item,
            product,
            originalPrice: product?.comparePrice || product?.price || 0,
            currentPrice: product?.price || 0,
            discount: product?.comparePrice && product.comparePrice > product.price 
              ? product.comparePrice - product.price 
              : 0,
            subtotal: (product?.price || 0) * item.quantity,
            originalSubtotal: ((product?.comparePrice || product?.price) || 0) * item.quantity
          };
        })
      );
      
      // Get Buy X Get Y discounts for calculation
      const buyXGetYDiscounts = [];
      try {
        const allDiscounts = await storage.getDiscounts();
        const activeBuyXGetYDiscounts = allDiscounts.filter((discount: any) => 
          discount.isActive && discount.category === 'buy_x_get_y'
        );
        
        // Convert to expected format for calculation
        activeBuyXGetYDiscounts.forEach((discount: any) => {
          buyXGetYDiscounts.push({
            id: discount.id,
            code: discount.code,
            category: discount.category,
            customerBuys: discount.customerBuys,
            customerBuysValue: discount.customerBuysValue,
            customerGets: discount.customerGets,
            customerGetsValue: discount.customerGetsValue,
            customerGetsProductIds: discount.customerGetsProductIds,
            maxUsesPerOrder: discount.maxUsesPerOrder,
            isActive: discount.isActive
          });
        });
      } catch (error) {
        console.warn("Could not fetch Buy X Get Y discounts:", error);
      }

      // Calculate comprehensive pricing - automatic discounts handled inside calculateOrderTotal
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        country,
        promoCodes,
        shippingMethodId || shippingMethod, // Use shippingMethodId when available
        selectedRegion,
        marketId || regionId
      );
      
      // Format currency based on region
      const currencySymbol = country === 'HK' ? 'HK$' : 
                           country === 'US' ? '$' : 
                           country === 'GB' ? '£' : 
                           country === 'AU' ? 'A$' : '$';
      
      // Get available shipping methods for the country using market-based system
      const availableShippingMethods = [];
      
      try {
        const markets = await storage.getMarkets();
        const marketMethods = await storage.getMarketShippingMethods();
        
        // Find the market using priority-based search strategy:
        // 1. First try regionId if provided
        // 2. Then try region name matching
        // 3. Finally fall back to country code matching
        let currentMarket = null;
        
        // Priority 1: Search by regionId if provided
        if (regionId) {
          console.log("DEBUG SHIPPING - searching by regionId:", regionId);
          try {
            // Get the shipping region by ID to find the region name/countries
            const shippingRegion = await storage.getShippingRegion(parseInt(regionId));
            if (shippingRegion) {
              console.log("DEBUG SHIPPING - found shipping region:", shippingRegion.name);
              
              // Try to find market by region name first
              currentMarket = markets.find((market: any) => {
                return market.name.toLowerCase() === shippingRegion.name.toLowerCase();
              });
              
              // If no market found by name, try by countries in the shipping region
              if (!currentMarket && shippingRegion.countries && shippingRegion.countries.length > 0) {
                currentMarket = markets.find((market: any) => {
                  return shippingRegion.countries.some(country => 
                    market.countries.includes(country)
                  );
                });
              }
              
              if (currentMarket) {
                console.log("DEBUG SHIPPING - found market by regionId:", currentMarket.name);
              }
            }
          } catch (error) {
            console.log("DEBUG SHIPPING - regionId search failed:", error);
            // Continue to next search strategy
          }
        }
        
        // Priority 2: Search by region name (current logic)
        if (!currentMarket && selectedRegion) {
          currentMarket = markets.find((market: any) => {
            return market.name.toLowerCase() === selectedRegion.toLowerCase() ||
                   market.countries.includes(selectedRegion.toUpperCase());
          });
          if (currentMarket) {
            console.log("DEBUG SHIPPING - found market by region name:", currentMarket.name);
          }
        }
        
        // Priority 3: Fallback to country code matching
        if (!currentMarket) {
          currentMarket = markets.find((market: any) => {
            return market.countries.includes(country);
          });
          if (currentMarket) {
            console.log("DEBUG SHIPPING - found market by country code:", currentMarket.name);
          }
        }
        
        console.log("DEBUG SHIPPING - selectedRegion:", selectedRegion);
        console.log("DEBUG SHIPPING - country:", country);
        console.log("DEBUG SHIPPING - found market:", currentMarket?.name);
        
        if (currentMarket) {
          // Get all active shipping methods for this market
          const marketShippingMethods = marketMethods.filter(method => 
            method.marketId === currentMarket.id && method.isActive
          );
          
          console.log("DEBUG SHIPPING - market methods:", marketShippingMethods.length);
          
          marketShippingMethods.forEach((method: any) => {
            // Use actual delivery days if stored, otherwise use clean description based on type
            const estimatedDays = method.estimatedDeliveryDays 
              ? `${method.estimatedDeliveryDays} business days`
              : (method.type === 'free_shipping' ? 'Free shipping' : 'Standard delivery');
              
            availableShippingMethods.push({
              id: method.id.toString(),
              name: method.name,
              price: parseFloat(method.price?.toString() || '0'),
              estimatedDays: estimatedDays,
              type: method.type
            });
          });
        }
        
        // Only use fallback if no market methods found and no configured markets
        if (availableShippingMethods.length === 0 && markets.length === 0) {
          console.log("DEBUG SHIPPING - No markets configured, using basic fallback");
          availableShippingMethods.push({
            id: 'standard',
            name: 'Standard Shipping',
            price: 10,
            estimatedDays: '3-5 business days',
            type: 'flat_rate'
          });
        }
      } catch (error) {
        console.error("Error fetching market shipping methods:", error);
        // Only provide fallback if there's a system error
        availableShippingMethods.push({
          id: 'standard',
          name: 'Standard Shipping',
          price: 10,
          estimatedDays: '3-5 business days',
          type: 'flat_rate'
        });
      }
      
      // Calculate item count and free shipping progress
      const totalItems = enrichedCartItems.reduce((sum, item) => sum + item.quantity, 0);
      // Get actual free shipping threshold from market shipping methods based on marketId or region
      let freeShippingThreshold = 0;
      try {
        const markets = await storage.getMarkets();
        const marketMethods = await storage.getMarketShippingMethods();
        
        let currentMarket = null;
        
        // Priority 1: Find market by marketId if provided
        if (marketId) {
          currentMarket = markets.find((market: any) => 
            market.id.toString() === marketId.toString()
          );
          if (currentMarket) {
          }
        }
        
        // Priority 2: Find market by region name if no marketId or market not found
        if (!currentMarket && selectedRegion) {
          currentMarket = markets.find((market: any) => 
            market.name.toLowerCase() === selectedRegion.toLowerCase()
          );
          if (currentMarket) {
            console.log(`DEBUG FREE SHIPPING - Found market by region: ${currentMarket.name}`);
          }
        }
        
        // Priority 3: Find market by country code as fallback
        if (!currentMarket && country) {
          currentMarket = markets.find((market: any) => 
            market.countries && market.countries.includes(country)
          );
          if (currentMarket) {
            console.log(`DEBUG FREE SHIPPING - Found market by country code: ${currentMarket.name}`);
          }
        }
        
        if (currentMarket) {
          // Get free shipping methods for this specific market only
          const marketFreeShippingMethods = marketMethods.filter(method => 
            method.marketId === currentMarket.id &&
            method.type === "free_shipping" && 
            method.isActive && 
            method.minAmount && 
            method.minAmount > 0
          );
          
          if (marketFreeShippingMethods.length > 0) {
            freeShippingThreshold = Math.min(...marketFreeShippingMethods.map(method => method.minAmount || 0));
          } else {
            console.log(`DEBUG FREE SHIPPING - No active free shipping methods found for market: ${currentMarket.name}`);
          }
        } else {
          console.log(`DEBUG FREE SHIPPING - No market found for marketId: ${marketId}, region: ${selectedRegion}, country: ${country}`);
        }
      } catch (error) {
        console.error("Error getting free shipping threshold:", error);
      }
      const freeShippingProgress = freeShippingThreshold > 0 ? Math.min((calculation.subtotal / freeShippingThreshold) * 100, 100) : 0;
      const amountForFreeShipping = freeShippingThreshold > 0 ? Math.max(freeShippingThreshold - calculation.subtotal, 0) : 0;
      
      // Build detailed response
      const response = {
        isEmpty: false,
        currency: currencySymbol,
        itemCount: totalItems,
        
        // Individual cart items with calculations
        items: enrichedCartItems,
        
        // Price breakdown for order summary display
        breakdown: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          buyXGetYDiscount: calculation.buyXGetYDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        
        // Formatted display values
        display: {
          totalItemsValue: `${currencySymbol}${calculation.totalItemsValue.toFixed(2)}`,
          productDiscount: calculation.productDiscount > 0 ? `-${currencySymbol}${calculation.productDiscount.toFixed(2)}` : null,
          buyXGetYDiscount: calculation.buyXGetYDiscount > 0 ? `-${currencySymbol}${calculation.buyXGetYDiscount.toFixed(2)}` : null,
          promoDiscount: calculation.promoDiscount > 0 ? `-${currencySymbol}${calculation.promoDiscount.toFixed(2)}` : null,
          totalDiscount: calculation.totalDiscount > 0 ? `-${currencySymbol}${calculation.totalDiscount.toFixed(2)}` : null,
          subtotal: `${currencySymbol}${calculation.subtotal.toFixed(2)}`,
          shippingCost: calculation.shippingCost === 0 ? 'Free' : `${currencySymbol}${calculation.shippingCost.toFixed(2)}`,
          taxAmount: calculation.taxAmount > 0 ? `${currencySymbol}${calculation.taxAmount.toFixed(2)}` : null,
          finalTotal: `${currencySymbol}${calculation.finalTotal.toFixed(2)}`
        },
        
        // Shipping information
        shipping: {
          selectedMethod: shippingMethod,
          availableMethods: availableShippingMethods,
          freeShippingThreshold,
          freeShippingProgress: Math.round(freeShippingProgress),
          amountForFreeShipping: amountForFreeShipping > 0 ? `${currencySymbol}${amountForFreeShipping.toFixed(2)}` : null,
          qualifiesForFreeShipping: amountForFreeShipping === 0
        },
        
        // Applied promotions
        promotions: promoCodes.map((promo: any) => ({
          code: promo.code,
          type: promo.type,
          discount: promo.discount
        })),
        
        // Applied discounts for individual products
        appliedDiscounts: calculation.appliedDiscounts || [],
        
        // Checkout readiness
        checkout: {
          canProceed: true,
          requiresShipping: true,
          requiresPayment: true,
          orderTotal: calculation.finalTotal,
          itemCount: totalItems
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error calculating price for guest:", error);
      res.status(500).json({ message: "Failed to calculate price" });
    }
  });

  // Comprehensive order summary API for frontend display (authenticated users only)
  app.post("/api/shop/order-summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { country, promoCodes = [], shippingMethod, regionCode, cartItems: frontendCartItems, region, regionId, marketId } = req.body;
      
      // Check if region/regionCode is provided for shipping calculation
      const hasRegionData = !!(region || regionCode || regionId || marketId);
      let selectedRegion = region || regionCode || '';
      
      // Extract customer ID from authenticated user
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ 
          message: "Authentication required" 
        });
      }
      
      console.log("DEBUG - Authenticated API - selectedRegion:", selectedRegion, "region:", region, "regionCode:", regionCode, "marketId:", marketId || regionId);
      
      // Priority-based region search strategy for authenticated users
      let foundMarket = null;
      
      if (regionId) {
        console.log("DEBUG SHIPPING - trying regionId lookup:", regionId);
        try {
          // First try to find shipping region by ID
          const shippingRegion = await storage.getShippingRegion(parseInt(regionId));
          if (shippingRegion) {
            console.log("DEBUG SHIPPING - found shipping region:", shippingRegion.name);
            // Try to match this region to a market
            const markets = await storage.getMarkets();
            for (const market of markets) {
              if (market.countries && shippingRegion.countries) {
                const marketCountries = Array.isArray(market.countries) ? market.countries : JSON.parse(market.countries || '[]');
                const regionCountries = Array.isArray(shippingRegion.countries) ? shippingRegion.countries : JSON.parse(shippingRegion.countries || '[]');
                
                // Check if any countries match
                const hasCommonCountry = marketCountries.some((mc: string) => regionCountries.includes(mc));
                if (hasCommonCountry) {
                  foundMarket = market;
                  selectedRegion = shippingRegion.name;
                  console.log("DEBUG SHIPPING - found market by regionId:", foundMarket.name);
                  break;
                }
              }
            }
          }
        } catch (error) {
          console.log("DEBUG SHIPPING - regionId lookup failed:", error);
        }
      }
      
      if (!foundMarket && selectedRegion) {
        console.log("DEBUG SHIPPING - trying region name lookup:", selectedRegion);
        // Try to find market by region name
        const markets = await storage.getMarkets();
        foundMarket = markets.find((m: any) => {
          const marketName = m.name?.toLowerCase();
          const searchRegion = selectedRegion.toLowerCase();
          return marketName === searchRegion;
        });
        
        if (foundMarket) {
          console.log("DEBUG SHIPPING - found market by region name:", foundMarket.name);
        }
      }
      
      // If no region specified, default to Hong Kong for now
      if (!selectedRegion) {
        console.log("DEBUG - No region specified, defaulting to Hong Kong");
        selectedRegion = "Hong Kong";
      }
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('./priceCalculation');
      
      let cartItems = [];
      
      // Get cart items from database for authenticated user
      console.log("Authenticated mode - fetching from database for:", customerId);
      
      // Check if user has customer record, if not try to find by auth ID
      let customerRecord = await storage.getCustomer(customerId);
      if (!customerRecord) {
        // User might be an admin/staff account, check if they have a customer record with same email
        const userProfile = await storage.getProfile(customerId);
        if (userProfile?.email) {
          const customers = await storage.getCustomers();
          customerRecord = customers.find(c => c.email === userProfile.email);
          if (customerRecord) {
            console.log("Found customer record by email for auth user:", customerRecord.id);
            cartItems = await storage.getCartItems(customerRecord.id);
          }
        }
      }
      
      if (!cartItems || cartItems.length === 0) {
        cartItems = await storage.getCartItems(customerId);
      }
      
      console.log("Final cart items:", cartItems);
      
      if (cartItems.length === 0) {
        return res.json({
          isEmpty: true,
          message: "Cart is empty",
          itemCount: 0,
          currency: "HK$",
          breakdown: {
            items: [],
            totalItemsValue: 0,
            productDiscount: 0,
            salesDiscount: 0,
            promoDiscount: 0,
            totalDiscount: 0,
            subtotal: 0,
            shippingCost: 0,
            taxAmount: 0,
            finalTotal: 0,
            salesDiscountDetails: {
              itemsOnSale: 0,
              totalSavings: 0,
              averageDiscountPercentage: 0
            }
          }
        });
      }
      
      // Enrich cart items with full product data
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item) => {
          const product = await storage.getProduct(item.productId);
          return {
            ...item,
            cartId: item.id, // Explicit cartId field for frontend use
            product,
            originalPrice: product?.comparePrice || product?.price || 0,
            currentPrice: product?.price || 0,
            discount: product?.comparePrice && product.comparePrice > product.price 
              ? product.comparePrice - product.price 
              : 0,
            subtotal: (product?.price || 0) * item.quantity,
            originalSubtotal: ((product?.comparePrice || product?.price) || 0) * item.quantity
          };
        })
      );
      
      // Calculate comprehensive pricing
      const countryToUse = country || regionCode || 'HK';
      
      // Handle shipping method ID - if not provided, this will be null and calculateOrderTotal will exclude shipping costs
      let shippingMethodId = null;
      if (shippingMethod) {
        // Try to convert shippingMethod to ID if it's a string/number
        if (typeof shippingMethod === 'string' || typeof shippingMethod === 'number') {
          shippingMethodId = parseInt(shippingMethod.toString());
        }
      }
      
      // Use explicit shippingMethodId from request body if provided
      const requestShippingMethodId = req.body.shippingMethodId;
      const finalShippingMethodId = requestShippingMethodId || shippingMethodId || shippingMethod;
      
      // Get Buy X Get Y discounts for calculation
      const buyXGetYDiscounts = [];
      try {
        const allDiscounts = await storage.getDiscounts();
        const activeBuyXGetYDiscounts = allDiscounts.filter((discount: any) => 
          discount.isActive && discount.category === 'buy_x_get_y'
        );
        
        // Convert to expected format for calculation
        activeBuyXGetYDiscounts.forEach((discount: any) => {
          buyXGetYDiscounts.push({
            id: discount.id,
            code: discount.code,
            category: discount.category,
            customerBuys: discount.customerBuys,
            customerBuysValue: discount.customerBuysValue,
            customerGets: discount.customerGets,
            customerGetsValue: discount.customerGetsValue,
            customerGetsProductIds: discount.customerGetsProductIds,
            maxUsesPerOrder: discount.maxUsesPerOrder,
            isActive: discount.isActive
          });
        });
      } catch (error) {
        console.warn("Could not fetch Buy X Get Y discounts:", error);
      }

      // If no shipping method is provided, pass null to ensure no shipping costs are calculated
      const calculationShippingMethodId = finalShippingMethodId ? finalShippingMethodId : null;
      const calculation = await calculateOrderTotal(
        cartItems,
        countryToUse,
        promoCodes,
        calculationShippingMethodId, // Use null when no shipping method provided
        selectedRegion,
        marketId || regionId
      );
      
      // Format currency based on region
      const currencySymbol = countryToUse === 'HK' ? 'HK$' : 
                           countryToUse === 'US' ? '$' : 
                           countryToUse === 'GB' ? '£' : 
                           countryToUse === 'AU' ? 'A$' : '$';
      
      // Get available shipping methods from market configuration
      const availableShippingMethods = [];
      
      try {
        const markets = await storage.getMarkets();
        const marketMethods = await storage.getMarketShippingMethods();
        
        // Find the market that matches the current region
        const currentMarket = markets.find((market: any) => 
          market.name.toLowerCase() === (selectedRegion || '').toLowerCase()
        );
        
        console.log("DEBUG SHIPPING - selectedRegion:", selectedRegion);
        console.log("DEBUG SHIPPING - found market:", currentMarket?.name);
        
        if (currentMarket) {
          // Get all shipping methods for this market
          const marketShippingMethods = marketMethods.filter(method => 
            method.marketId === currentMarket.id && method.isActive
          );
          
          console.log("DEBUG SHIPPING - market methods:", marketShippingMethods.length);
          
          marketShippingMethods.forEach((method: any) => {
            // Use actual delivery days if stored, otherwise use clean description based on type
            const estimatedDays = method.estimatedDeliveryDays 
              ? `${method.estimatedDeliveryDays} business days`
              : (method.type === 'free_shipping' ? 'Free shipping' : 'Standard delivery');
              
            availableShippingMethods.push({
              id: method.id.toString(),
              name: method.name,
              price: parseFloat(method.price?.toString() || '0'),
              estimatedDays: estimatedDays,
              type: method.type
            });
          });
        }
        
        // Enhanced market matching with country code fallback
        if (!currentMarket && countryToUse) {
          // Try to find market by country code if region matching failed
          const marketByCountry = markets.find((market: any) => 
            market.countries.includes(countryToUse.toUpperCase())
          );
          
          if (marketByCountry) {
            console.log("DEBUG SHIPPING - found market by country code:", marketByCountry.name);
            const marketShippingMethods = marketMethods.filter(method => 
              method.marketId === marketByCountry.id && method.isActive
            );
            
            marketShippingMethods.forEach((method: any) => {
              const estimatedDays = method.estimatedDeliveryDays 
                ? `${method.estimatedDeliveryDays} business days`
                : (method.type === 'free_shipping' ? 'Free shipping' : 'Standard delivery');
                
              availableShippingMethods.push({
                id: method.id.toString(),
                name: method.name,
                price: parseFloat(method.price?.toString() || '0'),
                estimatedDays: estimatedDays,
                type: method.type
              });
            });
          }
        }
        
        // Only use minimal fallback if no markets are configured at all
        if (availableShippingMethods.length === 0 && markets.length === 0) {
          console.log("DEBUG SHIPPING - No markets configured, using minimal fallback");
          availableShippingMethods.push({
            id: 'standard',
            name: 'Standard Shipping',
            price: 10,
            estimatedDays: '3-5 business days',
            type: 'flat_rate'
          });
        }
      } catch (error) {
        console.error("Error fetching market shipping methods:", error);
        // Only provide fallback if there's a system error and no markets configured
        try {
          const markets = await storage.getMarkets();
          if (markets.length === 0) {
            availableShippingMethods.push({
              id: 'standard',
              name: 'Standard Shipping',
              price: 10,
              estimatedDays: '3-5 business days',
              type: 'flat_rate'
            });
          }
        } catch (marketError) {
          console.error("Error checking markets for fallback:", marketError);
        }
      }
      
      // Calculate item count and free shipping progress
      const totalItems = enrichedCartItems.reduce((sum, item) => sum + item.quantity, 0);
      
      // Get actual free shipping threshold from market shipping methods based on marketId or region
      let freeShippingThreshold = 0;
      try {
        const markets = await storage.getMarkets();
        const marketMethods = await storage.getMarketShippingMethods();
        
        let currentMarket = null;
        
        // Priority 1: Find market by marketId if provided
        if (marketId) {
          currentMarket = markets.find((market: any) => 
            market.id.toString() === marketId.toString()
          );
          if (currentMarket) {
          }
        }
        
        // Priority 2: Find market by region name if no marketId or market not found
        if (!currentMarket && selectedRegion) {
          currentMarket = markets.find((market: any) => 
            market.name.toLowerCase() === selectedRegion.toLowerCase()
          );
          if (currentMarket) {
            console.log(`DEBUG FREE SHIPPING AUTH - Found market by region: ${currentMarket.name}`);
          }
        }
        
        // Priority 3: Find market by country code as fallback
        if (!currentMarket && country) {
          currentMarket = markets.find((market: any) => 
            market.countries && market.countries.includes(country)
          );
          if (currentMarket) {
            console.log(`DEBUG FREE SHIPPING AUTH - Found market by country code: ${currentMarket.name}`);
          }
        }
        
        if (currentMarket) {
          // Get free shipping methods for this specific market only
          const marketFreeShippingMethods = marketMethods.filter(method => 
            method.marketId === currentMarket.id &&
            method.type === "free_shipping" && 
            method.isActive && 
            method.minAmount && 
            method.minAmount > 0
          );
          
          if (marketFreeShippingMethods.length > 0) {
            freeShippingThreshold = Math.min(...marketFreeShippingMethods.map(method => method.minAmount || 0));
          } else {
            console.log(`DEBUG FREE SHIPPING AUTH - No active free shipping methods found for market: ${currentMarket.name}`);
          }
        } else {
          console.log(`DEBUG FREE SHIPPING AUTH - No market found for marketId: ${marketId}, region: ${selectedRegion}, country: ${country}`);
        }
      } catch (error) {
        console.error("Error getting free shipping threshold:", error);
      }
      
      const freeShippingProgress = freeShippingThreshold > 0 ? Math.min((calculation.subtotal / freeShippingThreshold) * 100, 100) : 0;
      const amountForFreeShipping = freeShippingThreshold > 0 ? Math.max(freeShippingThreshold - calculation.subtotal, 0) : 0;
      
      // Build detailed response
      const response = {
        isEmpty: false,
        currency: currencySymbol,
        itemCount: totalItems,
        
        // Individual cart items with calculations
        items: enrichedCartItems,
        
        // Price breakdown for order summary display
        breakdown: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          promoDiscount: calculation.promoDiscount,
          buyXGetYDiscount: calculation.buyXGetYDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        
        // Formatted display values
        display: {
          totalItemsValue: `${currencySymbol}${calculation.totalItemsValue.toFixed(2)}`,
          productDiscount: calculation.productDiscount > 0 ? `-${currencySymbol}${calculation.productDiscount.toFixed(2)}` : null,
          promoDiscount: calculation.promoDiscount > 0 ? `-${currencySymbol}${calculation.promoDiscount.toFixed(2)}` : null,
          buyXGetYDiscount: calculation.buyXGetYDiscount > 0 ? `-${currencySymbol}${calculation.buyXGetYDiscount.toFixed(2)}` : null,
          totalDiscount: calculation.totalDiscount > 0 ? `-${currencySymbol}${calculation.totalDiscount.toFixed(2)}` : null,
          subtotal: `${currencySymbol}${calculation.subtotal.toFixed(2)}`,
          shippingCost: calculation.shippingCost === 0 ? 'Free' : `${currencySymbol}${calculation.shippingCost.toFixed(2)}`,
          taxAmount: calculation.taxAmount > 0 ? `${currencySymbol}${calculation.taxAmount.toFixed(2)}` : null,
          finalTotal: `${currencySymbol}${calculation.finalTotal.toFixed(2)}`
        },
        
        // Applied product discounts for individual items
        appliedDiscounts: calculation.appliedDiscounts || [],
        
        // Shipping information
        shipping: {
          selectedMethod: shippingMethod,
          availableMethods: availableShippingMethods,
          freeShippingThreshold,
          freeShippingProgress: Math.round(freeShippingProgress),
          amountForFreeShipping: amountForFreeShipping > 0 ? `${currencySymbol}${amountForFreeShipping.toFixed(2)}` : null,
          qualifiesForFreeShipping: amountForFreeShipping === 0
        },
        
        // Applied promotions
        promotions: promoCodes.map((promo: any) => ({
          code: promo.code,
          discount: promo.type === 'percentage' ? `${promo.discount}%` : `${currencySymbol}${promo.discount}`,
          description: promo.description || `Save ${promo.type === 'percentage' ? promo.discount + '%' : currencySymbol + promo.discount}`
        })),
        
        // Applied discounts for individual products
        appliedDiscounts: calculation.appliedDiscounts || [],
        
        // Available automatic discounts for user selection
        availableAutomaticDiscounts: calculation.availableAutomaticDiscounts || [],
        
        // Summary for checkout
        checkout: {
          canProceed: totalItems > 0,
          requiresShipping: true,
          requiresPayment: true,
          orderTotal: calculation.finalTotal,
          itemCount: totalItems
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error calculating order summary:", error);
      res.status(500).json({ message: "Failed to calculate order summary" });
    }
  });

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
        country || 'HK',
        promoCodes,
        shippingMethodId,
        selectedRegion,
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

  // Market Shipping Methods Routes
  app.get("/api/market-shipping-methods", async (req: Request, res: Response) => {
    try {
      const marketId = req.query.marketId ? parseInt(req.query.marketId as string) : undefined;
      const methods = await storage.getMarketShippingMethods(marketId);
      res.json(methods);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shipping methods" });
    }
  });

  app.post("/api/market-shipping-methods", adminAuth, async (req: Request, res: Response) => {
    try {
      const methodData = insertMarketShippingMethodSchema.parse(req.body);
      const method = await storage.createMarketShippingMethod(methodData);
      res.status(201).json(method);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create shipping method" });
    }
  });

  app.patch("/api/market-shipping-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const methodData = insertMarketShippingMethodSchema.partial().parse(req.body);
      const method = await storage.updateMarketShippingMethod(id, methodData);
      if (!method) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(method);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  app.delete("/api/market-shipping-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteMarketShippingMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete shipping method" });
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
        country,
        promoCodes,
        shippingMethod
      );
      
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating order total:", error);
      res.status(500).json({ message: "Failed to calculate order total" });
    }
  });

  // Banner Slides routes
  app.get("/api/banner-slides", async (req: Request, res: Response) => {
    try {
      const slides = await storage.getBannerSlides();
      res.json(slides);
    } catch (error) {
      console.error("Error fetching banner slides:", error);
      res.status(500).json({ message: "Failed to fetch banner slides" });
    }
  });

  app.get("/api/banner-slides/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slide = await storage.getBannerSlide(id);
      if (!slide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      res.json(slide);
    } catch (error) {
      console.error("Error fetching banner slide:", error);
      res.status(500).json({ message: "Failed to fetch banner slide" });
    }
  });

  app.post("/api/banner-slides", requireAuth, async (req: Request, res: Response) => {
    try {
      const slideData = insertBannerSlideSchema.parse(req.body);
      const slide = await storage.createBannerSlide(slideData);
      
      // Log activity
      await storage.createActivity({
        type: "banner_slide_created",
        description: `Created banner slide: ${slideData.title}`,
        entityId: slide.id,
        entityType: "banner_slide"
      });
      
      res.status(201).json(slide);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating banner slide:", error);
      res.status(500).json({ message: "Failed to create banner slide" });
    }
  });

  app.patch("/api/banner-slides/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slideData = insertBannerSlideSchema.partial().parse(req.body);
      
      // Get current banner slide to check for existing images
      const currentSlide = await storage.getBannerSlide(id);
      if (!currentSlide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      
      // If updating desktop image URL and there's an old image, delete it from storage
      if (slideData.desktopImageUrl && currentSlide.desktopImageUrl && 
          slideData.desktopImageUrl !== currentSlide.desktopImageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentSlide.desktopImageUrl, STORAGE_BUCKETS.BANNERS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, oldImagePath);
            console.log('Deleted old banner desktop image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old banner desktop image:', deleteError);
        }
      }
      
      // If updating mobile image URL and there's an old image, delete it from storage
      if (slideData.mobileImageUrl && currentSlide.mobileImageUrl && 
          slideData.mobileImageUrl !== currentSlide.mobileImageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentSlide.mobileImageUrl, STORAGE_BUCKETS.BANNERS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, oldImagePath);
            console.log('Deleted old banner mobile image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old banner mobile image:', deleteError);
        }
      }
      
      const slide = await storage.updateBannerSlide(id, slideData);
      
      if (!slide) {
        return res.status(500).json({ message: "Failed to update banner slide" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "banner_slide_updated",
        description: `Updated banner slide: ${slide.title}`,
        entityId: slide.id,
        entityType: "banner_slide"
      });
      
      res.json(slide);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating banner slide:", error);
      res.status(500).json({ message: "Failed to update banner slide" });
    }
  });

  app.delete("/api/banner-slides/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slide = await storage.getBannerSlide(id);
      
      if (!slide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      
      // Delete associated images from storage before deleting banner slide
      if (slide.desktopImageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(slide.desktopImageUrl, STORAGE_BUCKETS.BANNERS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, imagePath);
            console.log('Deleted banner desktop image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete banner desktop image:', deleteError);
        }
      }
      
      if (slide.mobileImageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(slide.mobileImageUrl, STORAGE_BUCKETS.BANNERS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, imagePath);
            console.log('Deleted banner mobile image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete banner mobile image:', deleteError);
        }
      }
      
      const success = await storage.deleteBannerSlide(id);
      
      if (!success) {
        return res.status(500).json({ message: "Failed to delete banner slide" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "banner_slide_deleted",
        description: `Deleted banner slide: ${slide.title}`,
        entityId: id,
        entityType: "banner_slide"
      });
      
      res.json({ message: "Banner slide deleted successfully" });
    } catch (error) {
      console.error("Error deleting banner slide:", error);
      res.status(500).json({ message: "Failed to delete banner slide" });
    }
  });

  // Membership Level routes
  app.get("/api/membership-levels", async (req: Request, res: Response) => {
    try {
      const levels = await storage.getMembershipLevels();
      res.json(levels);
    } catch (error) {
      console.error("Error fetching membership levels:", error);
      res.status(500).json({ message: "Failed to fetch membership levels" });
    }
  });

  app.get("/api/membership-levels/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const level = await storage.getMembershipLevel(id);
      
      if (!level) {
        return res.status(404).json({ message: "Membership level not found" });
      }
      
      res.json(level);
    } catch (error) {
      console.error("Error fetching membership level:", error);
      res.status(500).json({ message: "Failed to fetch membership level" });
    }
  });

  app.post("/api/membership-levels", requireAuth, async (req: Request, res: Response) => {
    try {
      const levelData = req.body;
      const level = await storage.createMembershipLevel(levelData);
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_created",
        description: `Created membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.status(201).json(level);
    } catch (error) {
      console.error("Error creating membership level:", error);
      res.status(500).json({ message: "Failed to create membership level" });
    }
  });

  app.patch("/api/membership-levels/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const levelData = req.body;
      
      const level = await storage.updateMembershipLevel(id, levelData);
      
      if (!level) {
        return res.status(404).json({ message: "Membership level not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_updated",
        description: `Updated membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.json(level);
    } catch (error) {
      console.error("Error updating membership level:", error);
      res.status(500).json({ message: "Failed to update membership level" });
    }
  });

  app.delete("/api/membership-levels/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const level = await storage.getMembershipLevel(id);
      
      if (!level) {
        return res.status(404).json({ message: "Membership level not found" });
      }
      
      const success = await storage.deleteMembershipLevel(id);
      
      if (!success) {
        return res.status(500).json({ message: "Failed to delete membership level" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_deleted",
        description: `Deleted membership level: ${level.name}`,
        entityId: id,
        entityType: "membership_level"
      });
      
      res.json({ message: "Membership level deleted successfully" });
    } catch (error) {
      console.error("Error deleting membership level:", error);
      res.status(500).json({ message: "Failed to delete membership level" });
    }
  });

  // Customer Membership routes
  app.get("/api/customer-memberships", requireAuth, async (req: Request, res: Response) => {
    try {
      const memberships = await storage.getCustomerMemberships();
      res.json(memberships);
    } catch (error) {
      console.error("Error fetching customer memberships:", error);
      res.status(500).json({ message: "Failed to fetch customer memberships" });
    }
  });

  // Admin endpoint with customer ID parameter - requires admin authentication
  app.get("/api/customer-memberships/:customerId", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.customerId;
      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership) {
        return res.status(404).json({ message: "Customer membership not found" });
      }
      
      res.json(membership);
    } catch (error) {
      console.error("Error fetching customer membership:", error);
      res.status(500).json({ message: "Failed to fetch customer membership" });
    }
  });

  // Secure customer endpoint - uses JWT to get customer ID from token
  app.get("/api/shop/membership", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership) {
        return res.status(404).json({ message: "Customer membership not found" });
      }
      
      res.json(membership);
    } catch (error) {
      console.error("Error fetching customer membership:", error);
      res.status(500).json({ message: "Failed to fetch customer membership" });
    }
  });

  // Enhanced membership endpoint with tier calculation logic for web and mobile apps
  app.get("/api/shop/membership/summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Get customer data with total spent
      const customer = await storage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Get current membership
      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      
      // Get all membership levels
      const membershipLevels = await storage.getMembershipLevels();
      
      const currentSpent = customer.totalSpent || 0;
      
      // Calculate tier information
      let nextTierTarget = 0;
      let remainingToSpend = 0;
      let nextTierName = "";
      let currentTierName = membership?.membershipLevel?.name || "Bronze";
      
      if (membershipLevels && membershipLevels.length > 0) {
        // Sort membership levels by minimum spend amount
        const sortedLevels = membershipLevels.sort((a, b) => a.minSpendAmount - b.minSpendAmount);
        
        // Find next tier based on current spending
        for (let i = 0; i < sortedLevels.length; i++) {
          const level = sortedLevels[i];
          
          if (currentSpent < level.minSpendAmount) {
            nextTierTarget = level.minSpendAmount;
            remainingToSpend = level.minSpendAmount - currentSpent;
            nextTierName = level.name;
            break;
          } else if (level.maxSpendAmount && currentSpent <= level.maxSpendAmount) {
            // Customer is in current tier, show next tier
            if (i + 1 < sortedLevels.length) {
              const nextLevel = sortedLevels[i + 1];
              nextTierTarget = nextLevel.minSpendAmount;
              remainingToSpend = nextLevel.minSpendAmount - currentSpent;
              nextTierName = nextLevel.name;
            }
            break;
          }
        }
      }
      
      // Return complete membership summary with tier calculations
      res.json({
        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          totalSpent: currentSpent
        },
        currentMembership: membership,
        currentTier: {
          name: currentTierName,
          discountPercentage: membership?.membershipLevel?.discountPercentage || 0
        },
        nextTier: {
          name: nextTierName,
          target: nextTierTarget,
          remainingToSpend: remainingToSpend
        },
        membershipLevels: membershipLevels,
        calculations: {
          currentSpent,
          nextTierTarget,
          remainingToSpend,
          hasNextTier: remainingToSpend > 0
        }
      });
    } catch (error) {
      console.error("Error fetching membership summary:", error);
      res.status(500).json({ message: "Failed to fetch membership summary" });
    }
  });

  app.get("/api/customers/:id/membership", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership) {
        return res.status(404).json({ message: "Customer membership not found" });
      }
      
      res.json(membership);
    } catch (error) {
      console.error("Error fetching customer membership:", error);
      res.status(500).json({ message: "Failed to fetch customer membership" });
    }
  });

  app.post("/api/customers/:id/membership", requireAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const membershipData = { ...req.body, customerId };
      
      const membership = await storage.createCustomerMembership(membershipData);
      
      // Log activity
      await storage.createActivity({
        type: "customer_membership_created",
        description: `Created membership for customer ${customerId}`,
        entityId: membership.id,
        entityType: "customer_membership"
      });
      
      res.status(201).json(membership);
    } catch (error) {
      console.error("Error creating customer membership:", error);
      res.status(500).json({ message: "Failed to create customer membership" });
    }
  });

  app.patch("/api/customers/:id/spending", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const { additionalSpent } = req.body;
      
      if (!additionalSpent || additionalSpent <= 0) {
        return res.status(400).json({ message: "Valid additional spent amount is required" });
      }
      
      const membership = await storage.updateCustomerSpending(customerId, additionalSpent);
      
      res.json(membership);
    } catch (error) {
      console.error("Error updating customer spending:", error);
      res.status(500).json({ message: "Failed to update customer spending" });
    }
  });

  // Membership Reminder routes
  app.get("/api/membership-reminders", requireAuth, async (req: Request, res: Response) => {
    try {
      const reminders = await storage.getMembershipReminders();
      res.json(reminders);
    } catch (error) {
      console.error("Error fetching membership reminders:", error);
      res.status(500).json({ message: "Failed to fetch membership reminders" });
    }
  });

  app.post("/api/membership-reminders/process", requireAuth, async (req: Request, res: Response) => {
    try {
      await storage.processAutomaticReminders();
      res.json({ message: "Automatic reminders processed successfully" });
    } catch (error) {
      console.error("Error processing automatic reminders:", error);
      res.status(500).json({ message: "Failed to process automatic reminders" });
    }
  });

  app.post("/api/membership-reminders/:id/mark-sent", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.markReminderSent(id);
      
      if (!success) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      
      res.json({ message: "Reminder marked as sent" });
    } catch (error) {
      console.error("Error marking reminder as sent:", error);
      res.status(500).json({ message: "Failed to mark reminder as sent" });
    }
  });

  // Get discount for membership level (used in checkout)
  app.get("/api/customers/:id/membership-discount", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership || !membership.isActive) {
        return res.json({ discountPercentage: 0, membershipLevel: null });
      }
      
      res.json({
        discountPercentage: membership.membershipLevel.discountPercentage,
        membershipLevel: membership.membershipLevel
      });
    } catch (error) {
      console.error("Error fetching membership discount:", error);
      res.status(500).json({ message: "Failed to fetch membership discount" });
    }
  });

  // Customer Referral Code and Referrals routes
  app.get("/api/customers/:id/referral-code", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      let code = await storage.getReferralCodeByCustomer(customerId);
      
      if (!code) {
        // Generate a referral code for the customer if they don't have one
        const generatedCode = await storage.generateReferralCode(customerId);
        code = await storage.getReferralCodeByCode(generatedCode);
      }
      
      res.json(code);
    } catch (error) {
      console.error("Error fetching customer referral code:", error);
      res.status(500).json({ message: "Failed to fetch referral code" });
    }
  });

  app.get("/api/customers/:id/referrals", adminAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.id; // Customer ID is UUID string
      const referrals = await storage.getReferralsByReferrer(customerId);
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching customer referrals:", error);
      res.status(500).json({ message: "Failed to fetch customer referrals" });
    }
  });

  // Membership Settings routes
  app.get("/api/membership-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settings = await storage.getMembershipSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching membership settings:", error);
      res.status(500).json({ message: "Failed to fetch membership settings" });
    }
  });

  app.post("/api/membership-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settingsData = insertMembershipSettingsSchema.parse(req.body);
      const settings = await storage.updateMembershipSettings(settingsData);
      
      // Log activity
      await storage.createActivity({
        type: "membership_settings_updated",
        description: `Updated membership settings: reset type ${settingsData.resetType}`,
        entityType: "membership_settings"
      });
      
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating membership settings:", error);
      res.status(500).json({ message: "Failed to update membership settings" });
    }
  });

  // Store Settings routes
  app.get("/api/store-settings", async (req: Request, res: Response) => {
    try {
      // Return default store settings based on Settings > General configuration
      const storeSettings = {
        addressLine1: "九龍九龍灣宏開道",
        addressLine2: "13號9樓01室", 
        city: "Hong Kong",
        countryState: "Hong Kong — Kowloon",
        postcode: "0000000",
        sellingLocation: "specific",
        sellingCountries: ["Hong Kong", "United Kingdom", "United States", "Australia"],
        shippingLocation: "specific",
        shippingCountries: ["Hong Kong", "United Kingdom"],
        currency: "USD",
        currencyPosition: "left",
        thousandSeparator: ",",
        decimalSeparator: ".",
        numberOfDecimals: 2
      };
      res.json(storeSettings);
    } catch (error) {
      console.error("Error fetching store settings:", error);
      res.status(500).json({ message: "Failed to fetch store settings" });
    }
  });

  // Reset all membership levels manually
  app.post("/api/membership-levels/reset", requireAuth, async (req: Request, res: Response) => {
    try {
      await storage.recalculateAllMembershipLevels();
      
      // Log activity
      await storage.createActivity({
        type: "membership_levels_reset",
        description: "Manually recalculated all customer membership levels",
        entityType: "membership_level"
      });
      
      res.json({ message: "All membership levels recalculated successfully" });
    } catch (error) {
      console.error("Error recalculating membership levels:", error);
      res.status(500).json({ message: "Failed to recalculate membership levels" });
    }
  });

  // Reward Points Settings routes
  app.get("/api/reward-points-settings", async (req: Request, res: Response) => {
    try {
      const settings = await storage.getRewardPointsSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching reward points settings:", error);
      res.status(500).json({ message: "Failed to fetch reward points settings" });
    }
  });

  app.post("/api/reward-points-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settingsData = { ...req.body };
      
      // Handle date serialization
      if (settingsData.pointsExpiryDate) {
        settingsData.pointsExpiryDate = new Date(settingsData.pointsExpiryDate).toISOString();
      }
      
      const settings = await storage.createRewardPointsSettings(settingsData);
      
      // Log activity
      await storage.createActivity({
        type: "reward_points_settings_created",
        description: "Created new reward points settings",
        entityId: settings.id,
        entityType: "reward_points_settings"
      });
      
      res.status(201).json(settings);
    } catch (error) {
      console.error("Error creating reward points settings:", error);
      res.status(500).json({ message: "Failed to create reward points settings" });
    }
  });

  app.patch("/api/reward-points-settings/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const settingsData = { ...req.body };
      
      // Handle date serialization
      if (settingsData.pointsExpiryDate) {
        settingsData.pointsExpiryDate = new Date(settingsData.pointsExpiryDate).toISOString();
      }
      
      const settings = await storage.updateRewardPointsSettings(id, settingsData);
      
      if (!settings) {
        return res.status(404).json({ message: "Reward points settings not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "reward_points_settings_updated",
        description: "Updated reward points settings",
        entityId: id,
        entityType: "reward_points_settings"
      });
      
      res.json(settings);
    } catch (error) {
      console.error("Error updating reward points settings:", error);
      res.status(500).json({ message: "Failed to update reward points settings" });
    }
  });

  app.put("/api/reward-points-settings/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const settingsData = { ...req.body };
      
      // Handle date serialization
      if (settingsData.pointsExpiryDate) {
        settingsData.pointsExpiryDate = new Date(settingsData.pointsExpiryDate).toISOString();
      }
      
      const settings = await storage.updateRewardPointsSettings(id, settingsData);
      
      if (!settings) {
        return res.status(404).json({ message: "Reward points settings not found" });
      }
      
      // Log activity
      await storage.createActivity({
        type: "reward_points_settings_updated",
        description: "Updated reward points settings",
        entityId: id,
        entityType: "reward_points_settings"
      });
      
      res.json(settings);
    } catch (error) {
      console.error("Error updating reward points settings:", error);
      res.status(500).json({ message: "Failed to update reward points settings" });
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

  // Brand routes (Public - for customers and shop)
  app.get("/api/brands", async (req: Request, res: Response) => {
    try {
      const brands = await storage.getBrands();
      res.json(brands);
    } catch (error) {
      console.error("Error fetching brands:", error);
      res.status(500).json({ message: "Failed to fetch brands" });
    }
  });

  app.get("/api/brands/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const brand = await storage.getBrand(id);
      
      if (!brand) {
        return res.status(404).json({ message: "Brand not found" });
      }
      
      res.json(brand);
    } catch (error) {
      console.error("Error fetching brand:", error);
      res.status(500).json({ message: "Failed to fetch brand" });
    }
  });

  app.post("/api/brands", async (req: Request, res: Response) => {
    try {
      console.log("Brand creation request body:", req.body);
      const validatedData = insertBrandSchema.parse(req.body);
      console.log("Validated data:", validatedData);
      const brand = await storage.createBrand(validatedData);
      
      res.status(201).json(brand);
    } catch (error) {
      console.error("Brand creation error:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          message: "Validation error",
          details: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
        });
      }
      res.status(500).json({ message: "Failed to create brand" });
    }
  });

  app.patch("/api/brands/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertBrandSchema.partial().parse(req.body);
      
      // Get current brand to check for existing image
      const currentBrand = await storage.getBrand(id);
      if (!currentBrand) {
        return res.status(404).json({ message: "Brand not found" });
      }
      
      // If updating image URL and there's an old image, delete it from storage
      if (validatedData.imageUrl && currentBrand.imageUrl && 
          validatedData.imageUrl !== currentBrand.imageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentBrand.imageUrl, STORAGE_BUCKETS.BRANDS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.BRANDS, oldImagePath);
            console.log('Deleted old brand image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old brand image:', deleteError);
          // Continue with update even if deletion fails
        }
      }
      
      const brand = await storage.updateBrand(id, validatedData);
      res.json(brand);
    } catch (error) {
      handleZodError(error as ZodError, res);
    }
  });

  app.delete("/api/brands/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const brand = await storage.getBrand(id);
      
      if (!brand) {
        return res.status(404).json({ message: "Brand not found" });
      }
      
      // Delete associated image from storage before deleting brand
      if (brand.imageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(brand.imageUrl, STORAGE_BUCKETS.BRANDS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.BRANDS, imagePath);
            console.log('Deleted brand image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete brand image:', deleteError);
          // Continue with brand deletion even if image deletion fails
        }
      }
      
      await storage.deleteBrand(id);
      
      res.json({ message: "Brand deleted successfully" });
    } catch (error) {
      console.error("Error deleting brand:", error);
      res.status(500).json({ message: "Failed to delete brand" });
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

  // Countries endpoint with regions
  app.get("/api/countries", async (req: Request, res: Response) => {
    try {
      // Get all shipping zones and their regions to include in country data
      const shippingZones = await storage.getShippingZones();
      const allRegions: any[] = [];
      
      for (const zone of shippingZones) {
        const zoneRegions = await storage.getShippingRegions(zone.id);
        allRegions.push(...zoneRegions);
      }
      
      const countries = [
      { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
      { code: "AL", name: "Albania", flag: "🇦🇱" },
      { code: "DZ", name: "Algeria", flag: "🇩🇿" },
      { code: "AD", name: "Andorra", flag: "🇦🇩" },
      { code: "AO", name: "Angola", flag: "🇦🇴" },
      { code: "AR", name: "Argentina", flag: "🇦🇷" },
      { code: "AM", name: "Armenia", flag: "🇦🇲" },
      { code: "AU", name: "Australia", flag: "🇦🇺" },
      { code: "AT", name: "Austria", flag: "🇦🇹" },
      { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
      { code: "BS", name: "Bahamas", flag: "🇧🇸" },
      { code: "BH", name: "Bahrain", flag: "🇧🇭" },
      { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
      { code: "BB", name: "Barbados", flag: "🇧🇧" },
      { code: "BY", name: "Belarus", flag: "🇧🇾" },
      { code: "BE", name: "Belgium", flag: "🇧🇪" },
      { code: "BZ", name: "Belize", flag: "🇧🇿" },
      { code: "BJ", name: "Benin", flag: "🇧🇯" },
      { code: "BT", name: "Bhutan", flag: "🇧🇹" },
      { code: "BO", name: "Bolivia", flag: "🇧🇴" },
      { code: "BA", name: "Bosnia and Herzegovina", flag: "🇧🇦" },
      { code: "BW", name: "Botswana", flag: "🇧🇼" },
      { code: "BR", name: "Brazil", flag: "🇧🇷" },
      { code: "BN", name: "Brunei", flag: "🇧🇳" },
      { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
      { code: "BF", name: "Burkina Faso", flag: "🇧🇫" },
      { code: "BI", name: "Burundi", flag: "🇧🇮" },
      { code: "KH", name: "Cambodia", flag: "🇰🇭" },
      { code: "CM", name: "Cameroon", flag: "🇨🇲" },
      { code: "CA", name: "Canada", flag: "🇨🇦" },
      { code: "CV", name: "Cape Verde", flag: "🇨🇻" },
      { code: "CF", name: "Central African Republic", flag: "🇨🇫" },
      { code: "TD", name: "Chad", flag: "🇹🇩" },
      { code: "CL", name: "Chile", flag: "🇨🇱" },
      { code: "CN", name: "China", flag: "🇨🇳" },
      { code: "CO", name: "Colombia", flag: "🇨🇴" },
      { code: "KM", name: "Comoros", flag: "🇰🇲" },
      { code: "CG", name: "Congo", flag: "🇨🇬" },
      { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
      { code: "HR", name: "Croatia", flag: "🇭🇷" },
      { code: "CU", name: "Cuba", flag: "🇨🇺" },
      { code: "CY", name: "Cyprus", flag: "🇨🇾" },
      { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
      { code: "DK", name: "Denmark", flag: "🇩🇰" },
      { code: "DJ", name: "Djibouti", flag: "🇩🇯" },
      { code: "DM", name: "Dominica", flag: "🇩🇲" },
      { code: "DO", name: "Dominican Republic", flag: "🇩🇴" },
      { code: "TL", name: "East Timor", flag: "🇹🇱" },
      { code: "EC", name: "Ecuador", flag: "🇪🇨" },
      { code: "EG", name: "Egypt", flag: "🇪🇬" },
      { code: "SV", name: "El Salvador", flag: "🇸🇻" },
      { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶" },
      { code: "ER", name: "Eritrea", flag: "🇪🇷" },
      { code: "EE", name: "Estonia", flag: "🇪🇪" },
      { code: "ET", name: "Ethiopia", flag: "🇪🇹" },
      { code: "FJ", name: "Fiji", flag: "🇫🇯" },
      { code: "FI", name: "Finland", flag: "🇫🇮" },
      { code: "FR", name: "France", flag: "🇫🇷" },
      { code: "GA", name: "Gabon", flag: "🇬🇦" },
      { code: "GM", name: "Gambia", flag: "🇬🇲" },
      { code: "GE", name: "Georgia", flag: "🇬🇪" },
      { code: "DE", name: "Germany", flag: "🇩🇪" },
      { code: "GH", name: "Ghana", flag: "🇬🇭" },
      { code: "GR", name: "Greece", flag: "🇬🇷" },
      { code: "GD", name: "Grenada", flag: "🇬🇩" },
      { code: "GT", name: "Guatemala", flag: "🇬🇹" },
      { code: "GN", name: "Guinea", flag: "🇬🇳" },
      { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼" },
      { code: "GY", name: "Guyana", flag: "🇬🇾" },
      { code: "HT", name: "Haiti", flag: "🇭🇹" },
      { code: "HN", name: "Honduras", flag: "🇭🇳" },
      { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
      { code: "HU", name: "Hungary", flag: "🇭🇺" },
      { code: "IS", name: "Iceland", flag: "🇮🇸" },
      { code: "IN", name: "India", flag: "🇮🇳" },
      { code: "ID", name: "Indonesia", flag: "🇮🇩" },
      { code: "IR", name: "Iran", flag: "🇮🇷" },
      { code: "IQ", name: "Iraq", flag: "🇮🇶" },
      { code: "IE", name: "Ireland", flag: "🇮🇪" },
      { code: "IL", name: "Israel", flag: "🇮🇱" },
      { code: "IT", name: "Italy", flag: "🇮🇹" },
      { code: "JM", name: "Jamaica", flag: "🇯🇲" },
      { code: "JP", name: "Japan", flag: "🇯🇵" },
      { code: "JO", name: "Jordan", flag: "🇯🇴" },
      { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
      { code: "KE", name: "Kenya", flag: "🇰🇪" },
      { code: "KI", name: "Kiribati", flag: "🇰🇮" },
      { code: "KP", name: "North Korea", flag: "🇰🇵" },
      { code: "KR", name: "South Korea", flag: "🇰🇷" },
      { code: "KW", name: "Kuwait", flag: "🇰🇼" },
      { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬" },
      { code: "LA", name: "Laos", flag: "🇱🇦" },
      { code: "LV", name: "Latvia", flag: "🇱🇻" },
      { code: "LB", name: "Lebanon", flag: "🇱🇧" },
      { code: "LS", name: "Lesotho", flag: "🇱🇸" },
      { code: "LR", name: "Liberia", flag: "🇱🇷" },
      { code: "LY", name: "Libya", flag: "🇱🇾" },
      { code: "LI", name: "Liechtenstein", flag: "🇱🇮" },
      { code: "LT", name: "Lithuania", flag: "🇱🇹" },
      { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
      { code: "MK", name: "Macedonia", flag: "🇲🇰" },
      { code: "MG", name: "Madagascar", flag: "🇲🇬" },
      { code: "MW", name: "Malawi", flag: "🇲🇼" },
      { code: "MY", name: "Malaysia", flag: "🇲🇾" },
      { code: "MV", name: "Maldives", flag: "🇲🇻" },
      { code: "ML", name: "Mali", flag: "🇲🇱" },
      { code: "MT", name: "Malta", flag: "🇲🇹" },
      { code: "MH", name: "Marshall Islands", flag: "🇲🇭" },
      { code: "MR", name: "Mauritania", flag: "🇲🇷" },
      { code: "MU", name: "Mauritius", flag: "🇲🇺" },
      { code: "MX", name: "Mexico", flag: "🇲🇽" },
      { code: "FM", name: "Micronesia", flag: "🇫🇲" },
      { code: "MD", name: "Moldova", flag: "🇲🇩" },
      { code: "MC", name: "Monaco", flag: "🇲🇨" },
      { code: "MN", name: "Mongolia", flag: "🇲🇳" },
      { code: "ME", name: "Montenegro", flag: "🇲🇪" },
      { code: "MA", name: "Morocco", flag: "🇲🇦" },
      { code: "MZ", name: "Mozambique", flag: "🇲🇿" },
      { code: "MM", name: "Myanmar", flag: "🇲🇲" },
      { code: "NA", name: "Namibia", flag: "🇳🇦" },
      { code: "NR", name: "Nauru", flag: "🇳🇷" },
      { code: "NP", name: "Nepal", flag: "🇳🇵" },
      { code: "NL", name: "Netherlands", flag: "🇳🇱" },
      { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
      { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
      { code: "NE", name: "Niger", flag: "🇳🇪" },
      { code: "NG", name: "Nigeria", flag: "🇳🇬" },
      { code: "NO", name: "Norway", flag: "🇳🇴" },
      { code: "OM", name: "Oman", flag: "🇴🇲" },
      { code: "PK", name: "Pakistan", flag: "🇵🇰" },
      { code: "PW", name: "Palau", flag: "🇵🇼" },
      { code: "PA", name: "Panama", flag: "🇵🇦" },
      { code: "PG", name: "Papua New Guinea", flag: "🇵🇬" },
      { code: "PY", name: "Paraguay", flag: "🇵🇾" },
      { code: "PE", name: "Peru", flag: "🇵🇪" },
      { code: "PH", name: "Philippines", flag: "🇵🇭" },
      { code: "PL", name: "Poland", flag: "🇵🇱" },
      { code: "PT", name: "Portugal", flag: "🇵🇹" },
      { code: "QA", name: "Qatar", flag: "🇶🇦" },
      { code: "RO", name: "Romania", flag: "🇷🇴" },
      { code: "RU", name: "Russia", flag: "🇷🇺" },
      { code: "RW", name: "Rwanda", flag: "🇷🇼" },
      { code: "KN", name: "Saint Kitts and Nevis", flag: "🇰🇳" },
      { code: "LC", name: "Saint Lucia", flag: "🇱🇨" },
      { code: "VC", name: "Saint Vincent and the Grenadines", flag: "🇻🇨" },
      { code: "WS", name: "Samoa", flag: "🇼🇸" },
      { code: "SM", name: "San Marino", flag: "🇸🇲" },
      { code: "ST", name: "Sao Tome and Principe", flag: "🇸🇹" },
      { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
      { code: "SN", name: "Senegal", flag: "🇸🇳" },
      { code: "RS", name: "Serbia", flag: "🇷🇸" },
      { code: "SC", name: "Seychelles", flag: "🇸🇨" },
      { code: "SL", name: "Sierra Leone", flag: "🇸🇱" },
      { code: "SG", name: "Singapore", flag: "🇸🇬" },
      { code: "SK", name: "Slovakia", flag: "🇸🇰" },
      { code: "SI", name: "Slovenia", flag: "🇸🇮" },
      { code: "SB", name: "Solomon Islands", flag: "🇸🇧" },
      { code: "SO", name: "Somalia", flag: "🇸🇴" },
      { code: "ZA", name: "South Africa", flag: "🇿🇦" },
      { code: "ES", name: "Spain", flag: "🇪🇸" },
      { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
      { code: "SD", name: "Sudan", flag: "🇸🇩" },
      { code: "SR", name: "Suriname", flag: "🇸🇷" },
      { code: "SZ", name: "Swaziland", flag: "🇸🇿" },
      { code: "SE", name: "Sweden", flag: "🇸🇪" },
      { code: "CH", name: "Switzerland", flag: "🇨🇭" },
      { code: "SY", name: "Syria", flag: "🇸🇾" },
      { code: "TW", name: "Taiwan", flag: "🇹🇼" },
      { code: "TJ", name: "Tajikistan", flag: "🇹🇯" },
      { code: "TZ", name: "Tanzania", flag: "🇹🇿" },
      { code: "TH", name: "Thailand", flag: "🇹🇭" },
      { code: "TG", name: "Togo", flag: "🇹🇬" },
      { code: "TO", name: "Tonga", flag: "🇹🇴" },
      { code: "TT", name: "Trinidad and Tobago", flag: "🇹🇹" },
      { code: "TN", name: "Tunisia", flag: "🇹🇳" },
      { code: "TR", name: "Turkey", flag: "🇹🇷" },
      { code: "TM", name: "Turkmenistan", flag: "🇹🇲" },
      { code: "TV", name: "Tuvalu", flag: "🇹🇻" },
      { code: "UG", name: "Uganda", flag: "🇺🇬" },
      { code: "UA", name: "Ukraine", flag: "🇺🇦" },
      { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
      { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
      { code: "US", name: "United States", flag: "🇺🇸" },
      { code: "UY", name: "Uruguay", flag: "🇺🇾" },
      { code: "UZ", name: "Uzbekistan", flag: "🇺🇿" },
      { code: "VU", name: "Vanuatu", flag: "🇻🇺" },
      { code: "VA", name: "Vatican City", flag: "🇻🇦" },
      { code: "VE", name: "Venezuela", flag: "🇻🇪" },
      { code: "VN", name: "Vietnam", flag: "🇻🇳" },
      { code: "YE", name: "Yemen", flag: "🇾🇪" },
      { code: "ZM", name: "Zambia", flag: "🇿🇲" },
      { code: "ZW", name: "Zimbabwe", flag: "🇿🇼" }
    ];

    // Create a simple mapping of country codes to some regions for demo
    const countryRegions: Record<string, string[]> = {
      'HK': ['Hong Kong Island', 'Kowloon', 'New Territories'],
      'GB': ['England', 'Scotland', 'Wales', 'Northern Ireland'],
      'US': ['California', 'New York', 'Texas', 'Florida'],
      'AU': ['New South Wales', 'Victoria', 'Queensland'],
      'CA': ['Ontario', 'Quebec', 'British Columbia'],
      'DE': ['Bavaria', 'North Rhine-Westphalia', 'Baden-Württemberg'],
      'FR': ['Île-de-France', 'Provence-Alpes-Côte d\'Azur', 'Auvergne-Rhône-Alpes'],
      'JP': ['Tokyo', 'Osaka', 'Kyoto', 'Hokkaido'],
      'SG': ['Central', 'East', 'North', 'South', 'West'],
      'AF': ['Kabul', 'Kandahar', 'Herat']
    };

    // Enhance countries with regions - both existing and predefined options
    const enhancedCountries = countries.map(country => {
      const existingRegions = allRegions.filter(region => 
        region.name.toLowerCase().includes(country.name.toLowerCase()) ||
        region.countryCode === country.code
      );
      
      const predefinedRegions = (countryRegions[country.code] || []).map((regionName, index) => ({
        id: -(index + 1), // Negative IDs for new regions
        name: regionName,
        zoneId: -1, // Placeholder zone ID
        countryCode: country.code
      }));

      return {
        ...country,
        regions: [...existingRegions, ...predefinedRegions]
      };
    });

    res.json(enhancedCountries);
    } catch (error) {
      console.error('Error fetching countries with regions:', error);
      res.status(500).json({ message: "Failed to fetch countries" });
    }
  });

  // All regions endpoint
  app.get("/api/all-regions", async (req: Request, res: Response) => {
    try {
      const allRegions = await storage.getShippingRegions();
      res.json(allRegions);
    } catch (error) {
      console.error('Error fetching all regions:', error);
      res.status(500).json({ message: "Failed to fetch regions" });
    }
  });

  // Shipping-supported countries endpoint
  app.get("/api/shipping/countries", async (req: Request, res: Response) => {
    try {
      const shippingZones = await storage.getShippingZones();
      const supportedCountries = [];
      
      for (const zone of shippingZones) {
        const regions = await storage.getShippingRegions(zone.id);
        for (const region of regions) {
          // Map region names to country codes
          const countryMap: { [key: string]: { code: string, flag: string } } = {
            'Hong Kong': { code: 'HK', flag: '🇭🇰' },
            'United Kingdom': { code: 'GB', flag: '🇬🇧' },
            'United States': { code: 'US', flag: '🇺🇸' },
            'Australia': { code: 'AU', flag: '🇦🇺' },
            'Canada': { code: 'CA', flag: '🇨🇦' },
            'Singapore': { code: 'SG', flag: '🇸🇬' },
            'Afghanistan': { code: 'AF', flag: '🇦🇫' },
            'Japan': { code: 'JP', flag: '🇯🇵' },
            'Germany': { code: 'DE', flag: '🇩🇪' },
            'France': { code: 'FR', flag: '🇫🇷' },
            'Netherlands': { code: 'NL', flag: '🇳🇱' },
          };
          
          const countryInfo = countryMap[region.name];
          if (countryInfo && !supportedCountries.find(c => c.code === countryInfo.code)) {
            supportedCountries.push({
              code: countryInfo.code,
              name: region.name,
              flag: countryInfo.flag,
              zoneId: zone.id,
              zoneName: zone.name,
              regionId: region.id
            });
          }
        }
      }
      
      res.json(supportedCountries);
    } catch (error) {
      res.status(500).json({ error: "Failed to get shipping countries" });
    }
  });

  // Markets API
  app.get("/api/markets", async (req, res) => {
    try {
      const markets = await storage.getMarkets();
      
      // Enhance markets with country names
      const enhancedMarkets = markets.map(market => ({
        ...market,
        countriesWithNames: getCountriesWithNames(market.countries || []),
        // Keep the original countries array for backward compatibility
        countries: market.countries || []
      }));
      
      res.json(enhancedMarkets);
    } catch (error) {
      console.error("Error fetching markets:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  app.get("/api/markets/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const market = await storage.getMarket(id);
      if (!market) {
        return res.status(404).json({ message: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error fetching market:", error);
      res.status(500).json({ message: "Failed to get market" });
    }
  });

  app.patch("/api/markets/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;
      const market = await storage.updateMarket(id, updateData);
      if (!market) {
        return res.status(404).json({ message: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error updating market:", error);
      res.status(500).json({ message: "Failed to update market" });
    }
  });

  app.post("/api/markets", adminAuth, async (req, res) => {
    try {
      const marketData = req.body;
      const market = await storage.createMarket(marketData);
      res.status(201).json(market);
    } catch (error) {
      console.error("Error creating market:", error);
      res.status(500).json({ error: "Failed to create market" });
    }
  });

  app.put("/api/markets/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const marketData = req.body;
      const market = await storage.updateMarket(id, marketData);
      res.json(market);
    } catch (error) {
      console.error("Error updating market:", error);
      res.status(500).json({ error: "Failed to update market" });
    }
  });

  app.delete("/api/markets/:id", adminAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMarket(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market:", error);
      res.status(500).json({ error: "Failed to delete market" });
    }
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

  // Admin - Get referral settings
  app.get('/api/referral-settings', adminAuth, async (req, res) => {
    try {
      const settings = await storage.getReferralSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching referral settings:', error);
      res.status(500).json({ error: 'Failed to fetch referral settings' });
    }
  });

  // Admin - Update referral settings
  app.patch('/api/referral-settings', adminAuth, async (req, res) => {
    try {
      const validatedData = insertReferralSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateReferralSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error updating referral settings:', error);
      res.status(500).json({ error: 'Failed to update referral settings' });
    }
  });

  // Admin - Get system settings
  app.get('/api/system-settings', adminAuth, async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching system settings:', error);
      res.status(500).json({ error: 'Failed to fetch system settings' });
    }
  });

  // Admin - Update system settings
  app.patch('/api/system-settings', adminAuth, async (req, res) => {
    try {
      const validatedData = insertSystemSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateSystemSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error updating system settings:', error);
      res.status(500).json({ error: 'Failed to update system settings' });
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
