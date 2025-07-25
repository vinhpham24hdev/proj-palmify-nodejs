import type { Express } from "express";
import { registerAuthRoutes } from './auth';
import { registerProductRoutes } from './products';
import { registerCartRoutes } from './cart';
import { registerOrderRoutes } from './orders';
import { registerMembershipRoutes } from './membership';
import { registerReferralRoutes } from './referrals';
import { registerWishlistRoutes } from './wishlist';
import { registerWishlistRoutes } from './wishlist';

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
  registerWishlistRoutes(app);

  // Test endpoint
  app.get("/api/shop/test", (req, res) => {
    res.json({ message: "Shop API is working", timestamp: new Date().toISOString() });
  });
}