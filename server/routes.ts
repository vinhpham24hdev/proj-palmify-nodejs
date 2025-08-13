import type { Express, Request, Response } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { ZodError } from "zod";
import { initializeStorageBuckets, supabaseAdmin } from "./supabase";





// Authentication middleware for remaining endpoints
import { adminAuth } from './middleware/auth';
import { setupInitializationRoutes } from './api/initialization';

// Import API modules
import { registerStripeRoutes } from './api/stripe';
import { registerOrdersRoutes } from './api/orders';
import { registerProductsRoutes } from './api/products';
import customersRoutes from './api/customers';
import { registerBrandsRoutes } from './api/brands';
import { registerUploadsRoutes } from './api/uploads';
import { registerCollectionRoutes } from './api/collections';
import { registerShopRoutes } from './api/shop';
import { registerDiscountsRoutes } from './api/discounts';
import { registerWalletRoutes } from './api/wallet';
import { registerMenuRoutes } from './api/menus';
import { registerBannersRoutes } from './api/banners';
import { registerPromoBannersRoutes } from './api/promoBanners';
import { registerBlogPostsRoutes } from './api/blogPosts';
import { registerBlogCategoriesRoutes } from './api/blogCategories';

import { registerCategoriesRoutes } from './api/categories';
import { registerTagsRoutes } from './api/tags';
import { registerReferralsRoutes } from './api/referrals';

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
import { registerRewardPointsRoutes } from './api/reward-points';
import { registerConfigRoutes } from './api/config';
import { registerInventoryRoutes } from './api/inventory-routes';
import posRoutes from './api/pos';
import crmEat365Routes from './api/crm-eat365';
import pointConversionOnlyRouter from './api/crm-eat365/point-conversion-only-router';
import pointRollbackRouter from './api/crm-eat365/point-rollback';

export async function registerRoutes(app: Express): Promise<Server> {
  // Note: No local uploads directory - system uses Supabase storage exclusively

  // Initialize Supabase Storage buckets
  try {
    await initializeStorageBuckets();
  
  // Setup initialization API routes
  setupInitializationRoutes(app);
    console.log('Supabase Storage buckets initialized');
  } catch (error) {
    console.warn('Warning: Could not initialize storage buckets:', error);
  }

  // Register API modules
  registerStripeRoutes(app);
  registerOrdersRoutes(app);
  registerProductsRoutes(app);
  app.use('/api/customers', customersRoutes);
  registerBrandsRoutes(app);
  // registerUploadRoutes already handled in API modules
  registerCollectionRoutes(app);
  registerShopRoutes(app);
  registerDiscountsRoutes(app);
  registerWalletRoutes(app);
  registerMenuRoutes(app);
  registerBannersRoutes(app);
  registerPromoBannersRoutes(app);
  registerBlogPostsRoutes(app);
  registerBlogCategoriesRoutes(app);

  registerUploadsRoutes(app);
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

  registerPushNotificationsRoutes(app);
  registerExchangeRatesRoutes(app);
  registerNotificationsSettingsRoutes(app);
  registerRewardPointsRoutes(app);
  registerConfigRoutes(app);
  registerInventoryRoutes(app);
  
  // POS API routes
  app.use('/api/pos', posRoutes);
  
  // CRM-Eat365 API routes (maintaining original /member/query endpoint and adding /transaction, /coupon routes)
  app.use('/member', crmEat365Routes);
  app.use('/transaction', crmEat365Routes);
  app.use('/coupon', crmEat365Routes);
  
  // Point conversion routes - only policy endpoint, no redeem/rollback
  app.use('/point-conversion', pointConversionOnlyRouter);
  
  // Point rollback routes
  app.use('/point', pointRollbackRouter);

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

  // (Config and health endpoints moved to config API module)

  // Push Notifications endpoints
  // (Push notifications endpoints moved to push-notifications API module)

  // (Shop payment methods endpoint moved to shop-additional API module)

  // (Exchange rates endpoints moved to exchange-rates API module)



  // Storage images API endpoint for image selector
  app.get('/api/storage/images', adminAuth, async (req: Request, res: Response) => {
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
        const { data: { publicUrl } } = supabaseAdmin!.storage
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
