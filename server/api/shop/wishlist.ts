import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import {
  // Express Parameter Types
  GetWishlistParams, GetWishlistResponse, GetWishlistRequestBody, GetWishlistQuery,
  AddToWishlistParams, AddToWishlistResponse, AddToWishlistRequestBody, AddToWishlistQuery,
  RemoveFromWishlistParams, RemoveFromWishlistResponse, RemoveFromWishlistRequestBody, RemoveFromWishlistQuery,
  ClearWishlistParams, ClearWishlistResponse, ClearWishlistRequestBody, ClearWishlistQuery,
  CheckWishlistParams, CheckWishlistResponse, CheckWishlistRequestBody, CheckWishlistQuery,
  AddWishlistCompatibilityParams, AddWishlistCompatibilityResponse, AddWishlistCompatibilityRequestBody, AddWishlistCompatibilityQuery,
  RemoveWishlistCompatibilityParams, RemoveWishlistCompatibilityResponse, RemoveWishlistCompatibilityRequestBody, RemoveWishlistCompatibilityQuery
} from '../../../types/shopWishlist';

export function registerWishlistRoutes(app: Express): void {

  // Get wishlist (authenticated)
  app.get<GetWishlistParams, GetWishlistResponse, GetWishlistRequestBody, GetWishlistQuery>("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest<GetWishlistParams, GetWishlistResponse, GetWishlistRequestBody, GetWishlistQuery>, res: Response<GetWishlistResponse>) => {
    try {
      const customerId = req.user!.id;
      const wishlistItems = await shopStorage.getWishlistItems(customerId);
      // Convert Date objects to strings for mobile app compatibility
      const formattedItems = wishlistItems.map(item => ({
        ...item,
        createdAt: item.createdAt?.toISOString() || null
      }));
      res.json(formattedItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" } as GetWishlistErrorResponse);
    }
  });

  // Add to wishlist (authenticated)
  app.post<AddToWishlistParams, AddToWishlistResponse, AddToWishlistRequestBody, AddToWishlistQuery>("/api/shop/wishlist", customerAuth, async (req: AuthenticatedRequest<AddToWishlistParams, AddToWishlistResponse, AddToWishlistRequestBody, AddToWishlistQuery>, res: Response<AddToWishlistResponse>) => {
    try {
      const customerId = req.user!.id;
      const { productId } = req.body;
      
      if (!productId || typeof productId !== 'number') {
        return res.status(400).json({ 
          success: false, 
          message: "Valid product ID is required" 
        });
      }
      
      const wishlistItem = await shopStorage.addToWishlist({
        customerId,
        productId
      });
      
      // Convert Date to string for mobile app compatibility
      const formattedItem = {
        ...wishlistItem,
        createdAt: wishlistItem.createdAt?.toISOString() || null
      };
      
      res.json({
        success: true,
        item: formattedItem,
        message: "Product added to wishlist"
      });
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to add to wishlist" 
      });
    }
  });

  // Clear wishlist (authenticated) - MUST come before /:id route
  app.delete<ClearWishlistParams, ClearWishlistResponse, ClearWishlistRequestBody, ClearWishlistQuery>("/api/shop/wishlist/clear", customerAuth, async (req: AuthenticatedRequest<ClearWishlistParams, ClearWishlistResponse, ClearWishlistRequestBody, ClearWishlistQuery>, res: Response<ClearWishlistResponse>) => {
    try {
      const customerId = req.user!.id;
      const success = await shopStorage.clearWishlist(customerId);
      
      if (!success) {
        return res.status(500).json({
          success: false,
          message: "Failed to clear wishlist"
        });
      }
      
      res.json({
        success: true,
        message: "Wishlist cleared successfully"
      });
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to clear wishlist" 
      });
    }
  });

  // Check if product is in wishlist (authenticated)
  app.get<CheckWishlistParams, CheckWishlistResponse, CheckWishlistRequestBody, CheckWishlistQuery>("/api/shop/wishlist/check/:productId", customerAuth, async (req: AuthenticatedRequest<CheckWishlistParams, CheckWishlistResponse, CheckWishlistRequestBody, CheckWishlistQuery>, res: Response<CheckWishlistResponse>) => {
    try {
      const customerId = req.user!.id;
      const productId = parseInt(req.params.productId);
      
      if (isNaN(productId)) {
        return res.status(400).json({ 
          message: "Invalid product ID" 
        });
      }
      
      const isInWishlist = await shopStorage.isInWishlist(customerId, productId);
      res.json({ isInWishlist });
    } catch (error) {
      console.error("Error checking wishlist:", error);
      res.status(500).json({ message: "Failed to check wishlist" });
    }
  });

  // Remove from wishlist (authenticated)
  app.delete<RemoveFromWishlistParams, RemoveFromWishlistResponse, RemoveFromWishlistRequestBody, RemoveFromWishlistQuery>("/api/shop/wishlist/:id", customerAuth, async (req: AuthenticatedRequest<RemoveFromWishlistParams, RemoveFromWishlistResponse, RemoveFromWishlistRequestBody, RemoveFromWishlistQuery>, res: Response<RemoveFromWishlistResponse>) => {
    try {
      const customerId = req.user!.id;
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ 
          success: false, 
          message: "Invalid wishlist item ID" 
        });
      }
      
      const success = await shopStorage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ 
          success: false, 
          message: "Wishlist item not found" 
        });
      }
      
      res.json({ 
        success: true, 
        message: "Item removed from wishlist" 
      });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to remove from wishlist" 
      });
    }
  });

  // General wishlist endpoints (for compatibility) - Public endpoint
  app.post<AddWishlistCompatibilityParams, AddWishlistCompatibilityResponse, AddWishlistCompatibilityRequestBody, AddWishlistCompatibilityQuery>("/api/wishlist", async (req: Request<AddWishlistCompatibilityParams, AddWishlistCompatibilityResponse, AddWishlistCompatibilityRequestBody, AddWishlistCompatibilityQuery>, res: Response<AddWishlistCompatibilityResponse>) => {
    try {
      const { customerId, productId } = req.body;
      
      if (!customerId || !productId) {
        return res.status(400).json({ 
          message: "Customer ID and Product ID are required" 
        });
      }
      
      const wishlistItem = await shopStorage.addToWishlist({
        customerId,
        productId
      });
      
      // Convert Date to string for mobile app compatibility
      const formattedItem = {
        ...wishlistItem,
        createdAt: wishlistItem.createdAt?.toISOString() || null
      };
      res.json(formattedItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  // Remove wishlist compatibility endpoint - Public endpoint
  app.delete<RemoveWishlistCompatibilityParams, RemoveWishlistCompatibilityResponse, RemoveWishlistCompatibilityRequestBody, RemoveWishlistCompatibilityQuery>("/api/wishlist/:id", async (req: Request<RemoveWishlistCompatibilityParams, RemoveWishlistCompatibilityResponse, RemoveWishlistCompatibilityRequestBody, RemoveWishlistCompatibilityQuery>, res: Response<RemoveWishlistCompatibilityResponse>) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ 
          message: "Invalid wishlist item ID" 
        });
      }
      
      const success = await shopStorage.removeFromWishlist(id);
      
      if (!success) {
        return res.status(404).json({ 
          message: "Wishlist item not found" 
        });
      }
      
      res.json({ 
        message: "Item removed from wishlist" 
      });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

}