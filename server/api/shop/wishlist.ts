import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';

export function registerWishlistRoutes(app: Express): void {
  
  // Get Wishlist
  app.get("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const wishlistItems = await shopStorage.getWishlistItems(customerId);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist items:", error);
      res.status(500).json({ message: "Failed to fetch wishlist items" });
    }
  });

  // Add to Wishlist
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

  // Clear Wishlist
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

  // Remove from Wishlist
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

  // Check if Product is in Wishlist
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
}