import type { Express, Request, Response } from "express";
import { shopStorage } from '../storage/shop';
// Removed centralized storage import - using dedicated storage modules
import { customersStorage } from '../storage/customers';
import { supabase, supabaseAdmin } from '../supabase';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../middleware/auth';
import { insertCartItemSchema, insertCustomerSchema } from '../../shared/schema';
import { z, ZodError } from 'zod';
import { calculateOrderTotal } from '../services/priceCalculation';
import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';
import { marketsStorage } from '../storage/markets';
import { activitiesStorage } from '../storage/activities';
import { discountsStorage } from '../storage/discounts';
import { membershipsStorage } from '../storage/memberships';
import { referralsStorage } from '../storage/referrals';
import { settingsStorage } from '../storage/settings';
import { db } from '../db';
import { customerRewardPoints } from '../../shared/schema';
import InventoryService from '../services/inventoryService';
import { paymentMethodsStorage } from '../storage/payments';

// Error handler for validation errors
const handleZodError = (err: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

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
      const customer = await customersStorage.getCustomer(authData.user.id);
      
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
      // Accept both refreshToken and refresh_token for backward compatibility
      const { refreshToken, refresh_token } = req.body;
      const tokenToRefresh = refreshToken || refresh_token;
      
      if (!tokenToRefresh) {
        return res.status(400).json({ message: "Refresh token is required" });
      }

      // Use Supabase Admin to refresh the token (same as backup file)
      const { data: authData, error: authError } = await supabaseAdmin.auth.refreshSession({
        refresh_token: tokenToRefresh
      });

      if (authError || !authData.session) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
      }

      // Return the new tokens in the same format as the old API
      res.json({
        message: "Token refreshed successfully",
        auth: {
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          expires_at: authData.session.expires_at,
          expires_in: authData.session.expires_in,
          token_type: authData.session.token_type
        }
      });
    } catch (error) {
      console.error("Token refresh error:", error);
      res.status(500).json({ message: "Token refresh failed" });
    }
  });

  app.get("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      // Get customer data from shop storage
      const customer = await shopStorage.getCustomer(userId);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer profile not found" });
      }

      console.log("Profile endpoint - returning customer wrapped response");
      const response = {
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
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Profile fetch error:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Customer registration endpoint (for mobile app)
  app.post("/api/shop/register", async (req: Request, res: Response) => {
    console.log("=== REGISTRATION REQUEST START ===");
    console.log("Request body:", JSON.stringify(req.body, null, 2));
    console.log("Request headers:", req.headers);

    try {
      const {
        firstName,
        lastName,
        email,
        password,
        ageGroup,
        languagePreference,
        birthMonth,
        birthDay,
        gender,
        referrer,
        termsAccepted,
        privacyPolicyAccepted,
        dataCollectionConsent,
        marketingConsent,
        emailNotifications,
        mobileAppPush
      } = req.body;

      console.log("Extracted fields:", { firstName, lastName, email, ageGroup, termsAccepted });

      // Validate required fields
      if (!firstName || !lastName || !email || !password) {
        console.log("Missing required fields validation failed");
        return res.status(400).json({ 
          message: "Missing required fields: firstName, lastName, email, password",
          received: { firstName: !!firstName, lastName: !!lastName, email: !!email, password: !!password }
        });
      }

      if (!termsAccepted) {
        console.log("Terms acceptance validation failed");
        return res.status(400).json({ 
          message: "Terms and conditions must be accepted" 
        });
      }

      // Check if customer already exists in database
      console.log("Checking for existing customer with email:", email);
      const existingCustomer = await customersStorage.getCustomerByEmail(email);
      if (existingCustomer) {
        console.log("Customer already exists:", existingCustomer.id);
        return res.status(409).json({ 
          message: "Customer with this email already exists" 
        });
      }

      // Create user in Supabase Auth
      console.log("Creating Supabase Auth user...");
      console.log("Environment check - SUPABASE_URL:", !!process.env.SUPABASE_URL);
      console.log("Environment check - SUPABASE_SERVICE_ROLE_KEY:", !!process.env.SUPABASE_SERVICE_ROLE_KEY);

      const { supabaseAdmin } = await import('../supabase');
      console.log("Imported supabaseAdmin:", !!supabaseAdmin);

      if (!supabaseAdmin) {
        console.error("CRITICAL: Supabase admin client is not available");
        console.error("This usually means environment variables are not properly configured in production");
        console.error("Required variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
        return res.status(500).json({ 
          message: "Authentication service unavailable - Supabase configuration error",
          debug: {
            environment: process.env.NODE_ENV || 'development',
            hasUrl: !!process.env.SUPABASE_URL,
            hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
          }
        });
      }

      // Check if user already exists in Supabase Auth
      const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) {
        console.error("Error checking existing users:", listError);
      } else {
        const existingUser = existingUsers.users.find(user => user.email === email.toLowerCase().trim());
        if (existingUser) {
          console.log("User already exists in Supabase Auth:", email);
          return res.status(409).json({ 
            message: "User with this email already exists" 
          });
        }
      }

      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: email.toLowerCase().trim(),
        password: password,
        email_confirm: true, // Auto-confirm email for mobile app registration
        user_metadata: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          full_name: `${firstName.trim()} ${lastName.trim()}`,
          ageGroup: ageGroup || null,
          languagePreference: languagePreference || "en",
          birthMonth: birthMonth || null,
          birthDay: birthDay || null,
          gender: gender || null,
          referrer: referrer || null,
          termsAccepted: termsAccepted || false,
          privacyPolicyAccepted: privacyPolicyAccepted || false,
          dataCollectionConsent: dataCollectionConsent || false,
          marketingConsent: marketingConsent || false,
          emailNotifications: emailNotifications || false,
          mobileAppPush: mobileAppPush || false,
          role: "customer" // Explicitly set role
        }
      });

      if (authError) {
        console.error("Supabase Auth creation error:", authError);
        if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
          return res.status(409).json({ 
            message: "User with this email already exists",
            error: authError.message 
          });
        }
        return res.status(500).json({ 
          message: "Failed to create user account",
          error: authError.message 
        });
      }

      if (!authData.user) {
        console.error("No user data returned from Supabase");
        return res.status(500).json({ 
          message: "Failed to create user account - no user data returned" 
        });
      }

      console.log("Supabase Auth user created successfully:", authData.user.id);

      // Hash password for database storage (backup authentication)
      const bcrypt = await import('bcrypt');
      const hashedPassword = await bcrypt.hash(password, 10);

      // Prepare customer data with Supabase Auth user ID
      const customerData = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        ageGroup: ageGroup || null,
        languagePreference: languagePreference || "en",
        birthMonth: birthMonth || null,
        birthDay: birthDay || null,
        gender: gender || null,
        referrer: referrer || null,
        termsAccepted: termsAccepted || false,
        privacyPolicyAccepted: privacyPolicyAccepted || false,
        dataCollectionConsent: dataCollectionConsent || false,
        marketingConsent: marketingConsent || false,
        emailNotifications: emailNotifications || false,
        mobileAppPush: mobileAppPush || false,
        isActive: true
      };

      try {
        console.log("Validating customer data with schema...");
        const validatedData = insertCustomerSchema.parse(customerData);

        console.log("Creating customer in database...");
        const customer = await customersStorage.createCustomerWithId(authData.user.id, validatedData);
        console.log("Customer created successfully:", customer.id);

        // Create customer profile in Supabase profiles table
        console.log("Creating Supabase profile...");
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert({
            id: authData.user.id,
            email: email.toLowerCase().trim(),
            first_name: firstName.trim(), // Use snake_case for database column
            last_name: lastName.trim(),   // Use snake_case for database column
            role: 'customer'
          });

        if (profileError) {
          console.error("Profile creation error:", profileError);
          // Continue anyway - profile might already exist
        } else {
          console.log("Supabase profile created successfully");
        }

        // Log registration activity
        await activitiesStorage.createActivity({
          type: "customer_registered",
          description: `New customer registered: ${customer.email}`,
          entityId: customer.id,
          entityType: "customer"
        });

        // Process referral code if provided
        let referralProcessed = false;
        if (referrer && referrer.trim()) {
          try {
            console.log("Processing referral code:", referrer);
            
            // Validate referral code
            const referralCode = await referralsStorage.getReferralCodeByCode(referrer.trim().toUpperCase());
            
            if (referralCode && referralCode.isActive) {
              console.log("Valid referral code found, creating referral record...");
              
              // Create the referral record
              const newReferral = await referralsStorage.createReferral({
                referrerId: referralCode.customerId,
                referredId: customer.id,
                referralCodeId: referralCode.id,
                status: "completed",
                referrerRewardClaimed: false,
                referrerRewardType: "points",
                referrerRewardValue: 100, // From referral settings
                newCustomerRewardClaimed: false,
                newCustomerRewardType: "points", 
                newCustomerRewardValue: 50, // From referral settings
                completedAt: new Date()
              });
              
              // Update referral code usage count
              await referralsStorage.updateReferralCode(referralCode.id, {
                usageCount: referralCode.usageCount + 1
              });
              
              console.log("Referral processed successfully:", newReferral.id);
              
              // Award referral reward points based on settings
              const referralSettings = await settingsStorage.getReferralSettings();
              
              if (referralSettings) {
                // Award points to referrer (the customer who owns the referral code)
                if (referralSettings.referrerPointsEnabled && referralSettings.referrerPointsAmount > 0) {
                  try {
                    // Add reward points using direct database insert
                    await db.insert(customerRewardPoints).values({
                      customerId: referralCode.customerId,
                      points: referralSettings.referrerPointsAmount,
                      earnedFromOrderId: null,
                      expiryDate: null, // No expiry for referral rewards
                      isActive: true,
                      description: `Referral reward - Referred customer: ${customer.email}`
                    });
                    console.log(`Awarded ${referralSettings.referrerPointsAmount} points to referrer ${referralCode.customerId}`);
                  } catch (pointsError) {
                    console.error("Error awarding referrer points:", pointsError);
                  }
                }
                
                // Award points to new customer
                if (referralSettings.newCustomerPointsEnabled && referralSettings.newCustomerPointsAmount > 0) {
                  try {
                    // Add welcome bonus points using direct database insert
                    await db.insert(customerRewardPoints).values({
                      customerId: customer.id,
                      points: referralSettings.newCustomerPointsAmount,
                      earnedFromOrderId: null,
                      expiryDate: null, // No expiry for welcome bonus
                      isActive: true,
                      description: `Welcome bonus - Used referral code: ${referrer}`
                    });
                    console.log(`Awarded ${referralSettings.newCustomerPointsAmount} points to new customer ${customer.id}`);
                  } catch (pointsError) {
                    console.error("Error awarding new customer points:", pointsError);
                  }
                }
              }
              
              referralProcessed = true;
            } else {
              console.log("Invalid or inactive referral code provided:", referrer);
            }
          } catch (referralError) {
            console.error("Error processing referral code:", referralError);
            // Don't fail registration if referral processing fails
          }
        }

        // Create membership record for the new customer
        try {
          console.log("Creating initial membership for new customer...");
          
          // Get all membership levels to find the starter tier (lowest minSpendAmount)
          const membershipLevels = await membershipsStorage.getMembershipLevels();
          
          if (membershipLevels.length > 0) {
            // Find the starter tier (lowest spend requirement)
            const starterTier = membershipLevels[0]; // Already sorted by minSpendAmount ASC
            
            const newMembership = await membershipsStorage.createCustomerMembership({
              customerId: customer.id,
              membershipLevelId: starterTier.id,
              totalSpent: 0, // New customer starts with 0 total spent
              isActive: true
            });
            
            console.log(`Created membership record for customer ${customer.id} with tier ${starterTier.name} (ID: ${starterTier.id})`);
          } else {
            console.warn("No membership levels found - skipping membership creation");
          }
        } catch (membershipError) {
          console.error("Error creating membership record:", membershipError);
          // Don't fail registration if membership creation fails
        }

        // Sign in the user immediately after registration
        const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
          email: email.toLowerCase().trim(),
          password: password
        });

        if (signInError) {
          console.error("Auto sign-in failed:", signInError);
          // Return success but indicate manual login needed
          res.status(201).json({ 
            message: "Registration successful",
            customer: {
              id: customer.id,
              firstName: customer.firstName,
              lastName: customer.lastName,
              name: customer.name,
              email: customer.email,
              ageGroup: customer.ageGroup,
              languagePreference: customer.languagePreference,
              gender: customer.gender,
              marketingConsent: customer.marketingConsent,
              createdAt: customer.createdAt
            },
            auth: {
              userId: authData.user.id,
              emailConfirmed: true,
              needsLogin: true
            }
          });
        } else {
          // Return session tokens for immediate authentication
          res.status(201).json({ 
            message: "Registration successful",
            customer: {
              id: customer.id,
              firstName: customer.firstName,
              lastName: customer.lastName,
              name: customer.name,
              email: customer.email,
              ageGroup: customer.ageGroup,
              languagePreference: customer.languagePreference,
              gender: customer.gender,
              marketingConsent: customer.marketingConsent,
              createdAt: customer.createdAt
            },
            session: {
              access_token: signInData.session.access_token,
              refresh_token: signInData.session.refresh_token,
              expires_at: signInData.session.expires_at,
              expires_in: signInData.session.expires_in,
              token_type: signInData.session.token_type
            },
            auth: {
              userId: authData.user.id,
              emailConfirmed: true,
              needsLogin: false
            }
          });
        }
      } catch (dbError) {
        // If database creation fails, clean up the Supabase Auth user
        console.error("Database creation failed, cleaning up auth user:", dbError);
        if (authData?.user?.id) {
          try {
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
            console.log("Auth user cleanup completed");
          } catch (cleanupError) {
            console.error("Auth user cleanup failed:", cleanupError);
          }
        }
        throw dbError;
      }
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Check email availability (for mobile app)
  app.post("/api/shop/check-email", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const existingCustomer = await customersStorage.getCustomerByEmail(email.toLowerCase().trim());
      
      return res.json({
        available: !existingCustomer,
        message: existingCustomer ? "Email already registered" : "Email available"
      });
    } catch (error) {
      console.error("Email check error:", error);
      return res.status(500).json({ message: "Failed to check email availability" });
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

  // Simplified discount validation endpoint (main logic moved to calculate-price)
  app.post("/api/shop/validate-discount", async (req: Request, res: Response) => {
    try {
      const { 
        codes = [], 
        discountCode,
        code,
        cartItems = [], 
        cartTotal = 0, 
        customerId, 
        shippingCountry 
      } = req.body;
      
      // Handle backward compatibility for both 'code' and 'discountCode' parameters
      let discountCodes: string[] = [];
      if (codes && Array.isArray(codes)) {
        discountCodes = codes;
      } else if (discountCode) {
        discountCodes = [discountCode];
      } else if (code) {
        discountCodes = [code];
      }
      
      // If no codes provided, return empty arrays
      if (discountCodes.length === 0) {
        return res.json({
          appliedDiscounts: [],
          ignoredDiscounts: []
        });
      }
      
      // Prepare validation context
      const validationContext = {
        customerEmail: customerId, // For backwards compatibility, treat customerId as email
        cartItems: cartItems.map((item: any) => ({
          productId: item.productId || item.id,
          quantity: item.quantity || 1,
          price: item.price
        })),
        cartTotal,
        shippingCountry
      };

      // Use consolidated priceCalculation discount validation
      const { processDiscountValidation } = await import('../services/discountValidation');
      const result = await processDiscountValidation(
        validationContext.cartItems.map(item => ({
          id: item.productId,
          customerId: customerId || 'guest',
          productId: item.productId,
          quantity: item.quantity,
          product: {
            id: item.productId,
            name: '',
            price: item.price
          }
        })),
        discountCodes,
        validationContext
      );

      // Return the new clean response format
      res.json({
        appliedDiscounts: result.appliedDiscounts,
        ignoredDiscounts: result.ignoredDiscounts
      });

    } catch (error) {
      console.error("Error validating discount:", error);
      res.status(500).json({ 
        error: 'Internal server error',
        appliedDiscounts: [],
        ignoredDiscounts: []
      });
    }
  });

  // Get available automatic discounts
  app.get("/api/shop/automatic-discounts", async (req: Request, res: Response) => {
    try {
      const automaticDiscounts = await shopStorage.getAutomaticDiscounts();
      
      // Return the discounts with their IDs for client use
      const discountsWithIds = automaticDiscounts.map(discount => ({
        id: discount.id,
        name: discount.name,
        type: discount.type,
        value: discount.value,
        category: discount.category,
        description: discount.description,
        minimumAmount: discount.minimumAmount,
        isActive: discount.isActive
      }));
      
      res.json(discountsWithIds);
    } catch (error) {
      console.error("Error fetching automatic discounts:", error);
      res.status(500).json({ error: "Failed to fetch automatic discounts" });
    }
  });

  // Test endpoint to demonstrate comprehensive validation
  app.get("/api/shop/test-validation", async (req: Request, res: Response) => {
    try {
      const { DiscountValidationService } = await import('../services/discountValidation');
      
      const testScenarios = [
        {
          name: "Valid discount with requirements",
          code: "1231",
          context: {
            cartItems: [{ productId: 8, quantity: 2, price: 25.99 }],
            cartTotal: 51.98
          }
        },
        {
          name: "Invalid discount code",
          code: "NONEXISTENT",
          context: {
            cartItems: [{ productId: 8, quantity: 1, price: 25.99 }],
            cartTotal: 25.99
          }
        },
        {
          name: "Valid discount (ABC)",
          code: "ABC",
          context: {
            cartItems: [{ productId: 8, quantity: 1, price: 25.99 }],
            cartTotal: 25.99
          }
        }
      ];

      const results = [];
      for (const scenario of testScenarios) {
        const result = await DiscountValidationService.validateDiscount(
          scenario.code,
          scenario.context
        );
        results.push({
          scenario: scenario.name,
          code: scenario.code,
          ...result
        });
      }

      res.json({
        message: "Enhanced discount validation test results",
        results
      });

    } catch (error) {
      console.error("Error testing validation:", error);
      res.status(500).json({ message: "Failed to test validation" });
    }
  });

  app.post("/api/shop/calculate-price", async (req: Request, res: Response) => {
    try {
      const { 
        cartItems: frontendCartItems = [], 
        promoCodes = [], 
        shippingMethodId, 
        marketId, 
        country = 'HK',
        email // Added email field for discount usage tracking
      } = req.body;
      
      // Validate required parameters
      if (!Array.isArray(frontendCartItems)) {
        return res.status(400).json({ 
          message: "Cart items array is required" 
        });
      }

      if (frontendCartItems.length === 0) {
        return res.json({
          isEmpty: true,
          message: "Cart is empty",
          itemCount: 0,
          currency: country === 'HK' ? 'HK$' : '$',
          items: [],
          appliedDiscounts: [],
          ignoredDiscounts: [],
          breakdown: {
            totalItemsValue: 0,
            productDiscount: 0,
            salesDiscount: 0,
            promoDiscount: 0,
            buyXGetYDiscount: 0,
            totalDiscount: 0,
            subtotal: 0,
            shippingCost: 0,
            taxAmount: 0,
            finalTotal: 0,
            salesDiscountDetails: {
              itemsOnSale: 0,
              totalSavings: 0,
              averageDiscountPercentage: 0
            }
          }
        });
      }

      // Enrich cart items with full product data
      const enrichedCartItems = await Promise.all(
        frontendCartItems.map(async (item: any) => {
          const product = await productsStorage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            ...item,
            product,
            unitPrice: product.price || 0,
            totalPrice: (product.price || 0) * item.quantity,
            totalComparePrice: (product.comparePrice || 0) * item.quantity
          };
        })
      );

      // Calculate cart total for discount validation
      const cartTotal = enrichedCartItems.reduce((sum, item) => sum + item.totalPrice, 0);

      // Prepare validation context for discount processing
      const validationContext = {
        customerEmail: email || '',
        cartItems: enrichedCartItems.map((item: any) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product.price
        })),
        cartTotal,
        shippingCountry: country
      };

      // Extract promo codes from request
      const promoCodeStrings = promoCodes.map((code: any) => 
        typeof code === 'string' ? code : code.code || ''
      ).filter(Boolean);

      // Calculate order total using price calculation service with discount validation
      const { calculateOrderTotal } = await import('../services/priceCalculation');
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodeStrings, // Pass promo codes as strings for processing
        shippingMethodId,
        marketId,
        validationContext
      );

      // Extract discount results from calculation
      const appliedDiscounts = calculation.validatedDiscounts?.appliedDiscounts || [];
      const ignoredDiscounts = calculation.validatedDiscounts?.ignoredDiscounts || [];

      // Create final response with enriched items and discount validation results
      res.json({
        ...calculation,
        items: enrichedCartItems,
        itemCount: enrichedCartItems.reduce((total, item) => total + item.quantity, 0),
        appliedDiscounts,
        ignoredDiscounts
      });
    } catch (error) {
      console.error("Price calculation error:", error);
      res.status(500).json({ 
        message: "Failed to calculate price",
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
        appliedDiscounts: [],
        ignoredDiscounts: []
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
        return res.status(400).json({ 
          message: "Cart is empty",
          isEmpty: true,
          currency: country === 'HK' ? 'HK$' : '$',
          itemCount: 0
        });
      }
      
      // Enrich cart items with product details for accurate calculations
      const enrichedCartItems = [];
      for (const cartItem of cartItems) {
        const product = await shopStorage.getProduct(cartItem.productId);
        if (product) {
          enrichedCartItems.push({
            id: cartItem.id,
            cartId: cartItem.id, // Add explicit cartId field for frontend identification
            productId: cartItem.productId,
            quantity: cartItem.quantity,
            product: {
              id: product.id,
              name: product.name,
              price: product.price,
              comparePrice: product.comparePrice || product.price,
              imageUrl: product.imageUrl,
              description: product.description,
              imageGallery: product.imageGallery || []
            },
            unitPrice: product.price,
            totalPrice: product.price * cartItem.quantity,
            totalComparePrice: (product.comparePrice || product.price) * cartItem.quantity,
            savings: product.comparePrice ? (product.comparePrice - product.price) * cartItem.quantity : 0
          });
        }
      }
      
      // Import price calculation and discount validation functions
      const { calculateOrderTotal } = await import('../services/priceCalculation');
      const { processDiscountValidation } = await import('../services/discountValidation');
      
      // Prepare cart items for price calculation (need simpler structure for calculation)
      const calculationCartItems = enrichedCartItems.map(item => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        customerId: customerId, // Add customerId for discount validation
        product: item.product
      }));
      
      // Calculate total using enriched cart items with product details
      // Create validation context for discount processing
      const cartTotal = calculationCartItems.reduce((sum, item) => 
        sum + (item.product?.price || 0) * item.quantity, 0
      );
      
      // Get customer email for validation context
      const customer = await customersStorage.getCustomer(customerId);
      
      const validationContext = {
        cartItems: calculationCartItems,
        cartTotal: cartTotal,
        customerEmail: customer?.email || '',
        shippingCountry: country,
        shippingCost: 0 // Will be updated during calculation
      };
      
      const calculation = await calculateOrderTotal(
        calculationCartItems,
        promoCodes,
        shippingMethodId,
        marketId,
        validationContext
      );
      
      // Format currency based on country
      const currencySymbol = country === 'HK' ? 'HK$' : 
                           country === 'MO' ? 'HK$' : 
                           country === 'US' ? '$' : 
                           country === 'GB' ? '£' : 
                           country === 'AU' ? 'A$' : '$';
      
      // Calculate item count
      const totalItems = enrichedCartItems.reduce((sum, item) => sum + item.quantity, 0);
      
      // Build comprehensive response matching guest API format
      const response = {
        isEmpty: false,
        currency: currencySymbol,
        itemCount: totalItems,
        
        // Individual cart items with calculations (including cartId for frontend)
        items: enrichedCartItems,
        
        // Price breakdown for order summary display
        breakdown: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        
        // Formatted display values
        display: {
          totalItemsValue: `${currencySymbol}${calculation.totalItemsValue.toFixed(2)}`,
          productDiscount: calculation.productDiscount > 0 ? `-${currencySymbol}${calculation.productDiscount.toFixed(2)}` : null,
          promoDiscount: calculation.promoDiscount > 0 ? `-${currencySymbol}${calculation.promoDiscount.toFixed(2)}` : null,
          totalDiscount: calculation.totalDiscount > 0 ? `-${currencySymbol}${calculation.totalDiscount.toFixed(2)}` : null,
          subtotal: `${currencySymbol}${calculation.subtotal.toFixed(2)}`,
          shippingCost: calculation.shippingCost === 0 ? 'Free' : `${currencySymbol}${calculation.shippingCost.toFixed(2)}`,
          taxAmount: calculation.taxAmount > 0 ? `${currencySymbol}${calculation.taxAmount.toFixed(2)}` : null,
          finalTotal: `${currencySymbol}${calculation.finalTotal.toFixed(2)}`
        },
        
        // All discount information now in validatedDiscounts
        validatedDiscounts: calculation.validatedDiscounts,
        
        // Shipping information (enhanced with market-based data)
        shipping: calculation.shipping || {
          selectedMethod: null,
          availableMethods: [],
          freeShippingThreshold: 0,
          freeShippingProgress: 0,
          amountForFreeShipping: null,
          qualifiesForFreeShipping: false,
          freeShippingSupported: false
        },
        
        // Summary for checkout
        checkout: {
          canProceed: totalItems > 0,
          requiresShipping: true,
          requiresPayment: true,
          orderTotal: calculation.finalTotal,
          itemCount: totalItems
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
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const membership = await shopStorage.getCustomerMembershipWithLevel(customerId);
      
      if (!membership) {
        return res.status(404).json({ message: "Customer membership not found" });
      }
      
      res.json(membership);
    } catch (error) {
      console.error("Error fetching customer membership:", error);
      res.status(500).json({ message: "Failed to fetch customer membership" });
    }
  });

  app.get("/api/shop/membership/summary", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Get customer data with total spent
      const customer = await shopStorage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Get current membership
      const membership = await shopStorage.getCustomerMembershipWithLevel(customerId);
      
      // Get all membership levels
      const membershipLevels = await shopStorage.getMembershipLevels();
      
      const currentSpent = customer.totalSpent || 0;
      
      // If no membership exists, return error - all customers should have membership records
      if (!membership) {
        return res.status(404).json({ 
          error: "Customer membership not found",
          message: "Customer does not have a membership record. Please contact support." 
        });
      }
      
      // Calculate next tier information
      let nextTierTarget = 0;
      let remainingToSpend = 0;
      let nextTierName = "";
      let currentTierName = membership?.membershipLevel?.name || "Silver"; // Default to Silver
      let currentTierDiscount = membership?.membershipLevel?.discountPercentage || 0;
      
      if (membershipLevels && membershipLevels.length > 0) {
        // Sort membership levels by minimum spend amount
        const sortedLevels = membershipLevels.sort((a, b) => a.minSpendAmount - b.minSpendAmount);
        
        // If no membership exists, determine tier from spending
        if (!membership) {
          for (const level of sortedLevels) {
            if (currentSpent >= level.minSpendAmount && (!level.maxSpendAmount || currentSpent <= level.maxSpendAmount)) {
              currentTierName = level.name;
              currentTierDiscount = level.discountPercentage;
              break;
            }
          }
        }
        
        // Find next tier based on current spending
        for (let i = 0; i < sortedLevels.length; i++) {
          const level = sortedLevels[i];
          
          if (currentSpent < level.minSpendAmount) {
            nextTierTarget = level.minSpendAmount;
            remainingToSpend = level.minSpendAmount - currentSpent;
            nextTierName = level.name;
            break;
          } else if (level.maxSpendAmount && currentSpent <= level.maxSpendAmount) {
            // Customer is in current tier, show next tier
            if (i + 1 < sortedLevels.length) {
              const nextLevel = sortedLevels[i + 1];
              nextTierTarget = nextLevel.minSpendAmount;
              remainingToSpend = nextLevel.minSpendAmount - currentSpent;
              nextTierName = nextLevel.name;
            }
            break;
          }
        }
      }
      
      // Return complete membership summary with tier calculations
      res.json({
        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          totalSpent: currentSpent
        },
        currentMembership: membership,
        currentTier: {
          name: currentTierName,
          discountPercentage: currentTierDiscount
        },
        nextTier: {
          name: nextTierName,
          target: nextTierTarget,
          remainingToSpend: remainingToSpend
        },
        membershipLevels: membershipLevels,
        calculations: {
          currentSpent,
          nextTierTarget,
          remainingToSpend,
          hasNextTier: remainingToSpend > 0
        }
      });
    } catch (error) {
      console.error("Error fetching membership summary:", error);
      res.status(500).json({ message: "Failed to fetch membership summary" });
    }
  });

  app.get('/api/shop/referral-code', customerAuth, async (req, res) => {
    try {
      const customerId = req.user.id;
      console.log('Getting referral code for customer:', customerId);
      
      let referralCode = await shopStorage.getCustomerReferralCode(customerId);
      console.log('Initial referral code lookup result:', referralCode ? referralCode.code : 'null');
      
      // If no referral code exists, generate one automatically
      if (!referralCode) {
        console.log('No referral code found, generating new one...');
        try {
          const generatedCode = await referralsStorage.generateReferralCode(customerId);
          console.log('Generated code:', generatedCode);
          referralCode = await shopStorage.getCustomerReferralCode(customerId);
          console.log('Retrieved generated code:', referralCode ? referralCode.code : 'still null');
        } catch (genError) {
          console.error('Error generating referral code:', genError);
          return res.status(500).json({ error: 'Failed to generate referral code' });
        }
      }
      
      if (!referralCode) {
        console.error('Still no referral code after generation attempt');
        return res.status(500).json({ error: 'Unable to get or generate referral code' });
      }
      
      console.log('Returning referral code:', referralCode.code);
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

  // Authenticated Order Creation
  app.post("/api/shop/orders", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user.id;
      const { 
        shippingAddress, 
        billingAddress, 
        paymentMethod, 
        promoCodes = [], 
        shippingMethod,
        marketId,
        paymentMethodId
      } = req.body;
      
      // Fetch cart items from database using user's cart
      const userCartItems = await shopStorage.getCartItems(customerId);
      
      // Validation
      if (!Array.isArray(userCartItems) || userCartItems.length === 0) {
        return res.status(400).json({ 
          message: "Your cart is empty. Please add items to your cart before placing an order." 
        });
      }

      // Transform cart items to the format expected by price calculation with full product enrichment
      const cartItems = await Promise.all(
        userCartItems.map(async (item) => {
          // Get complete product data if not already available
          const product = item.product || await productsStorage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            id: item.id,
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
            product
          };
        })
      );

      if (!shippingAddress || !shippingMethod) {
        return res.status(400).json({ 
          message: "Shipping address and shipping method are required" 
        });
      }

      // Get or create customer
      let customer = await customersStorage.getCustomer(customerId);
      
      if (!customer) {
        // Create customer from auth user data
        const { email, user_metadata } = req.user;
        customer = await customersStorage.createCustomer({
          id: customerId,
          email: email || '',
          firstName: shippingAddress.firstName || user_metadata?.first_name || '',
          lastName: shippingAddress.lastName || user_metadata?.last_name || '',
          phone: shippingAddress.phone || '',
          isGuest: false
        });
      }

      // Calculate order totals with discount validation
      const { calculateOrderTotal } = await import('../services/priceCalculation');
      
      // Create validation context for discount processing
      const cartTotal = cartItems.reduce((sum, item) => 
        sum + (item.product?.price || 0) * item.quantity, 0
      );
      
      // Get shipping country from marketId for discount validation
      const market = marketId ? await marketsStorage.getMarket(marketId) : null;
      const country = market?.countries?.[0] || 'HK';
      
      const validationContext = {
        cartItems: cartItems,
        cartTotal: cartTotal,
        customerEmail: customer?.email || '',
        shippingCountry: country,
        shippingCost: 0 // Will be updated during calculation
      };
      
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes,
        shippingMethod?.id || shippingMethod,
        marketId,
        validationContext
      );

      // Get payment method details to determine inventory flow
      const selectedPaymentMethod = paymentMethodId ? 
        await paymentMethodsStorage.getPaymentMethod(paymentMethodId) : null;
      
      // Create order with full discount details
      const order = await ordersStorage.createOrder({
        customerId: customer.id,
        orderNumber: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        status: 'pending',
        currency: calculation.currency.replace('$', '') || 'HK$',
        
        // Pricing from calculation
        subtotalAmount: calculation.subtotal || 0,
        shippingAmount: calculation.shippingCost || 0,
        taxAmount: calculation.taxAmount || 0,
        finalTotal: calculation.finalTotal || 0,
        
        // Enhanced discount tracking with complete details
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || [],
        
        // Contact information
        email: customer.email,
        phone: shippingAddress.phone || customer.phone,
        
        // Addresses
        shippingAddress: typeof shippingAddress === 'string' ? shippingAddress : JSON.stringify(shippingAddress),
        billingAddress: typeof billingAddress === 'string' ? billingAddress : JSON.stringify(billingAddress || shippingAddress),
        
        // Methods - use actual payment method details
        paymentMethod: selectedPaymentMethod?.name || paymentMethod || "STRIPE",
        paymentMethodId: paymentMethodId,
        shippingMethod: typeof shippingMethod === 'object' ? shippingMethod.name || shippingMethod.id : shippingMethod,
        shippingMethodId: typeof shippingMethod === 'object' ? shippingMethod.id : parseInt(shippingMethod) || shippingMethod,
        
        fulfillmentStatus: 'unfulfilled',
        paymentStatus: 'pending'
      });

      // Create order items
      for (const item of cartItems) {
        const product = item.product || await productsStorage.getProduct(item.productId);
        if (product) {
          await ordersStorage.createOrderItem({
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId || null,
            quantity: item.quantity,
            unitPrice: product.price,
            totalPrice: product.price * item.quantity,
            totalComparePrice: (product.comparePrice || product.price) * item.quantity,
            productName: product.name,
            productSku: product.sku,
            productImage: product.imageUrl
          });
        }
      }

      // Handle inventory based on payment method type
      try {
        const inventoryUpdates = [];
        for (const item of cartItems) {
          if (item.productId) {
            inventoryUpdates.push({
              productId: item.productId,
              quantity: item.quantity,
              orderId: order.id,
              notes: selectedPaymentMethod?.type === 'integration' ? 
                `Initial payment processing: ${order.orderNumber}` :
                `Manual payment order: ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          if (selectedPaymentMethod?.type === 'integration') {
            // For integration payments (Stripe): decrease available, increase reserved
            await InventoryService.decreaseAvailableIncreaseReserved(inventoryUpdates);
            console.log(`Decreased available/increased reserved for ${inventoryUpdates.length} products in integration order ${order.id}`);
          } else {
            // For manual payments: use full reservation (as before)
            await InventoryService.reserveInventory(inventoryUpdates);
            console.log(`Reserved inventory for ${inventoryUpdates.length} products in manual payment order ${order.id}`);
          }
        }
      } catch (inventoryError) {
        console.warn("Could not handle inventory:", inventoryError);
        // Note: Order creation continues even if inventory handling fails
        // In production, you might want to handle this differently based on business rules
      }

      // Clear user's cart after successful order creation
      await shopStorage.clearCart(customerId);

      // Determine currency format based on shipping address country
      const currency = shippingAddress.country === 'HK' ? 'HK$' : 
                      shippingAddress.country === 'GB' ? '£' : 
                      shippingAddress.country === 'AU' ? 'A$' : 
                      shippingAddress.country === 'MO' ? 'HK$' : '$';

      // Note: Discount usage will be recorded when payment is successful
      // This ensures discounts are only counted as "used" when payment actually goes through

      // Return comprehensive order response matching guest format
      const response = {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          finalTotal: order.finalTotal,
          customerId: customer.id,
          paymentMethod: order.paymentMethod,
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
        // Include validated discounts information
        validatedDiscounts: calculation.validatedDiscounts,
        items: cartItems.map(item => ({
          productId: item.productId,
          productName: item.product?.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          totalPrice: item.product.price * item.quantity,
          totalComparePrice: (item.product.comparePrice || item.product.price) * item.quantity,
          imageUrl: item.product?.imageUrl
        })),
        currency,
        shippingAddress,
        billingAddress: billingAddress || shippingAddress
      };
      
      res.status(201).json(response);

    } catch (error) {
      console.error("Order creation error:", error);
      res.status(500).json({ 
        message: "Failed to create order",
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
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
        marketId,
        paymentMethodId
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
      
      // Generate unique guest customer ID
      const guestCustomerId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Enrich cart items with full product data for calculation
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item: any) => {
          const product = await productsStorage.getProduct(item.productId);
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
      
      // Calculate comprehensive pricing with discount validation
      const { calculateOrderTotal } = await import('../services/priceCalculation');
      
      // Create validation context for discount processing
      const cartTotal = enrichedCartItems.reduce((sum, item) => 
        sum + (item.product?.price || 0) * item.quantity, 0
      );
      
      // Get customer email for discount validation
      const customerEmail = customerInfo.email || shippingAddress.email || '';
      
      // Get shipping country from marketId for discount validation
      const market = marketId ? await marketsStorage.getMarket(marketId) : null;
      const country = market?.countries?.[0] || 'HK';
      
      // Get shipping method details for validation context
      let shippingCost = 0;
      try {
        if (shippingMethod) {
          const marketMethods = await marketsStorage.getMarketShippingMethods();
          const foundMethod = marketMethods.find((m: any) => {
            if (typeof shippingMethod === 'number' || !isNaN(Number(shippingMethod))) {
              return m.id === parseInt(shippingMethod.toString());
            }
            if (typeof shippingMethod === 'string') {
              return m.name.toLowerCase() === shippingMethod.toLowerCase();
            }
            return false;
          });
          if (foundMethod) {
            shippingCost = foundMethod.price || 0;
          }
        }
      } catch (error) {
        console.error("Error getting shipping cost for validation:", error);
      }
      
      const validationContext = {
        cartItems: enrichedCartItems,
        cartTotal: cartTotal,
        customerEmail: customerEmail,
        shippingCountry: country,
        shippingCost: shippingCost
      };
      
      // Calculate comprehensive pricing using modern signature with validation context
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes,
        shippingMethod, // shippingMethodId
        marketId,
        validationContext
      );
      
      // Generate unique order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      // Check if customer with this email already exists
      let existingCustomer = null;
      const userEmail = customerInfo.email || shippingAddress.email;
      
      if (userEmail) {
        try {
          existingCustomer = await customersStorage.getCustomerByEmail(userEmail);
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

      // Use STRIPE as hardcoded payment method since we only support one payment method
      const finalPaymentMethod = "STRIPE";

      // Resolve shipping method ID
      let shippingMethodId;
      try {
        if (shippingMethod) {
          const marketMethods = await marketsStorage.getMarketShippingMethods();
          const foundMethod = marketMethods.find((m: any) => {
            // Handle numeric shipping method IDs (most common case)
            if (typeof shippingMethod === 'number' || !isNaN(Number(shippingMethod))) {
              return m.id === parseInt(shippingMethod.toString());
            }
            // Handle string shipping method names
            if (typeof shippingMethod === 'string') {
              return m.name.toLowerCase() === shippingMethod.toLowerCase();
            }
            return false;
          });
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

      // Get payment method details to determine inventory flow
      const selectedPaymentMethod = paymentMethodId ? 
        await paymentMethodsStorage.getPaymentMethod(paymentMethodId) : null;

      // Prepare order data with full discount details
      const orderData = {
        orderNumber,
        customerId: finalCustomerId,
        status: "pending",
        finalTotal: calculation.finalTotal, // Add finalTotal field for payment processing
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        taxAmount: calculation.taxAmount,
        shippingMethodId,
        paymentMethod: selectedPaymentMethod?.name || finalPaymentMethod,
        paymentMethodId: paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD", // Set currency based on market/region
        // Enhanced discount tracking with complete details
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || [],
        email: customerInfo.email || shippingAddress.email
      };
      
      console.log("Creating guest order with data:", orderData);
      
      // Create the order
      const order = await ordersStorage.createOrder(orderData);
      console.log("Guest order created successfully:", order.id);

      
      // Create order items from enriched cart items
      for (const cartItem of enrichedCartItems) {
        await ordersStorage.createOrderItem({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          totalPrice: cartItem.product.price * cartItem.quantity,
          totalComparePrice: (cartItem.product.comparePrice || cartItem.product.price) * cartItem.quantity
        });
      }

      // Handle inventory based on payment method type for guest orders
      try {
        const inventoryUpdates = [];
        for (const cartItem of enrichedCartItems) {
          if (cartItem.productId) {
            inventoryUpdates.push({
              productId: cartItem.productId,
              quantity: cartItem.quantity,
              orderId: order.id,
              notes: selectedPaymentMethod?.type === 'integration' ? 
                `Guest order initial payment processing: ${order.orderNumber}` :
                `Guest order manual payment: ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          if (selectedPaymentMethod?.type === 'integration') {
            // For integration payments (Stripe): decrease available, increase reserved
            await InventoryService.decreaseAvailableIncreaseReserved(inventoryUpdates);
            console.log(`Decreased available/increased reserved for ${inventoryUpdates.length} products in guest integration order ${order.id}`);
          } else {
            // For manual payments: use full reservation (as before)
            await InventoryService.reserveInventory(inventoryUpdates);
            console.log(`Reserved inventory for ${inventoryUpdates.length} products in guest manual payment order ${order.id}`);
          }
        }
      } catch (inventoryError) {
        console.warn("Could not handle inventory for guest order:", inventoryError);
        // Note: Order creation continues even if inventory handling fails
        // In production, you might want to handle this differently based on business rules
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "order_created",
        description: `Guest order ${order.orderNumber} created with ${enrichedCartItems.length} items`,
        entityId: order.id,
        entityType: "order",
        metadata: {
          orderNumber: order.orderNumber,
          finalTotal: order.finalTotal,
          customerId: guestCustomerId,
          itemCount: enrichedCartItems.length,
          isGuestOrder: true
        }
      });
      
      // Format currency based on shipping address country
      const currency = shippingAddress.country === 'HK' ? 'HK$' : 
                      shippingAddress.country === 'US' ? '$' : 
                      shippingAddress.country === 'GB' ? '£' : 
                      shippingAddress.country === 'AU' ? 'A$' : 
                      shippingAddress.country === 'MO' ? 'HK$' : '$';

      // Return comprehensive order response matching backup format
      const response = {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          finalTotal: order.finalTotal,
          customerId: guestCustomerId,
          paymentMethod: order.paymentMethod,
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
        // Include validated discounts information
        validatedDiscounts: calculation.validatedDiscounts,
        items: enrichedCartItems.map(item => ({
          productId: item.productId,
          productName: item.product?.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          totalPrice: item.product.price * item.quantity,
          totalComparePrice: (item.product.comparePrice || item.product.price) * item.quantity,
          imageUrl: item.product?.imageUrl
        })),
        currency,
        shippingAddress,
        billingAddress: billingAddress || shippingAddress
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

  // Get all orders for authenticated user with comprehensive details
  app.get("/api/shop/orders", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      console.log("Getting orders for customer:", customerId);
      
      // Get all orders for the customer
      const orders = await shopStorage.getOrdersByCustomerId(customerId);
      console.log("Found orders:", orders?.length || 0);
      
      if (!orders || orders.length === 0) {
        console.log("No orders found, returning empty array");
        return res.json([]);
      }
      
      // Transform each order to match guest API format
      const transformedOrders = [];
      
      for (const order of orders) {
        // Get order items with product details
        const orderItems = await shopStorage.getOrderItems(order.id);
        const enrichedItems = [];
        
        for (const item of orderItems) {
          const product = await shopStorage.getProduct(item.productId);
          
          // Use stored prices if available, otherwise calculate from current product price
          const unitPrice = item.unitPrice > 0 ? item.unitPrice : (product?.price || 0);
          const storedTotalPrice = item.totalPrice > 0 ? item.totalPrice : 0;
          const calculatedTotalPrice = unitPrice * item.quantity;
          const totalPrice = storedTotalPrice > 0 ? storedTotalPrice : calculatedTotalPrice;
          
          // Calculate compare at price totals if available
          const compareAtPrice = product?.comparePrice || 0;
          const totalComparePrice = compareAtPrice * item.quantity;
          
          enrichedItems.push({
            productId: item.productId,
            productName: product?.name || '',
            quantity: item.quantity,
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            totalComparePrice: totalComparePrice,
            imageUrl: product?.imageUrl || ''
          });
        }
        
        // Parse addresses from JSON strings
        const shippingAddress = typeof order.shippingAddress === 'string' 
          ? JSON.parse(order.shippingAddress) 
          : order.shippingAddress;
        const billingAddress = typeof order.billingAddress === 'string' 
          ? JSON.parse(order.billingAddress) 
          : order.billingAddress;
        
        // Determine currency based on shipping country
        const currency = shippingAddress?.country === 'HK' ? 'HK$' : 
                        shippingAddress?.country === 'US' ? '$' : 
                        shippingAddress?.country === 'GB' ? '£' : 
                        shippingAddress?.country === 'AU' ? 'A$' : 
                        shippingAddress?.country === 'MO' ? 'HK$' : '$';
        
        // Build comprehensive order response
        const transformedOrder = {
          success: true,
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            status: order.status,
            finalTotal: order.finalTotal,
            customerId: order.customerId,
            createdAt: order.createdAt
          },
          calculation: {
            totalItemsValue: order.subtotalAmount + (order.discountAmount || 0),
            productDiscount: 0, // Would need to calculate from item details
            salesDiscount: order.discountAmount || 0,
            promoDiscount: 0, // Would need discount code details
            totalDiscount: order.discountAmount || 0,
            subtotal: order.subtotalAmount,
            shippingCost: order.shippingAmount || 0,
            taxAmount: order.taxAmount || 0,
            finalTotal: order.finalTotal
          },
          items: enrichedItems,
          currency,
          shippingAddress,
          billingAddress
        };
        
        transformedOrders.push(transformedOrder);
      }
      
      // Sort by creation date, newest first
      transformedOrders.sort((a, b) => 
        new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime()
      );
      
      res.json(transformedOrders);
      
    } catch (error) {
      console.error("Failed to get user orders:", error);
      res.status(500).json({ 
        message: "Failed to get orders",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Get registration form options (for mobile app dropdowns)
  app.get("/api/shop/registration-options", async (req: Request, res: Response) => {
    try {
      res.json({
        ageGroups: [
          { value: "under-18", label: "Under 18" },
          { value: "18-24", label: "18-24" },
          { value: "25-34", label: "25-34" },
          { value: "35-44", label: "35-44" },
          { value: "45-54", label: "45-54" },
          { value: "55-64", label: "55-64" },
          { value: "65-plus", label: "65+" }
        ],
        languages: [
          { value: "en", label: "English" },
          { value: "es", label: "Spanish" },
          { value: "fr", label: "French" },
          { value: "de", label: "German" },
          { value: "it", label: "Italian" },
          { value: "pt", label: "Portuguese" },
          { value: "ja", label: "Japanese" },
          { value: "ko", label: "Korean" },
          { value: "zh", label: "Chinese" }
        ],
        genders: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
          { value: "non-binary", label: "Non-binary" },
          { value: "prefer-not-to-say", label: "Prefer not to say" }
        ],
        months: [
          { value: "01", label: "January" },
          { value: "02", label: "February" },
          { value: "03", label: "March" },
          { value: "04", label: "April" },
          { value: "05", label: "May" },
          { value: "06", label: "June" },
          { value: "07", label: "July" },
          { value: "08", label: "August" },
          { value: "09", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" }
        ]
      });
    } catch (error) {
      console.error("Registration options error:", error);
      res.status(500).json({ message: "Failed to get registration options" });
    }
  });
}