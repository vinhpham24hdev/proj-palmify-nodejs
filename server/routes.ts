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
import { registerTagsRoutes } from './api/tags';
import { registerReferralsRoutes } from './api/referrals';
import { registerShopAdditionalRoutes } from './api/shop-additional';
import { registerPushNotificationsRoutes } from './api/push-notifications';
import { registerExchangeRatesRoutes } from './api/exchange-rates';
import { registerNotificationsSettingsRoutes } from './api/notifications-settings';
import { registerPaymentMethodsRoutes } from './api/payments';
import { registerMarketsRoutes } from './api/markets';
import { registerActivitiesRoutes } from './api/activities';
import { registerNotificationsRoutes } from './api/notifications';
import { registerSettingsRoutes } from './api/settings';
import { registerDashboardRoutes } from './api/dashboard';
import { registerMembershipsRoutes } from './api/memberships';
import { registerSpecsRoutes } from './api/specs';
import { registerShippingRoutes } from './api/shipping';
import { registerAuthRoutes } from './api/auth';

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
  registerAuthRoutes(app);
  registerTagsRoutes(app);
  registerReferralsRoutes(app);
  registerShopAdditionalRoutes(app);
  registerPushNotificationsRoutes(app);
  registerExchangeRatesRoutes(app);
  registerNotificationsSettingsRoutes(app);

  // Remove session middleware - using simplified auth instead

  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors 
    });
  };
















































  // (Cart routes moved to shop API module)

  // (Tag routes moved to tags API module)








  // Guest mode price calculation API - accepts cart items directly
  // (calculate-price endpoint moved to shop API module)

  // (order-summary endpoint moved to shop API module)





























  // (Menu routes moved to menus API module)

  // (Menu CRUD endpoints moved to menus API module)

  // (Menu items endpoints moved to menus API module)

  // (Wishlist endpoints moved to shop-additional API module)



  // (Notifications settings endpoints moved to notifications-settings API module)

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
  // (Push notifications endpoints moved to push-notifications API module)

  // (Shop payment methods endpoint moved to shop-additional API module)

  // (Exchange rates endpoints moved to exchange-rates API module)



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
