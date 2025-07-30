import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { customersStorage } from '../../storage/customers';
import { supabaseAdmin } from '../../supabase';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import { insertCustomerSchema, customerRewardPoints } from '../../../shared/schema';
import { ZodError } from 'zod';
import { activitiesStorage } from '../../storage/activities';
import { membershipsStorage } from '../../storage/memberships';
import { referralsStorage } from '../../storage/referrals';
import { settingsStorage } from '../../storage/settings';
import { db } from '../../db';
import {
  LoginParams,
  LoginResponse,
  LoginRequestBody,
  LoginQuery,
  RefreshTokenParams,
  RefreshTokenResponse,
  RefreshTokenRequestBody,
  RefreshTokenQuery,
  GetProfileParams,
  GetProfileResponse,
  GetProfileRequestBody,
  GetProfileQuery,
  UpdateProfileParams,
  UpdateProfileResponse,
  UpdateProfileRequestBody,
  UpdateProfileQuery,
  RegisterParams,
  RegisterResponse,
  RegisterRequestBody,
  RegisterQuery,
  CheckEmailParams,
  CheckEmailResponse,
  CheckEmailRequestBody,
  CheckEmailQuery,
  RegistrationOptionsParams,
  RegistrationOptionsResponse,
  RegistrationOptionsRequestBody,
  RegistrationOptionsQuery
} from '../../../types/shopAuth';

// Error handler for validation errors
const handleZodError = (err: ZodError, res: Response<any>) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

export function registerAuthRoutes(app: Express): void {
  
  // User Login (Public endpoint)
  app.post<LoginParams, LoginResponse, LoginRequestBody, LoginQuery>("/api/shop/login", async (req: Request<LoginParams, LoginResponse, LoginRequestBody, LoginQuery>, res: Response<LoginResponse>) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
      }

      // Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabaseAdmin!.auth.signInWithPassword({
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

  // Token Refresh (Public endpoint)
  app.post<RefreshTokenParams, RefreshTokenResponse, RefreshTokenRequestBody, RefreshTokenQuery>("/api/shop/refresh-token", async (req: Request<RefreshTokenParams, RefreshTokenResponse, RefreshTokenRequestBody, RefreshTokenQuery>, res: Response<RefreshTokenResponse>) => {
    try {
      // Accept both refreshToken and refresh_token for backward compatibility
      const { refreshToken, refresh_token } = req.body;
      const tokenToRefresh = refreshToken || refresh_token;
      
      if (!tokenToRefresh) {
        return res.status(400).json({ message: "Refresh token is required" });
      }

      // Use Supabase Admin to refresh the token
      const { data: authData, error: authError } = await supabaseAdmin!.auth.refreshSession({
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

  app.get<GetProfileParams, GetProfileResponse, GetProfileRequestBody, GetProfileQuery>("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest<GetProfileParams, GetProfileResponse, GetProfileRequestBody, GetProfileQuery>, res: Response<GetProfileResponse>) => {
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

  // Update Profile
  app.patch<UpdateProfileParams, UpdateProfileResponse, UpdateProfileRequestBody, UpdateProfileQuery>("/api/shop/profile", customerAuth, async (req: AuthenticatedRequest<UpdateProfileParams, UpdateProfileResponse, UpdateProfileRequestBody, UpdateProfileQuery>, res: Response<UpdateProfileResponse>) => {
    try {
      const customerId = req.user!.id;
      const updateData = req.body as any; // Type assertion to handle ageGroup compatibility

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

  // Customer registration endpoint (Public endpoint for mobile app)
  app.post<RegisterParams, RegisterResponse, RegisterRequestBody, RegisterQuery>("/api/shop/register", async (req: Request<RegisterParams, RegisterResponse, RegisterRequestBody, RegisterQuery>, res: Response<RegisterResponse>) => {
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

      const { supabaseAdmin } = await import('../../supabase');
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
        const existingUser = existingUsers.users.find((user: any) => user.email === email.toLowerCase().trim());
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
          // Return success but indicate manual login needed - matching RegisterResponse format
          res.status(201).json({ 
            message: "Registration successful",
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
              createdAt: customer.createdAt?.toISOString() || new Date().toISOString()
            },
            auth: {
              userId: authData.user.id,
              email: authData.user.email || customer.email,
              emailVerified: authData.user.email_confirmed_at ? true : false,
              role: authData.user.user_metadata?.role || "customer",
              createdAt: authData.user.created_at
            },
            session: null
          } as RegisterResponse);
        } else {
          // Return session tokens for immediate authentication - matching RegisterResponse format
          res.status(201).json({ 
            message: "Registration successful",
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
              createdAt: customer.createdAt?.toISOString() || new Date().toISOString()
            },
            auth: {
              userId: authData.user.id,
              email: authData.user.email || customer.email,
              emailVerified: authData.user.email_confirmed_at ? true : false,
              role: authData.user.user_metadata?.role || "customer",
              createdAt: authData.user.created_at
            },
            session: {
              access_token: signInData.session.access_token,
              refresh_token: signInData.session.refresh_token,
              expires_at: signInData.session.expires_at,
              expires_in: signInData.session.expires_in,
              token_type: signInData.session.token_type,
              user: {
                id: signInData.user.id,
                email: signInData.user.email || customer.email,
                role: signInData.user.user_metadata?.role || "customer"
              }
            }
          } as RegisterResponse);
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

  // Check Email Availability (Public endpoint)
  app.post<CheckEmailParams, CheckEmailResponse, CheckEmailRequestBody, CheckEmailQuery>("/api/shop/check-email", async (req: Request<CheckEmailParams, CheckEmailResponse, CheckEmailRequestBody, CheckEmailQuery>, res: Response<CheckEmailResponse>) => {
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

  // Registration Options (Public endpoint for mobile app)
  app.get<RegistrationOptionsParams, RegistrationOptionsResponse, RegistrationOptionsRequestBody, RegistrationOptionsQuery>("/api/shop/registration-options", async (req: Request<RegistrationOptionsParams, RegistrationOptionsResponse, RegistrationOptionsRequestBody, RegistrationOptionsQuery>, res: Response<RegistrationOptionsResponse>) => {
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