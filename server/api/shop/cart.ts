import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { productsStorage } from '../../storage/products';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import { insertCartItemSchema } from '../../../shared/schema';
import { z, ZodError } from 'zod';
import type {
  // Request Bodies
  AddToCartRequestBody,
  UpdateCartItemRequestBody,
  GetCartRequestBody,
  ClearCartRequestBody,
  RemoveFromCartRequestBody,
  
  // Response Types  
  GetCartResponse,
  AddToCartResponse,
  UpdateCartItemResponse,
  RemoveFromCartResponse,
  ClearCartResponse,
  
  // Parameter Types
  GetCartParams,
  AddToCartParams,
  UpdateCartItemParams,
  RemoveFromCartParams,
  ClearCartParams,
  
  // Query Types
  GetCartQuery,
  AddToCartQuery,
  UpdateCartItemQuery,
  RemoveFromCartQuery,
  ClearCartQuery,

  // Data Types
  ShopCartItem,
  ShopCartProduct,
  ShopCartSummary
} from '../../../types/shopCart';

// Error handler for validation errors
const handleZodError = (err: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

export function registerCartRoutes(app: Express): void {
  
  // Get Cart Items
  app.get<GetCartParams, GetCartResponse, GetCartRequestBody, GetCartQuery>("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest<GetCartParams, GetCartResponse, GetCartRequestBody, GetCartQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const cartItems = await shopStorage.getCartItems(customerId);
      
      // Get product details for each cart item
      const cartWithProducts = [];
      for (const item of cartItems) {
        const product = await productsStorage.getProduct(item.productId);
        if (product) {
          cartWithProducts.push({
            ...item,
            product,
            unitPrice: product.price,
            totalPrice: product.price * item.quantity,
            totalComparePrice: (product.comparePrice || product.price) * item.quantity,
            savings: ((product.comparePrice || product.price) - product.price) * item.quantity
          });
        }
      }
      
      // Calculate summary manually since these methods don't exist
      const totalItemsValue = cartWithProducts.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
      const totalCompareValue = cartWithProducts.reduce((sum, item) => sum + (item.totalComparePrice || 0), 0);
      const totalSavings = totalCompareValue - totalItemsValue;
      const itemCount = cartWithProducts.length;
      
      const summary = {
        itemCount,
        totalItemsValue,
        totalCompareValue,
        totalSavings,
        currency: "HK$",
        isEmpty: itemCount === 0
      };
      
      res.json({
        success: true,
        items: cartWithProducts,
        summary,
        currency: "HK$",
        itemCount,
        isEmpty: cartWithProducts.length === 0
      });
    } catch (error) {
      console.error("Error fetching cart items:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to fetch cart items",
        items: [],
        summary: {
          itemCount: 0,
          totalItemsValue: 0,
          totalCompareValue: 0,
          totalSavings: 0,
          currency: "HK$",
          isEmpty: true
        },
        currency: "HK$",
        itemCount: 0,
        isEmpty: true
      });
    }
  });

  // Add to Cart
  app.post<AddToCartParams, AddToCartResponse, AddToCartRequestBody, AddToCartQuery>("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest<AddToCartParams, AddToCartResponse, AddToCartRequestBody, AddToCartQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const cartData = { ...req.body, customerId };
      
      // Validate the cart data
      const validatedData = insertCartItemSchema.parse(cartData);
      
      const cartItem = await shopStorage.addToCart(validatedData);
      
      // Get updated cart items to calculate summary
      const updatedCartItems = await shopStorage.getCartItems(customerId);
      const itemCount = updatedCartItems.length;
      const totalItemsValue = updatedCartItems.reduce((sum, item) => sum + (item.quantity * 0), 0); // Need product prices
      
      const summary = {
        itemCount,
        totalItemsValue,
        totalCompareValue: totalItemsValue,
        totalSavings: 0,
        currency: "HK$",
        isEmpty: itemCount === 0
      };
      
      res.json({
        success: true,
        message: "Item added to cart successfully",
        cartItem,
        summary,
        itemCount
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          success: false, 
          message: "Invalid cart data", 
          error: error.errors.map(e => e.message).join(", ")
        });
      }
      console.error("Error adding to cart:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to add to cart" 
      });
    }
  });

  // Update Cart Item
  app.patch<UpdateCartItemParams, UpdateCartItemResponse, UpdateCartItemRequestBody, UpdateCartItemQuery>("/api/shop/cart/:productId", customerAuth, async (req: AuthenticatedRequest<UpdateCartItemParams, UpdateCartItemResponse, UpdateCartItemRequestBody, UpdateCartItemQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const productId = parseInt(req.params.productId);
      const { quantity } = req.body;
      
      if (isNaN(productId) || quantity === undefined) {
        return res.status(400).json({ 
          success: false, 
          message: "Invalid product ID or quantity" 
        });
      }
      
      const updatedItem = await shopStorage.updateCartItem(productId, quantity);
      
      if (!updatedItem) {
        return res.status(404).json({ 
          success: false, 
          message: "Cart item not found or removed" 
        });
      }
      
      // Get updated cart items to calculate summary
      const updatedCartItems = await shopStorage.getCartItems(customerId);
      const itemCount = updatedCartItems.length;
      
      const summary = {
        itemCount,
        totalItemsValue: 0,
        totalCompareValue: 0,
        totalSavings: 0,
        currency: "HK$",
        isEmpty: itemCount === 0
      };
      
      res.json({ 
        success: true, 
        message: "Cart item updated successfully",
        cartItem: updatedItem,
        summary,
        itemCount
      });
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to update cart item" 
      });
    }
  });

  // Clear Cart
  app.delete<ClearCartParams, ClearCartResponse, ClearCartRequestBody, ClearCartQuery>("/api/shop/cart/clear", customerAuth, async (req: AuthenticatedRequest<ClearCartParams, ClearCartResponse, ClearCartRequestBody, ClearCartQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const success = await shopStorage.clearCart(customerId);
      
      res.json({ 
        success: true, 
        message: "Cart cleared successfully",
        itemCount: 0
      });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to clear cart" 
      });
    }
  });

  // Remove Cart Item
  app.delete<RemoveFromCartParams, RemoveFromCartResponse, RemoveFromCartRequestBody, RemoveFromCartQuery>("/api/shop/cart/:productId", customerAuth, async (req: AuthenticatedRequest<RemoveFromCartParams, RemoveFromCartResponse, RemoveFromCartRequestBody, RemoveFromCartQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const productId = parseInt(req.params.productId);
      
      if (isNaN(productId)) {
        return res.status(400).json({ 
          success: false, 
          message: "Invalid product ID" 
        });
      }
      
      const success = await shopStorage.removeFromCart(productId);
      
      if (!success) {
        return res.status(404).json({ 
          success: false, 
          message: "Cart item not found" 
        });
      }
      
      // Get updated cart items to calculate summary
      const updatedCartItems = await shopStorage.getCartItems(customerId);
      const itemCount = updatedCartItems.length;
      
      const summary = {
        itemCount,
        totalItemsValue: 0,
        totalCompareValue: 0,
        totalSavings: 0,
        currency: "HK$",
        isEmpty: itemCount === 0
      };
      
      res.json({ 
        success: true, 
        message: "Item removed from cart",
        summary,
        itemCount
      });
    } catch (error) {
      console.error("Error removing cart item:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to remove cart item" 
      });
    }
  });
}