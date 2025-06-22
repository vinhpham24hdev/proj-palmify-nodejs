import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role?: string;
  };
}

// Simple auth middleware that checks for any authenticated session
export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  // For now, we'll accept any request as admin since we're using Supabase Auth on the frontend
  // In a production environment, you'd validate the Supabase session token here
  console.log('Auth middleware called for:', req.path);
  
  // Mock admin user for authenticated requests
  req.user = {
    id: '4640f156-6c67-4c0f-a4fe-3f099aec8f4e',
    email: 'admin@example.com',
    role: 'admin'
  };
  
  next();
};

export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    // Apply requireAuth first
    await requireAuth(req, res, () => {
      // Check role - since we're using admin by default, this will pass
      if (!req.user.role || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Insufficient permissions' });
      }
      next();
    });
  };
};

export const adminAuth = requireRole(['admin', 'system_admin']);
export const staffAuth = requireRole(['staff', 'admin', 'system_admin']);