import { Request, Response, NextFunction } from 'express';
import { supabase } from '../supabase';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * Enhanced authentication middleware that validates Supabase JWT tokens
 * and ensures proper role-based access control
 */
export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'Missing or invalid authorization header' 
      });
    }

    const token = authHeader.substring(7);
    
    // Verify the JWT token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'Authentication failed' 
      });
    }

    // Default to customer role for security
    let userRole = 'customer';
    
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      
      if (profileError) {
        console.log('Profile lookup error:', profileError);
      }
      
      if (profile && profile.role) {
        userRole = profile.role;
        console.log('User role from profile:', userRole, 'for user:', user.email);
      } else {
        console.log('No profile found for user, defaulting to customer role:', user.id, user.email);
        
        // Check if this is an admin email and create profile if missing
        if (user.email === 'admin@example.com') {
          console.log('Admin email detected, setting admin role');
          userRole = 'admin';
        }
      }
    } catch (error) {
      console.log('Profile lookup failed, defaulting to customer role:', error);
      
      // Fallback for admin email
      if (user.email === 'admin@example.com') {
        console.log('Admin email detected in fallback, setting admin role');
        userRole = 'admin';
      }
    }

    // Set user information in request object
    req.user = {
      id: user.id,
      email: user.email || '',
      role: userRole
    };

    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({ 
      error: 'Authentication failed',
      message: 'Internal server error during authentication' 
    });
  }
};

/**
 * Role-based authorization middleware factory
 * Creates middleware that checks if user has required role
 */
export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'User not authenticated' 
      });
    }

    const userRole = req.user.role || 'customer';
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}. Current role: ${userRole}`,
        userRole,
        requiredRoles: allowedRoles
      });
    }

    next();
  };
};

/**
 * Admin authentication middleware
 * Requires admin or system_admin role
 */
export const adminAuth = [requireAuth, requireRole(['admin', 'system_admin'])];

/**
 * Staff authentication middleware  
 * Requires staff, admin, or system_admin role
 */
export const staffAuth = [requireAuth, requireRole(['staff', 'admin', 'system_admin'])];

/**
 * Manager authentication middleware
 * Requires manager, admin, or system_admin role
 */
export const managerAuth = [requireAuth, requireRole(['manager', 'admin', 'system_admin'])];

/**
 * Customer authentication middleware
 * Requires any authenticated user
 */
export const customerAuth = [requireAuth];

/**
 * Resource-specific authorization middleware
 * Validates permissions for specific resource operations
 */
export const requireResourcePermission = (resource: string, action: 'create' | 'read' | 'update' | 'delete') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userRole = req.user?.role || 'customer';
    
    // Define resource permissions by role
    const permissions = {
      customer: {
        products: ['read'],
        categories: ['read'],
        orders: ['create', 'read'],
        cart: ['create', 'read', 'update', 'delete'],
        profile: ['read', 'update']
      },
      staff: {
        products: ['read', 'update'],
        categories: ['read'],
        orders: ['read', 'update'],
        customers: ['read'],
        inventory: ['read', 'update']
      },
      manager: {
        products: ['create', 'read', 'update'],
        categories: ['create', 'read', 'update'],
        orders: ['create', 'read', 'update'],
        customers: ['read', 'update'],
        inventory: ['create', 'read', 'update', 'delete'],
        reports: ['read']
      },
      admin: {
        products: ['create', 'read', 'update', 'delete'],
        categories: ['create', 'read', 'update', 'delete'],
        brands: ['create', 'read', 'update', 'delete'],
        collections: ['create', 'read', 'update', 'delete'],
        orders: ['create', 'read', 'update', 'delete'],
        customers: ['create', 'read', 'update', 'delete'],
        users: ['create', 'read', 'update'],
        settings: ['read', 'update'],
        shipping: ['create', 'read', 'update', 'delete'],
        payments: ['create', 'read', 'update', 'delete'],
        reports: ['read'],
        analytics: ['read']
      },
      system_admin: {
        '*': ['create', 'read', 'update', 'delete'] // Full access to all resources
      }
    };

    // Check if user has permission for this resource and action
    const userPermissions = permissions[userRole as keyof typeof permissions];
    
    if (!userPermissions) {
      return res.status(403).json({
        error: 'Invalid role',
        message: `Role '${userRole}' is not recognized`
      });
    }

    // System admin has full access
    if (userRole === 'system_admin') {
      return next();
    }

    const resourcePermissions = userPermissions[resource as keyof typeof userPermissions];
    
    if (!resourcePermissions || !resourcePermissions.includes(action)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: `Access denied. Cannot perform '${action}' on '${resource}' with role '${userRole}'`,
        resource,
        action,
        userRole,
        allowedActions: resourcePermissions || []
      });
    }

    next();
  };
};

/**
 * Audit logging middleware for admin actions
 * Logs all administrative operations for security tracking
 */
export const auditLog = (action: string, resourceType: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(body) {
      // Log the action if it was successful (2xx status codes)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logEntry = {
          timestamp: new Date().toISOString(),
          userId: req.user?.id,
          userEmail: req.user?.email,
          userRole: req.user?.role,
          action,
          resourceType,
          method: req.method,
          path: req.path,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          statusCode: res.statusCode
        };
        
        console.log('AUDIT LOG:', JSON.stringify(logEntry));
        
        // In production, you might want to store this in a database
        // await storage.createAuditLog(logEntry);
      }
      
      return originalSend.call(this, body);
    };
    
    next();
  };
};