import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from './supabaseAuth';
import { db } from './db';
import { profiles } from '@shared/schema';
import { eq } from 'drizzle-orm';

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    profile?: any;
  };
}

export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    // Get user profile with role
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id));

    req.user = { 
      id: user.id, 
      email: user.email || '', 
      profile 
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Authentication failed' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    await requireAuth(req, res, () => {
      if (!req.user.profile || !allowedRoles.includes(req.user.profile.role)) {
        return res.status(403).json({ message: 'Insufficient permissions' });
      }
      next();
    });
  };
};

export const adminAuth = requireRole(['admin', 'system_admin']);
export const staffAuth = requireRole(['staff', 'admin', 'system_admin']);