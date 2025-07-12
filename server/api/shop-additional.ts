import { Request, Response } from 'express';
// Removed centralized storage import - using dedicated storage modules
import { customerAuth, type AuthenticatedRequest } from '../middleware/auth';
import { calculateOrderTotal } from '../priceCalculation';
import { categoriesStorage } from '../storage/categories';
import { paymentMethodsStorage } from '../storage/payments';
import { discountsStorage } from '../storage/discounts';
import { shopStorage } from '../storage/shop';

export function registerShopAdditionalRoutes(app: any) {
  
  // Shop categories endpoint (public)
  app.get("/api/shop/categories", async (req: Request, res: Response) => {
    try {
      const categories = await categoriesStorage.getCategories();
      
      // Format for mobile with camelCase fields
      const formattedCategories = categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        isActive: cat.isActive,
        createdAt: cat.createdAt
      }));
      
      res.json(formattedCategories);
    } catch (error) {
      console.error("Error fetching shop categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Shop discount validation endpoint
  app.post("/api/shop/validate-discount", async (req: Request, res: Response) => {
    try {
      const { code, cartTotal } = req.body;
      
      if (!code) {
        return res.status(400).json({ 
          message: "Discount code is required",
          valid: false 
        });
      }
      
      const discount = await discountsStorage.getDiscountByCode(code);
      
      if (!discount) {
        return res.status(404).json({ 
          message: "Invalid discount code",
          valid: false 
        });
      }
      
      if (!discount.isActive) {
        return res.status(400).json({ 
          message: "This discount code is no longer active",
          valid: false 
        });
      }
      
      res.json({ 
        valid: true,
        discount: {
          id: discount.id,
          code: discount.code,
          name: discount.name,
          type: discount.type,
          value: discount.value,
          minimumAmount: discount.minimumAmount
        }
      });
    } catch (error) {
      console.error("Error validating discount:", error);
      res.status(500).json({ message: "Failed to validate discount" });
    }
  });

  // Shop available discounts endpoint
  app.post("/api/shop/available-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { cartItems, cartTotal } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Get all active automatic discounts
      const allDiscounts = await discountsStorage.getDiscounts();
      const automaticDiscounts = allDiscounts.filter(d => 
        d.isActive && 
        d.isAutomatic && 
        (!d.minimumAmount || cartTotal >= d.minimumAmount)
      );
      
      // Format for response
      const availableDiscounts = automaticDiscounts.map(discount => ({
        id: discount.id,
        name: discount.name,
        description: discount.description,
        type: discount.type,
        value: discount.value,
        minimumAmount: discount.minimumAmount
      }));
      
      res.json({
        discounts: availableDiscounts,
        count: availableDiscounts.length
      });
    } catch (error) {
      console.error("Error fetching available discounts:", error);
      res.status(500).json({ message: "Failed to fetch available discounts" });
    }
  });

  // Shop apply discounts endpoint
  app.post("/api/shop/apply-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { cartItems, discountIds, promoCodes } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Calculate order total with applied discounts
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes || [],
        null, // No shipping method for discount calculation
        null  // No market ID for discount calculation
      );
      
      res.json({
        originalTotal: calculation.subtotal,
        discountAmount: calculation.productDiscount + calculation.promoDiscount,
        finalTotal: calculation.finalTotal,
        appliedDiscounts: calculation.appliedDiscounts || []
      });
    } catch (error) {
      console.error("Error applying discounts:", error);
      res.status(500).json({ message: "Failed to apply discounts" });
    }
  });

  // Shop order total calculation endpoint
  app.post("/api/shop/calculate-order-total", async (req: Request, res: Response) => {
    try {
      const { cartItems, promoCodes, shippingMethod } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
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

  // Wishlist endpoints

  // Get wishlist (authenticated)
  app.get("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const wishlistItems = await shopStorage.getWishlistItems(customerId);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  // Add to wishlist (authenticated)
  app.post("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const { productId } = req.body;
      const wishlistItem = await shopStorage.addToWishlist({
        customerId,
        productId
      });
      res.json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  // Clear wishlist (authenticated) - MUST come before /:id route
  app.delete("/api/shop/wishlist/clear", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const success = await shopStorage.clearWishlist(customerId);
      res.json({ success });
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      res.status(500).json({ message: "Failed to clear wishlist" });
    }
  });

  // Remove from wishlist (authenticated)
  app.delete("/api/shop/wishlist/:id", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid wishlist item ID" });
      }
      
      const success = await shopStorage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      
      res.json({ message: "Item removed from wishlist" });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  // Check if product is in wishlist (authenticated)
  app.get("/api/shop/wishlist/check/:productId", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const productId = parseInt(req.params.productId);
      const isInWishlist = await shopStorage.isInWishlist(customerId, productId);
      res.json({ isInWishlist });
    } catch (error) {
      console.error("Error checking wishlist:", error);
      res.status(500).json({ message: "Failed to check wishlist" });
    }
  });

  // General wishlist endpoints (for compatibility)
  app.post("/api/wishlist", async (req: Request, res: Response) => {
    try {
      const wishlistData = req.body;
      const wishlistItem = await shopStorage.addToWishlist(wishlistData);
      res.json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  app.delete("/api/wishlist/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await shopStorage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      
      res.json({ message: "Item removed from wishlist" });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  // Shop payment methods endpoint (public)
  app.get("/api/shop/payment-methods", async (req: Request, res: Response) => {
    try {
      const paymentMethods = await paymentMethodsStorage.getPaymentMethods();
      // Filter only active payment methods for public endpoint
      const activePaymentMethods = paymentMethods.filter(method => method.isActive);
      res.json(activePaymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });
}