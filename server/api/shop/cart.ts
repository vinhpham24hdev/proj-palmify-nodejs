import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { productsStorage } from '../../storage/products';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import { insertCartItemSchema } from '../../../shared/schema';
import { z, ZodError } from 'zod';

// Error handler for validation errors
const handleZodError = (err: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

export function registerCartRoutes(app: Express): void {
  
  // Get Cart Items
  app.get("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const cartItems = await shopStorage.getCartItems(customerId);
      
      // Get product details for each cart item
      const cartWithProducts = [];
      for (const item of cartItems) {
        const product = await productsStorage.getProduct(item.productId);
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

  // Add to Cart
  app.post("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const cartData = { ...req.body, customerId };
      
      // Validate the cart data
      const validatedData = insertCartItemSchema.parse(cartData);
      
      const cartItem = await shopStorage.addToCart(validatedData);
      res.json(cartItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid cart data", errors: error.errors });
      }
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  // Update Cart Item
  app.patch("/api/shop/cart/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { quantity } = req.body;
      
      if (isNaN(id) || quantity === undefined) {
        return res.status(400).json({ message: "Invalid cart item ID or quantity" });
      }
      
      const updatedItem = await shopStorage.updateCartItem(id, quantity);
      
      if (!updatedItem) {
        return res.status(404).json({ message: "Cart item not found or removed" });
      }
      
      res.json(updatedItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  // Clear Cart
  app.delete("/api/shop/cart/clear", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const success = await shopStorage.clearCart(customerId);
      res.json({ success });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  // Remove Cart Item
  app.delete("/api/shop/cart/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid cart item ID" });
      }
      
      const success = await shopStorage.removeFromCart(id);
      
      if (!success) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      console.error("Error removing cart item:", error);
      res.status(500).json({ message: "Failed to remove cart item" });
    }
  });
}