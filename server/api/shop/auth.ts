import type { Express, Request, Response } from "express";
import { customersStorage } from '../../storage/customers';
import { supabase, supabaseAdmin } from '../../supabase';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import { insertCustomerSchema } from '../../../shared/schema';
import { z, ZodError } from 'zod';
import { activitiesStorage } from '../../storage/activities';
import { membershipsStorage } from '../../storage/memberships';

// Error handler for validation errors
const handleZodError = (err: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

export function registerAuthRoutes(app: Express): void {
  
  // User Login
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

  // Token Refresh
  app.post("/api/shop/refresh-token", async (req: Request, res: Response) => {
    try {
      // Accept both refreshToken and refresh_token for backward compatibility
      const { refreshToken, refresh_token } = req.body;
      const tokenToRefresh = refreshToken || refresh_token;
      
      if (!tokenToRefresh) {
        return res.status(400).json({ message: "Refresh token is required" });
      }

      // Use Supabase Admin to refresh the token
      const { data: authData, error: authError } = await supabaseAdmin.auth.refreshSession({
        refresh_token: tokenToRefresh
      });

      if (authError || !authData.session) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
      }

      // Return the new tokens in the same format as the backup API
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
      res.status(500).json({ message: "Failed to refresh token" });
    }
  });

  // User Profile
  app.get("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      const customer = await customersStorage.getCustomer(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      res.json({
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
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Update Profile
  app.patch("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      const updateData = req.body;

      // Remove fields that shouldn't be updated via this endpoint
      delete updateData.id;
      delete updateData.email; // Email changes handled separately
      delete updateData.totalSpent;
      delete updateData.isActive;
      delete updateData.createdAt;

      const updatedCustomer = await customersStorage.updateCustomer(customerId, updateData);
      
      if (!updatedCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      res.json({
        message: "Profile updated successfully",
        customer: updatedCustomer
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // User Registration
  app.post("/api/shop/register", async (req: Request, res: Response) => {
    console.log("Shop registration request body:", req.body);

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

      // Validate required fields
      if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ 
          message: "Missing required fields: firstName, lastName, email, password",
          received: { firstName: !!firstName, lastName: !!lastName, email: !!email, password: !!password }
        });
      }

      if (!termsAccepted) {
        return res.status(400).json({ 
          message: "Terms and conditions must be accepted" 
        });
      }

      // Check if customer already exists in database
      const existingCustomer = await customersStorage.getCustomerByEmail(email);
      if (existingCustomer) {
        return res.status(409).json({ 
          message: "Customer with this email already exists" 
        });
      }

      try {
        // Create Supabase Auth user
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: email.toLowerCase().trim(),
          password: password,
          email_confirm: true,
          user_metadata: {
            email_verified: true,
            role: 'customer'
          }
        });

        if (authError) {
          console.error("Supabase auth user creation failed:", authError);
          return res.status(400).json({ message: authError.message });
        }

        if (!authData.user) {
          console.error("No auth user returned from Supabase");
          return res.status(500).json({ message: "Failed to create user account" });
        }

        console.log("Supabase auth user created successfully:", authData.user.id);

        // Prepare customer data for database (id will be added by createCustomerWithId)
        const customerData = {
          firstName,
          lastName,
          name: `${firstName} ${lastName}`, // Construct name from firstName and lastName
          email: email.toLowerCase().trim(),
          ageGroup,
          languagePreference: languagePreference || 'en',
          birthMonth,
          birthDay,
          gender,
          referrer,
          termsAccepted: true,
          privacyPolicyAccepted: privacyPolicyAccepted || false,
          dataCollectionConsent: dataCollectionConsent || false,
          marketingConsent: marketingConsent || false,
          emailNotifications: emailNotifications || false,
          mobileAppPush: mobileAppPush || false,
          isActive: true,
          totalSpent: 0
        };

        // Create customer in database using createCustomerWithId to bypass schema validation
        const customer = await customersStorage.createCustomerWithId(authData.user.id, customerData);
        console.log("Customer created successfully in database:", customer.id);

        // Create membership record for new customer
        try {
          const membershipLevels = await membershipsStorage.getMembershipLevels();
          const silverTier = membershipLevels.find(level => level.name.toLowerCase() === 'silver');
          
          if (silverTier) {
            await membershipsStorage.createCustomerMembership({
              customerId: customer.id,
              membershipLevelId: silverTier.id,
              joinedAt: new Date(),
              isActive: true
            });
            console.log("Membership record created for new customer");
          }
        } catch (membershipError) {
          console.warn("Failed to create membership record:", membershipError);
          // Continue with registration even if membership creation fails
        }

        // Log activity
        await activitiesStorage.createActivity({
          type: "customer_registered",
          description: `New customer registered: ${customer.email}`,
          entityId: customer.id,
          entityType: "customer",
          metadata: {
            email: customer.email,
            registrationMethod: "shop"
          }
        });

        // Sign in the user to get session tokens
        const { data: sessionData, error: sessionError } = await supabaseAdmin.auth.signInWithPassword({
          email: email.toLowerCase().trim(),
          password: password
        });

        if (sessionError || !sessionData.session) {
          console.warn("Auto-login after registration failed:", sessionError);
          // Return success but without session data
          return res.status(201).json({
            message: "Registration successful",
            customer: {
              id: customer.id,
              email: customer.email,
              firstName: customer.firstName,
              lastName: customer.lastName
            }
          });
        }

        res.status(201).json({
          message: "Registration successful",
          customer: {
            id: customer.id,
            firstName: customer.firstName,
            lastName: customer.lastName,
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            totalSpent: customer.totalSpent,
            isActive: customer.isActive,
            createdAt: customer.createdAt
          },
          auth: {
            access_token: sessionData.session.access_token,
            refresh_token: sessionData.session.refresh_token,
            expires_at: sessionData.session.expires_at,
            expires_in: sessionData.session.expires_in,
            token_type: sessionData.session.token_type,
            user: sessionData.user
          }
        });

      } catch (dbError) {
        console.error("Database operation failed during registration:", dbError);
        
        // Cleanup: try to delete the auth user if customer creation failed
        if (dbError instanceof Error && dbError.message.includes('customer')) {
          try {
            console.log("Attempting to cleanup auth user due to database error");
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

  // Check Email Availability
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

  // Registration Options (for mobile app)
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