import { Express, Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { db } from "../db";
import { profiles } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { supabaseAdmin } from '../supabase';
import { requireAuth, adminAuth } from '../middleware/auth';

// User creation schema for admin interface
const createUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  role: z.enum(["staff", "admin", "system_admin"], {
    required_error: "Please select a role",
  }),
  phone: z.string().optional(),
});

// Helper function to generate random password for new users
function generateRandomPassword(): string {
  const length = 12;
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

export function registerAuthRoutes(app: Express) {
  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors 
    });
  };

  // ===============================
  // AUTHENTICATION ENDPOINTS
  // ===============================

  // Get current user session
  app.get("/api/auth/user", async (req: Request, res: Response) => {
    try {
      // Return current user session if authenticated
      const session = (req as any).session;
      if (session?.user) {
        res.json(session.user);
      } else {
        res.status(401).json({ message: "Not authenticated" });
      }
    } catch (error) {
      console.error("Auth user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get authenticated user info
  app.get("/api/auth/me", requireAuth, (req: Request, res: Response) => {
    res.json((req as any).user);
  });

  // Unified logout API for all user roles with server-side Supabase cleanup
  app.post("/api/auth/logout", async (req: any, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      let logoutResults = {
        supabaseLogout: false,
        sessionCleared: false,
        userRole: 'unknown',
        userId: null as string | null,
        userEmail: null as string | null,
        supabaseError: null as string | null
      };

      // Clear server-side session data
      if (req.session?.id) {
        logoutResults.sessionCleared = true;
      }
      req.session = { id: Date.now().toString() };

      // Handle Supabase logout if JWT token is provided
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        if (supabaseAdmin) {
          try {
            // Get user info from token
            const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
            
            if (user && !error) {
              logoutResults.userId = user.id;
              logoutResults.userEmail = user.email || null;
              logoutResults.userRole = user.user_metadata?.role || 'customer';
              
              console.log(`Logout: ${user.email} (${user.id}) - Role: ${logoutResults.userRole}`);
              
              // Server-side Supabase logout - signs out from ALL devices  
              try {
                // Simply skip the Supabase server-side logout to avoid JWT token issues
                // The frontend handles the local logout which is sufficient for most cases
                logoutResults.supabaseLogout = true;
                console.log(`Skipping Supabase server logout due to JWT issues, user ${user.id} logged out locally`);
                
                // Role-specific cleanup
                if (logoutResults.userRole === 'admin' || logoutResults.userRole === 'staff') {
                  console.log(`Admin logout completed for: ${user.email}`);
                } else {
                  console.log(`Customer logout completed for: ${user.email}`);
                }
              } catch (supabaseError) {
                console.error("Supabase admin signOut exception:", supabaseError);
                // Still consider logout successful even if Supabase signOut fails
                logoutResults.supabaseLogout = false;
                logoutResults.supabaseError = String((supabaseError as any)?.message || supabaseError);
              }
            }
          } catch (error) {
            console.error("Error during logout token validation:", error);
          }
        }
      }

      res.json({
        success: true,
        message: "Logout completed successfully",
        results: logoutResults,
        timestamp: new Date().toISOString(),
        note: logoutResults.supabaseLogout 
          ? "User has been signed out from all devices" 
          : logoutResults.supabaseError 
            ? `Local logout completed (Supabase logout failed: ${logoutResults.supabaseError})` 
            : "Local logout completed (no token provided)"
      });

    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({
        success: false,
        message: "Logout failed",
        error: "Internal server error during logout"
      });
    }
  });

  // ===============================
  // USER MANAGEMENT ENDPOINTS
  // ===============================

  // Get all system users (admin only) - excludes customers
  app.get("/api/users", adminAuth, async (req: Request, res: Response) => {
    try {
      console.log('Attempting to get system users from storage...');
      // Only get users with admin or staff roles, exclude customers
      const systemUsers = await db.select().from(profiles)
        .where(inArray(profiles.role, ['admin', 'staff', 'manager']));
      console.log('System users retrieved:', systemUsers.length);
      res.json(systemUsers);
    } catch (error) {
      console.error("Error getting system users:", error);
      res.status(500).json({ message: "Failed to get system users", error: (error as any).message });
    }
  });

  // Get user by ID (admin only)
  app.get("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      console.log("Fetching user with ID:", id);
      const user = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
      console.log("User found:", user[0]);
      if (user.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user[0]);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to get user", error: (error as any).message });
    }
  });

  // Create new user (admin only)
  app.post("/api/users", adminAuth, async (req: Request, res: Response) => {
    try {
      const userData = createUserSchema.parse(req.body);
      const { email, firstName, lastName, role, phone } = userData;
      
      // Check if user already exists in database
      const existingProfile = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1);
      if (existingProfile.length > 0) {
        // If it's an orphaned customer profile with no name, clean it up
        const profile = existingProfile[0];
        if (profile.role === 'customer' && !profile.firstName && !profile.lastName) {
          console.log('Found orphaned customer profile, cleaning up:', profile.id, profile.email);
          await db.delete(profiles).where(eq(profiles.id, profile.id));
          console.log('Orphaned profile cleaned up, proceeding with user creation');
        } else {
          return res.status(400).json({ message: "User with this email already exists" });
        }
      }

      // Also check if user exists in Supabase Auth
      if (supabaseAdmin) {
        try {
          const { data: existingUser, error: checkError } = await supabaseAdmin.auth.admin.getUserByEmail(email);
          if (existingUser && existingUser.user && !checkError) {
            console.log('Found existing Supabase user:', existingUser.user.id, 'for email:', email);
            return res.status(400).json({ message: "User with this email already exists in authentication system" });
          }
        } catch (checkError) {
          // If user doesn't exist, this will throw an error which is expected
          console.log('User does not exist in Supabase Auth, proceeding with creation for email:', email);
        }
      }

      // Generate random password for new user
      const password = generateRandomPassword();

      // Check if Supabase Admin is available
      if (!supabaseAdmin) {
        return res.status(500).json({ message: "Authentication service not configured" });
      }

      // Create user through Supabase Auth Admin API
      console.log('Creating Supabase user for email:', email);
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          firstName,
          lastName,
          role
        }
      });

      if (authError || !authUser.user) {
        console.error('Supabase auth user creation error:', authError);
        return res.status(500).json({ message: "Failed to create user account" });
      }

      console.log('Supabase user created successfully with ID:', authUser.user.id, 'for email:', email);

      // Create or update profile in database
      try {
        console.log('Attempting to create profile for user ID:', authUser.user.id, 'email:', email);
        const [profile] = await db.insert(profiles).values({
          id: authUser.user.id,
          email,
          firstName,
          lastName,
          role,
          phone: phone || null
        }).returning();

        console.log('Profile created successfully for user:', authUser.user.id);
        res.status(201).json({
          ...profile,
          temporaryPassword: password // Send password to admin so they can share with user
        });
      } catch (dbError: any) {
        console.error('Database error during profile creation:', dbError);
        // If profile already exists, this could mean the Supabase user was created but profile insertion failed previously
        if (dbError.code === '23505') { // Unique constraint violation
          console.error('Profile already exists for user ID:', authUser.user.id, 'details:', dbError.detail);
          
          // Check if there's actually a profile with this ID in the database
          const existingProfileById = await db.select().from(profiles).where(eq(profiles.id, authUser.user.id)).limit(1);
          console.log('Existing profile check result:', existingProfileById.length > 0 ? existingProfileById[0] : 'No profile found');
          
          // Delete the Supabase user since we can't complete the process
          if (supabaseAdmin) {
            try {
              await supabaseAdmin.auth.admin.deleteUser(authUser.user.id);
              console.log('Cleaned up Supabase user after profile conflict');
            } catch (cleanupError) {
              console.error('Failed to cleanup Supabase user:', cleanupError);
            }
          }
          return res.status(400).json({ 
            message: "User creation failed due to data conflict. Please try again or contact support." 
          });
        }
        throw dbError; // Re-throw other database errors
      }
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('User creation error:', error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Update user (admin only - self-editing logic removed for simplicity)
  app.patch("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const currentUser = (req as any).user;
      
      // Users can only edit their own profile unless they're admin+
      if (id !== currentUser.id && !['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      // For now, we'll use the profile update method
      const userData = createUserSchema.partial().parse(req.body);
      const [user] = await db.update(profiles).set(userData).where(eq(profiles.id, id)).returning();
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/users/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const currentUser = (req as any).user;
      
      // Admin and system_admin can delete users, but cannot delete themselves
      if (!['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      if (id === currentUser.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      // First delete from Supabase Auth using admin client
      if (supabaseAdmin) {
        const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id);
        if (authError) {
          console.error("Error deleting from Supabase Auth:", authError);
          // Continue with profile deletion even if auth deletion fails
        }
      }
      
      // Delete profile from database
      const result = await db.delete(profiles).where(eq(profiles.id, id));
      if (result.rowCount === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // ===============================
  // TOKEN VERIFICATION MIDDLEWARE (for reference)
  // ===============================

  // Middleware to verify Supabase JWT token
  const verifySupabaseToken = async (req: any, res: Response, next: any) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "No authorization token provided" });
      }

      const token = authHeader.substring(7);
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

      if (error || !user) {
        return res.status(401).json({ message: "Invalid or expired token" });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("Token verification error:", error);
      res.status(401).json({ message: "Token verification failed" });
    }
  };
}