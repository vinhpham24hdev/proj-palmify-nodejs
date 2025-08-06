import type { Express } from "express";
import { registerAuthRoutes } from './auth';
import { registerProductRoutes } from './products';
import { registerCartRoutes } from './cart';
import { registerOrderRoutes } from './orders';
import { registerMembershipRoutes } from './membership';
import { registerReferralRoutes } from './referrals';
import { registerWishlistRoutes } from './wishlist';
import saleProductsRoutes from './sale-products';
import newProductsRoutes from './new-products';

// Shop API Registration Function
export function registerShopRoutes(app: Express): void {
  
  // Register all shop modules
  registerAuthRoutes(app);
  registerProductRoutes(app);
  registerCartRoutes(app);
  registerOrderRoutes(app);
  registerMembershipRoutes(app);
  registerReferralRoutes(app);
  registerWishlistRoutes(app);

  // Sale products routes
  app.use('/api/shop/sale-products', saleProductsRoutes);

  // New products routes
  app.use('/api/shop/new-products', newProductsRoutes);

  // Test endpoint
  app.get("/api/shop/test", (req, res) => {
    res.json({ message: "Shop API is working", timestamp: new Date().toISOString() });
  });
}