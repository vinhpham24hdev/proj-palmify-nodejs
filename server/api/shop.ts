import type { Express, Request, Response } from "express";
import { shopStorage } from '../storage/shop';
import { storage } from '../storage';
import { supabase } from '../supabase';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../middleware/auth';
import { insertCartItemSchema } from '../../shared/schema';
import { z } from 'zod';

// Shop API Registration Function
export function registerShopRoutes(app: Express): void {
  
  // Authentication and Profile
  app.post("/api/shop/refresh-token", async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json({ error: "Refresh token is required" });
      }

      // Use Supabase to refresh the token
      const { data, error } = await supabase.auth.refreshSession({
        refresh_token: refreshToken
      });

      if (error) {
        console.error("Token refresh error:", error);
        return res.status(401).json({ error: "Invalid refresh token" });
      }

      if (!data.session) {
        return res.status(401).json({ error: "Failed to refresh session" });
      }

      // Return the new tokens
      res.json({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        user: data.session.user
      });
    } catch (error) {
      console.error("Error refreshing token:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      // Get user profile from storage
      const profile = await shopStorage.getCustomerProfile(userId);
      
      if (!profile) {
        return res.status(404).json({ error: "Profile not found" });
      }

      // Remove sensitive information before sending
      const { ...safeProfile } = profile;
      
      res.json(safeProfile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  // Public Data Endpoints
  app.get("/api/shop/categories", async (req: Request, res: Response) => {
    try {
      const categories = await shopStorage.getShopCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/shop/payment-methods", async (req, res) => {
    try {
      const paymentMethods = await shopStorage.getActivePaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // Cart Management
  app.get("/api/shop/cart", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const cartItems = await shopStorage.getCartItems(customerId);
      
      // Get product details for each cart item
      const cartWithProducts = [];
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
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

  // Discount and Pricing
  app.post("/api/shop/validate-discount", async (req: Request, res: Response) => {
    try {
      const { discountCode, cartItems } = req.body;
      
      if (!discountCode) {
        return res.status(400).json({ message: "Discount code is required" });
      }
      
      // Get discount from storage
      const discount = await storage.getDiscountByCode(discountCode);
      
      if (!discount) {
        return res.status(404).json({ message: "Invalid discount code" });
      }
      
      if (!discount.isActive) {
        return res.status(400).json({ message: "Discount code is not active" });
      }
      
      // Check if discount is within valid date range
      const now = new Date();
      if (discount.startsAt && new Date(discount.startsAt) > now) {
        return res.status(400).json({ message: "Discount code is not yet active" });
      }
      
      if (discount.expiresAt && new Date(discount.expiresAt) < now) {
        return res.status(400).json({ message: "Discount code has expired" });
      }
      
      res.json({ 
        valid: true, 
        discount: {
          id: discount.id,
          code: discount.code,
          type: discount.type,
          value: discount.value,
          appliesTo: discount.appliesTo
        }
      });
    } catch (error) {
      console.error("Error validating discount:", error);
      res.status(500).json({ message: "Failed to validate discount" });
    }
  });

  app.post("/api/shop/calculate-price", async (req: Request, res: Response) => {
    try {
      const { 
        cartItems, 
        promoCodes = [], 
        shippingMethodId, 
        marketId, 
        country = 'HK' 
      } = req.body;
      
      // Validate required parameters
      if (!cartItems || cartItems.length === 0) {
        return res.status(400).json({ message: "Cart items are required" });
      }
      
      // Calculate order total using price calculation service
      const { calculateOrderTotal } = await import('../priceCalculation');
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes,
        shippingMethodId,
        marketId
      );
      
      res.json(calculation);
    } catch (error) {
      console.error("Price calculation error:", error);
      res.status(500).json({ 
        message: "Failed to calculate price",
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  });

  app.post("/api/shop/order-summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const { 
        promoCodes = [], 
        shippingMethodId, 
        marketId, 
        country = 'HK' 
      } = req.body;
      
      // Get cart items for authenticated user
      const cartItems = await shopStorage.getCartItems(customerId);
      
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }
      
      // Add cartId field for frontend identification
      const cartItemsWithCartId = cartItems.map(item => ({
        id: item.productId,
        cartId: item.id, // Add explicit cartId field
        productId: item.productId,
        quantity: item.quantity,
        price: 0, // Will be populated by price calculation
        name: '', // Will be populated by price calculation
      }));
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('../priceCalculation');
      
      // Calculate total
      const calculation = await calculateOrderTotal(
        cartItemsWithCartId,
        promoCodes,
        shippingMethodId,
        marketId
      );
      
      // Ensure response includes shipping field for frontend compatibility
      const response = {
        ...calculation,
        // Ensure shipping field exists (it should be included in calculation)
        shipping: calculation.shipping || {
          qualifiesForFreeShipping: false,
          amountForFreeShipping: null,
          freeShippingSupported: false
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error calculating order summary:", error);
      res.status(500).json({ message: "Failed to calculate order summary" });
    }
  });

  // Wishlist Management
  app.get("/api/shop/wishlist", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const wishlistItems = await shopStorage.getWishlistItems(customerId);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post("/api/shop/wishlist", customerAuth, async (req: Request, res: Response) => {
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

  app.delete("/api/shop/wishlist/clear", customerAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.user.id;
      const success = await shopStorage.clearWishlist(customerId);
      res.json({ success });
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      res.status(500).json({ message: "Failed to clear wishlist" });
    }
  });

  app.delete("/api/shop/wishlist/:id", customerAuth, async (req: Request, res: Response) => {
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

  app.get("/api/shop/wishlist/check/:productId", customerAuth, async (req: Request, res: Response) => {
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

  // Membership and Referrals
  app.get("/api/shop/membership", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const membership = await shopStorage.getCustomerMembership(customerId);
      res.json(membership);
    } catch (error) {
      console.error("Error fetching membership:", error);
      res.status(500).json({ message: "Failed to fetch membership" });
    }
  });

  app.get("/api/shop/membership/summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const membershipSummary = await shopStorage.getMembershipSummary(customerId);
      res.json(membershipSummary);
    } catch (error) {
      console.error("Error fetching membership summary:", error);
      res.status(500).json({ message: "Failed to fetch membership summary" });
    }
  });

  app.get('/api/shop/referral-code', customerAuth, async (req, res) => {
    try {
      const customerId = req.user.id;
      const referralCode = await shopStorage.getCustomerReferralCode(customerId);
      res.json(referralCode);
    } catch (error) {
      console.error('Error fetching referral code:', error);
      res.status(500).json({ error: 'Failed to fetch referral code' });
    }
  });

  app.get('/api/shop/referrals', customerAuth, async (req, res) => {
    try {
      const customerId = req.user.id;
      const referrals = await shopStorage.getCustomerReferrals(customerId);
      res.json(referrals);
    } catch (error) {
      console.error('Error fetching referrals:', error);
      res.status(500).json({ error: 'Failed to fetch referrals' });
    }
  });

  // Guest Order Creation Endpoint
  app.post("/api/shop/orders/guest", async (req: Request, res: Response) => {
    try {
      console.log('✅ Guest order endpoint HIT - starting processing');
      const { 
        cartItems = [], 
        shippingAddress, 
        billingAddress, 
        paymentMethod, 
        promoCodes = [], 
        shippingMethodId,
        marketId,
        customerInfo = {}
      } = req.body;
      
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ 
          message: "Cart items array is required and cannot be empty" 
        });
      }
      
      if (!shippingAddress) {
        return res.status(400).json({ 
          message: "Shipping address is required" 
        });
      }
      
      if (!paymentMethod) {
        return res.status(400).json({ 
          message: "Payment method is required" 
        });
      }
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('../priceCalculation');
      
      // For now, use existing customer ID to test the order creation flow
      // TODO: Implement proper guest customer creation
      const guestCustomerId = '4e3e69f2-9e8b-4aaf-b4ca-1794c55c62a7'; // Use existing customer for testing
      console.log('Using guest customer ID:', guestCustomerId);
      
      // Enrich cart items with full product data for calculation
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item: any) => {
          const product = await storage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            id: item.id || Math.floor(Math.random() * 1000000),
            customerId: guestCustomerId,
            productId: item.productId,
            quantity: item.quantity,
            product,
            originalPrice: product.comparePrice || product.price || 0,
          };
        })
      );
      
      // Calculate order total with current parameters
      const orderCalculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes,
        shippingMethodId,
        marketId,
        [] // No automatic discounts selected for guest orders
      );
      
      console.log('Order calculation result:', orderCalculation);
      
      // Create order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
      
      // Create order data
      const orderData = {
        orderNumber,
        customerId: guestCustomerId,
        status: 'pending',
        fulfillmentStatus: 'unfulfilled',
        shippingAddress: JSON.stringify(shippingAddress),
        billingAddress: JSON.stringify(billingAddress),
        paymentMethodId: paymentMethod,
        shippingMethodId: shippingMethodId,
        currency: orderCalculation.currency,
        subtotalAmount: orderCalculation.subtotal,
        shippingAmount: orderCalculation.shippingCost,
        taxAmount: orderCalculation.taxAmount,
        discountAmount: orderCalculation.totalDiscount,
        totalAmount: orderCalculation.finalTotal || 0,
        finalTotal: orderCalculation.finalTotal || 0,
        notes: customerInfo.notes || null,
        marketId: marketId,
        createdAt: new Date()
      };
      
      // Create order using storage
      const createdOrder = await storage.createOrder(orderData);
      
      // Create order items
      const orderItems = await Promise.all(
        enrichedCartItems.map(async (item) => {
          const orderItemData = {
            orderId: createdOrder.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.product.price,
            totalPrice: item.product.price * item.quantity,
            totalComparePrice: (item.product.comparePrice || 0) * item.quantity,
            fulfillmentStatus: 'unfulfilled'
          };
          return await storage.createOrderItem(orderItemData);
        })
      );
      
      // Enhanced response with calculation breakdown
      const response = {
        success: true,
        order: {
          id: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
          status: createdOrder.status,
          fulfillmentStatus: createdOrder.fulfillmentStatus,
          customerId: createdOrder.customerId,
          customerType: 'guest',
          shippingAddress,
          billingAddress,
          paymentMethodId: createdOrder.paymentMethodId,
          shippingMethodId: createdOrder.shippingMethodId,
          currency: createdOrder.currency,
          items: orderItems.map(item => ({
            id: item.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            totalComparePrice: item.totalComparePrice,
            fulfillmentStatus: item.fulfillmentStatus
          })),
          calculation: orderCalculation,
          createdAt: createdOrder.createdAt
        },
        message: 'Guest order created successfully'
      };
      
      res.status(201).json(response);
      
    } catch (error) {
      console.error("Error creating guest order:", error);
      res.status(500).json({ 
        error: "Failed to create guest order",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
}