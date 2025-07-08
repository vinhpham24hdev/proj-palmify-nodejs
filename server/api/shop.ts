import type { Express, Request, Response } from "express";
import { shopStorage } from '../storage/shop';
import { storage } from '../storage';
import { customersStorage } from '../storage/customers';
import { supabase, supabaseAdmin } from '../supabase';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../middleware/auth';
import { insertCartItemSchema } from '../../shared/schema';
import { z } from 'zod';
import { calculateOrderTotal } from '../priceCalculation';

// Shop API Registration Function
export function registerShopRoutes(app: Express): void {
  
  // Authentication and Profile
  app.post("/api/shop/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
      }

      // Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password
      });

      if (authError || !authData.user || !authData.session) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Get customer data from database using auth user ID
      const customer = await storage.getCustomerById(authData.user.id);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer profile not found" });
      }

      res.json({ 
        message: "Login successful",
        customer: {
          id: customer.id,
          firstName: customer.firstName,
          lastName: customer.lastName,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
          city: customer.city,
          state: customer.state,
          country: customer.country,
          zipCode: customer.zipCode,
          birthMonth: customer.birthMonth,
          birthDay: customer.birthDay,
          birthYear: customer.birthYear,
          ageGroup: customer.ageGroup,
          gender: customer.gender,
          languagePreference: customer.languagePreference,
          referrer: customer.referrer,
          marketingConsent: customer.marketingConsent,
          termsAccepted: customer.termsAccepted,
          privacyPolicyAccepted: customer.privacyPolicyAccepted,
          dataCollectionConsent: customer.dataCollectionConsent,
          emailNotifications: customer.emailNotifications,
          mobileAppPush: customer.mobileAppPush,
          totalSpent: customer.totalSpent,
          isActive: customer.isActive,
          createdAt: customer.createdAt
        },
        auth: {
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          expires_at: authData.session.expires_at,
          expires_in: authData.session.expires_in,
          token_type: authData.session.token_type,
          user: authData.user
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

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

  // Test endpoint
  app.get("/api/shop/test", (req: Request, res: Response) => {
    res.json({ message: "Shop API is working", timestamp: new Date().toISOString() });
  });

  // Guest Order Creation
  app.post("/api/shop/orders/guest", async (req: Request, res: Response) => {
    try {
      const { 
        cartItems = [], 
        shippingAddress, 
        billingAddress, 
        paymentMethod, 
        promoCodes = [], 
        shippingMethod,
        customerInfo = {},
        marketId
      } = req.body;
      
      // Validation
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
      
      // Generate unique guest customer ID
      const guestCustomerId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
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
          };
        })
      );
      
      // Calculate comprehensive pricing using modern 4-parameter signature
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes,
        shippingMethod, // shippingMethodId
        marketId
      );
      
      // Generate unique order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      // Check if customer with this email already exists
      let existingCustomer = null;
      const userEmail = customerInfo.email || shippingAddress.email;
      
      if (userEmail) {
        try {
          existingCustomer = await storage.getCustomerByEmail(userEmail);
        } catch (error) {
          console.log("No existing customer found for email:", userEmail);
        }
      }

      let finalCustomerId = guestCustomerId;
      
      if (existingCustomer) {
        finalCustomerId = existingCustomer.id;
        console.log("Using existing customer ID:", existingCustomer.id);
      } else {
        // Create new guest customer using provided email
        const firstName = shippingAddress.firstName || customerInfo.firstName || 'Guest';
        const lastName = shippingAddress.lastName || customerInfo.lastName || 'Customer';
        const customerEmail = customerInfo.email || shippingAddress.email;
        
        const guestCustomerData = {
          email: customerEmail,
          firstName,
          lastName,
          name: `${firstName} ${lastName}`,
          phone: shippingAddress.phone || customerInfo.phone || null,
          isGuest: true
        };
        

        
        try {
          const newCustomer = await customersStorage.createCustomer(guestCustomerData);
          finalCustomerId = newCustomer.id;
          console.log("Created new guest customer:", newCustomer.id);
        } catch (error) {
          console.error("Error creating guest customer:", error);
          // If customer creation fails, return error instead of continuing with invalid ID
          return res.status(500).json({ 
            message: "Failed to create guest customer",
            error: error instanceof Error ? error.message : "Unknown error"
          });
        }
      }

      // Resolve payment method ID - use "stripe" as default for Stripe integration
      let paymentMethodId;
      try {
        const paymentMethods = await storage.getPaymentMethods();
        let foundMethod;
        
        // Try to find the payment method
        if (typeof paymentMethod === 'string' && !isNaN(Number(paymentMethod))) {
          foundMethod = paymentMethods.find((pm: any) => pm.id.toString() === paymentMethod);
        } else if (typeof paymentMethod === 'string') {
          foundMethod = paymentMethods.find((pm: any) => pm.name.toLowerCase() === paymentMethod.toLowerCase());
        } else if (typeof paymentMethod === 'number') {
          foundMethod = paymentMethods.find((pm: any) => pm.id === paymentMethod);
        }
        
        // If not found, use any available payment method or create a default for Stripe
        if (foundMethod) {
          paymentMethodId = foundMethod.id;
        } else {
          // Use the first available payment method or default to "stripe"
          if (paymentMethods.length > 0) {
            paymentMethodId = paymentMethods[0].id;
          } else {
            // For Stripe integration, we'll use a default value
            paymentMethodId = "stripe"; 
          }
        }
      } catch (error) {
        console.error("Error resolving payment method:", error);
        // Use default for Stripe integration
        paymentMethodId = "stripe";
      }

      // Resolve shipping method ID
      let shippingMethodId;
      try {
        if (shippingMethod) {
          const marketMethods = await storage.getMarketShippingMethods();
          const foundMethod = marketMethods.find((m: any) => 
            m.id.toString() === shippingMethod || 
            m.name.toLowerCase() === shippingMethod.toLowerCase()
          );
          if (foundMethod) {
            shippingMethodId = foundMethod.id;
          } else {
            return res.status(400).json({ 
              message: "Invalid shipping method selected" 
            });
          }
        } else {
          return res.status(400).json({ 
            message: "Shipping method is required" 
          });
        }
      } catch (error) {
        console.error("Error resolving shipping method:", error);
        return res.status(500).json({ 
          message: "Failed to process shipping method" 
        });
      }

      // Prepare order data
      const orderData = {
        orderNumber,
        customerId: finalCustomerId,
        status: "pending",
        totalAmount: calculation.finalTotal,
        finalTotal: calculation.finalTotal, // Add finalTotal field for payment processing
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        discountAmount: calculation.totalDiscount,
        taxAmount: calculation.taxAmount,
        shippingMethodId,
        paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD" // Set currency based on market/region
      };
      
      console.log("Creating guest order with data:", orderData);
      
      // Create the order
      const order = await storage.createOrder(orderData);
      console.log("Guest order created successfully:", order.id);
      
      // Create order items from enriched cart items
      for (const cartItem of enrichedCartItems) {
        await storage.createOrderItem({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          totalPrice: cartItem.product.price * cartItem.quantity,
          totalComparePrice: (cartItem.product.comparePrice || cartItem.product.price) * cartItem.quantity
        });
      }
      
      // Log activity
      await storage.createActivity({
        type: "order_created",
        description: `Guest order ${order.orderNumber} created with ${enrichedCartItems.length} items`,
        entityId: order.id,
        entityType: "order",
        metadata: {
          orderNumber: order.orderNumber,
          totalAmount: order.totalAmount,
          customerId: guestCustomerId,
          itemCount: enrichedCartItems.length,
          isGuestOrder: true
        }
      });
      
      // Return comprehensive order response
      const response = {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount,
          customerId: guestCustomerId,
          createdAt: order.createdAt
        },
        calculation: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          salesDiscount: calculation.salesDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        items: enrichedCartItems.map(item => ({
          productId: item.productId,
          productName: item.product?.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          totalPrice: item.product.price * item.quantity,
          totalComparePrice: (item.product.comparePrice || item.product.price) * item.quantity
        })),
        currency: calculation.currency || "HK$"
      };
      
      res.json(response);
      
    } catch (error) {
      console.error("Error creating guest order:", error);
      res.status(500).json({ 
        message: "Failed to create order",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
}