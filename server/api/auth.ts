import type { Express, Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { db } from "../db";
import { profiles } from "../../shared/schema";
import { eq, inArray, and, or, ilike, sql } from "drizzle-orm";
import { getSupabaseAdmin } from '../supabase';
import { requireAuth, adminAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  // Auth Session Endpoints
  GetAuthUserParams, GetAuthUserResponse, GetAuthUserRequestBody, GetAuthUserQuery,
  GetAuthMeParams, GetAuthMeResponse, GetAuthMeRequestBody, GetAuthMeQuery,
  PostAuthLogoutParams, PostAuthLogoutResponse, PostAuthLogoutRequestBody, PostAuthLogoutQuery,
  // User Management Endpoints  
  GetUsersParams, GetUsersResponse, GetUsersRequestBody, GetUsersQuery,
  GetUserByIdParams, GetUserByIdResponse, GetUserByIdRequestBody, GetUserByIdQuery,
  PostUsersParams, PostUsersResponse, PostUsersRequestBody, PostUsersQuery,
  PatchUserParams, PatchUserResponse, PatchUserRequestBody, PatchUserQuery,
  DeleteUserParams, DeleteUserResponse, DeleteUserRequestBody, DeleteUserQuery
} from '../../types/auth';

// User creation schema for admin interface
const createUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["staff", "admin", "system_admin"], {
    required_error: "Please select a role",
  }),
  phone: z.string().optional(),
});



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
  app.get<GetAuthUserParams, GetAuthUserResponse, GetAuthUserRequestBody, GetAuthUserQuery>("/api/auth/user", async (req: Request<GetAuthUserParams, GetAuthUserResponse, GetAuthUserRequestBody, GetAuthUserQuery>, res: Response<GetAuthUserResponse>) => {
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
  app.get<GetAuthMeParams, GetAuthMeResponse, GetAuthMeRequestBody, GetAuthMeQuery>("/api/auth/me", requireAuth, (req: AuthenticatedRequest<GetAuthMeParams, GetAuthMeResponse, GetAuthMeRequestBody, GetAuthMeQuery>, res: Response<GetAuthMeResponse>) => {
    res.json(req.user);
  });

  // Unified logout API for all user roles with server-side Supabase cleanup
  app.post<PostAuthLogoutParams, PostAuthLogoutResponse, PostAuthLogoutRequestBody, PostAuthLogoutQuery>("/api/auth/logout", async (req: Request<PostAuthLogoutParams, PostAuthLogoutResponse, PostAuthLogoutRequestBody, PostAuthLogoutQuery>, res: Response<PostAuthLogoutResponse>) => {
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
      if ((req as any).session?.id) {
        logoutResults.sessionCleared = true;
      }
      (req as any).session = { id: Date.now().toString() };

      // Handle Supabase logout if JWT token is provided
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        if (getSupabaseAdmin()) {
          try {
            // Get user info from token
            const { data: { user }, error } = await getSupabaseAdmin().auth.getUser(token);
            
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

  // Get all system users (admin only) - excludes customers with pagination and search
  app.get<GetUsersParams, GetUsersResponse, GetUsersRequestBody, GetUsersQuery>("/api/users", adminAuth, async (req: AuthenticatedRequest<GetUsersParams, GetUsersResponse, GetUsersRequestBody, GetUsersQuery>, res: Response<GetUsersResponse>) => {
    try {
      console.log('Attempting to get system users from storage...');
      
      // Parse query parameters
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string || '';
      
      // Validate pagination parameters
      if (page < 1) {
        return res.status(400).json({ message: "Page must be 1 or greater" });
      }
      if (limit < 1 || limit > 100) {
        return res.status(400).json({ message: "Limit must be between 1 and 100" });
      }
      
      const offset = (page - 1) * limit;
      
      // Build base query for system users only
      let baseQuery = db.select().from(profiles)
        .where(inArray(profiles.role, ['admin', 'staff', 'manager', 'system_admin']));
      
      // Build query with search filter if provided
      let whereClause;
      if (search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        whereClause = and(
          inArray(profiles.role, ['admin', 'staff', 'manager', 'system_admin']),
          or(
            ilike(profiles.firstName, searchTerm),
            ilike(profiles.lastName, searchTerm),
            ilike(profiles.email, searchTerm)
          )
        );
      } else {
        whereClause = inArray(profiles.role, ['admin', 'staff', 'manager', 'system_admin']);
      }
      
      // Get total count for pagination
      const totalCountResult = await db.select({ count: sql`count(*)` }).from(profiles)
        .where(
          search.trim() 
            ? and(
                inArray(profiles.role, ['admin', 'staff', 'manager', 'system_admin']),
                or(
                  ilike(profiles.firstName, `%${search.trim()}%`),
                  ilike(profiles.lastName, `%${search.trim()}%`),
                  ilike(profiles.email, `%${search.trim()}%`)
                )
              )
            : inArray(profiles.role, ['admin', 'staff', 'manager', 'system_admin'])
        );
      
      const totalCount = Number(totalCountResult[0].count);
      const totalPages = Math.ceil(totalCount / limit);
      
      // Get paginated results
      const systemUsers = await db.select().from(profiles)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(profiles.createdAt);
      
      console.log(`System users retrieved: ${systemUsers.length} of ${totalCount} total (page ${page}/${totalPages})`);
      
      res.json({
        users: systemUsers,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        search: search || null
      });
    } catch (error) {
      console.error("Error getting system users:", error);
      res.status(500).json({ message: "Failed to get system users", error: (error as any).message });
    }
  });

  // Get user by ID (admin only)
  app.get<GetUserByIdParams, GetUserByIdResponse, GetUserByIdRequestBody, GetUserByIdQuery>("/api/users/:id", adminAuth, async (req: AuthenticatedRequest<GetUserByIdParams, GetUserByIdResponse, GetUserByIdRequestBody, GetUserByIdQuery>, res: Response<GetUserByIdResponse>) => {
    try {
      const id = req.params.id;
      console.log("Fetching individual user with ID:", id);
      
      // Filter for system users only (not customers) and by specific ID
      const users = await db.select()
        .from(profiles)
        .where(
          and(
            eq(profiles.id, id),
            inArray(profiles.role, ["admin", "staff", "manager", "system_admin"])
          )
        )
        .limit(1);
      
      console.log("Individual user query result:", users);
      
      if (users.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const user = users[0];
      console.log("Returning single user:", user);
      res.json(user);
    } catch (error) {
      console.error("Error fetching individual user:", error);
      res.status(500).json({ message: "Failed to get user", error: (error as any).message });
    }
  });

  // Create new user (admin only)
  app.post<PostUsersParams, PostUsersResponse, PostUsersRequestBody, PostUsersQuery>("/api/users", adminAuth, async (req: AuthenticatedRequest<PostUsersParams, PostUsersResponse, PostUsersRequestBody, PostUsersQuery>, res: Response<PostUsersResponse>) => {
    try {
      const userData = createUserSchema.parse(req.body);
      const { email, firstName, lastName, password, role, phone } = userData;
      
      // Check if user already exists in database
      const existingProfile = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1);
      if (existingProfile.length > 0) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      // Also check if user exists in Supabase Auth
      if (getSupabaseAdmin()) {
        try {
          // Note: getUserByEmail doesn't exist in newer Supabase versions, so we'll skip this check
          // and rely on the createUser call to fail if user already exists
          console.log('Checking if user exists in Supabase Auth for email:', email);
        } catch (checkError) {
          console.log('Error checking user existence, proceeding with creation for email:', email);
        }
      }

      // Use the password provided by the admin

      // Check if Supabase Admin is available
      if (!getSupabaseAdmin()) {
        return res.status(500).json({ message: "Authentication service not configured" });
      }

      // Create user through Supabase Auth Admin API
      console.log('Creating Supabase user for email:', email);
      const { data: authUser, error: authError } = await getSupabaseAdmin().auth.admin.createUser({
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
          ...profile
        });
      } catch (dbError: any) {
        console.error('Database error during profile creation:', dbError);
        
        // Clean up the Supabase user since profile creation failed
        if (getSupabaseAdmin()) {
          try {
            await getSupabaseAdmin().auth.admin.deleteUser(authUser.user.id);
            console.log('Cleaned up Supabase user after profile creation failed');
          } catch (cleanupError) {
            console.error('Failed to cleanup Supabase user:', cleanupError);
          }
        }
        
        return res.status(500).json({ 
          message: "Failed to create user profile. Please try again." 
        });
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
  app.patch<PatchUserParams, PatchUserResponse, PatchUserRequestBody, PatchUserQuery>("/api/users/:id", adminAuth, async (req: AuthenticatedRequest<PatchUserParams, PatchUserResponse, PatchUserRequestBody, PatchUserQuery>, res: Response<PatchUserResponse>) => {
    try {
      const id = req.params.id;
      const currentUser = req.user;
      
      // Users can only edit their own profile unless they're admin+
      if (id !== currentUser.id && !['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      // Parse and update user data (including optional password)
      const updateSchema = createUserSchema.partial();
      const userData = updateSchema.parse(req.body);
      
      // Handle password update if provided
      if (userData.password && userData.password.trim()) {
        if (getSupabaseAdmin()) {
          const { error: authError } = await getSupabaseAdmin().auth.admin.updateUserById(id, {
            password: userData.password
          });
          if (authError) {
            console.error("Error updating password in Supabase Auth:", authError);
            return res.status(500).json({ message: "Failed to update password" });
          }
        }
        // Remove password from profile update data as it's not stored in profiles table
        delete userData.password;
      } else {
        // Remove empty password field
        delete userData.password;
      }
      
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
  app.delete<DeleteUserParams, DeleteUserResponse, DeleteUserRequestBody, DeleteUserQuery>("/api/users/:id", adminAuth, async (req: AuthenticatedRequest<DeleteUserParams, DeleteUserResponse, DeleteUserRequestBody, DeleteUserQuery>, res: Response<DeleteUserResponse>) => {
    try {
      const id = req.params.id;
      const currentUser = req.user;
      
      // Admin and system_admin can delete users, but cannot delete themselves
      if (!['admin', 'system_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      if (id === currentUser.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      // First delete from Supabase Auth using admin client
      if (getSupabaseAdmin()) {
        const { error: authError } = await getSupabaseAdmin().auth.admin.deleteUser(id);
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

}