import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';

export function registerWishlistRoutes(app: Express): void {

  // Get wishlist (authenticated)
  app.get("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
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
      const customerId = req.user!.id;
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
      const customerId = req.user!.id;
      const success = await shopStorage.clearWishlist(customerId);
      res.json({ success });
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      res.status(500).json({ message: "Failed to clear wishlist" });
    }
  });

  // Check if product is in wishlist (authenticated)
  app.get("/api/shop/wishlist/check/:productId", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      const productId = parseInt(req.params.productId);
      const isInWishlist = await shopStorage.isInWishlist(customerId, productId);
      res.json({ isInWishlist });
    } catch (error) {
      console.error("Error checking wishlist:", error);
      res.status(500).json({ message: "Failed to check wishlist" });
    }
  });

  // Remove from wishlist (authenticated)
  app.delete("/api/shop/wishlist/:id", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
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

}