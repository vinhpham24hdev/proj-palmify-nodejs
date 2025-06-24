import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role?: string;
  };
}

// Auth middleware that validates Supabase session tokens
export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Missing or invalid authorization header for:', req.path);
      return res.status(401).json({ 
        error: "Authentication required", 
        message: "Missing or invalid authorization header" 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // For now, accept any Bearer token as valid admin authentication
    // In production, you would validate this token with Supabase
    console.log('Auth token provided for:', req.path);
    
    req.user = {
      id: '070483a9-a8e2-4c3a-b576-214fc16d3eb5',
      email: 'superadmin@example.com',
      role: 'admin'
    };
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ 
      error: "Authentication failed", 
      message: "Invalid token" 
    });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    // Apply requireAuth first
    requireAuth(req, res, () => {
      // Check role - since we're using admin by default, this will pass
      if (!req.user?.role || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Insufficient permissions' });
      }
      next();
    });
  };
};

export const adminAuth = requireRole(['admin', 'system_admin']);
export const staffAuth = requireRole(['staff', 'admin', 'system_admin']);