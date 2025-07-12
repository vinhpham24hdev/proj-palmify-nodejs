import { Request, Response, Express } from 'express';
import { adminAuth, requireAuth } from '../middleware/auth';
import { storage } from '../storage';
import { ZodError } from 'zod';
import { 
  insertMembershipLevelSchema,
  insertCustomerMembershipSchema 
} from '../../shared/schema';

function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
  res.status(400).json({ 
    error: 'Validation failed', 
    details: errorMessages 
  });
}

export function registerMembershipsRoutes(app: Express): void {

  // Membership Levels Management (Admin)
  app.get("/api/membership-levels", adminAuth, async (req: Request, res: Response) => {
    try {
      const levels = await storage.getMembershipLevels();
      res.json(levels);
    } catch (error) {
      console.error('Error fetching membership levels:', error);
      res.status(500).json({ error: 'Failed to fetch membership levels' });
    }
  });

  app.get("/api/membership-levels/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const level = await storage.getMembershipLevel(id);
      
      if (!level) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      res.json(level);
    } catch (error) {
      console.error('Error fetching membership level:', error);
      res.status(500).json({ error: 'Failed to fetch membership level' });
    }
  });

  app.post("/api/membership-levels", adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertMembershipLevelSchema.parse(req.body);
      const level = await storage.createMembershipLevel(validatedData);
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_created",
        description: `Created membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.status(201).json(level);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating membership level:', error);
      res.status(500).json({ error: 'Failed to create membership level' });
    }
  });

  app.patch("/api/membership-levels/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertMembershipLevelSchema.partial().parse(req.body);
      const level = await storage.updateMembershipLevel(id, validatedData);
      
      if (!level) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_updated",
        description: `Updated membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.json(level);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating membership level:', error);
      res.status(500).json({ error: 'Failed to update membership level' });
    }
  });

  app.delete("/api/membership-levels/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteMembershipLevel(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      // Log activity
      await storage.createActivity({
        type: "membership_level_deleted",
        description: `Deleted membership level ID: ${id}`,
        entityId: id,
        entityType: "membership_level"
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting membership level:', error);
      res.status(500).json({ error: 'Failed to delete membership level' });
    }
  });

  // Customer Memberships Management
  app.get("/api/customer-memberships", adminAuth, async (req: Request, res: Response) => {
    try {
      const memberships = await storage.getCustomerMemberships();
      res.json(memberships);
    } catch (error) {
      console.error('Error fetching customer memberships:', error);
      res.status(500).json({ error: 'Failed to fetch customer memberships' });
    }
  });

  app.get("/api/customer-memberships/:customerId", requireAuth, async (req: Request, res: Response) => {
    try {
      const customerId = req.params.customerId;
      const membership = await storage.getCustomerMembershipWithLevel(customerId);
      res.json(membership);
    } catch (error) {
      console.error('Error fetching customer membership:', error);
      res.status(500).json({ error: 'Failed to fetch customer membership' });
    }
  });

  app.post("/api/customer-memberships", adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertCustomerMembershipSchema.parse(req.body);
      const membership = await storage.createCustomerMembership(validatedData);
      
      // Log activity
      await storage.createActivity({
        type: "customer_membership_created",
        description: `Created customer membership for: ${membership.customerId}`,
        entityId: membership.id,
        entityType: "customer_membership"
      });
      
      res.status(201).json(membership);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating customer membership:', error);
      res.status(500).json({ error: 'Failed to create customer membership' });
    }
  });

  app.patch("/api/customer-memberships/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertCustomerMembershipSchema.partial().parse(req.body);
      const membership = await storage.updateCustomerMembership(id, validatedData);
      
      if (!membership) {
        return res.status(404).json({ error: 'Customer membership not found' });
      }
      
      // Log activity
      await storage.createActivity({
        type: "customer_membership_updated",
        description: `Updated customer membership for: ${membership.customerId}`,
        entityId: membership.id,
        entityType: "customer_membership"
      });
      
      res.json(membership);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating customer membership:', error);
      res.status(500).json({ error: 'Failed to update customer membership' });
    }
  });

  app.delete("/api/customer-memberships/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteCustomerMembership(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Customer membership not found' });
      }
      
      // Log activity
      await storage.createActivity({
        type: "customer_membership_deleted",
        description: `Deleted customer membership ID: ${id}`,
        entityId: id,
        entityType: "customer_membership"
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting customer membership:', error);
      res.status(500).json({ error: 'Failed to delete customer membership' });
    }
  });

  // Membership Level Reset (Admin utility)
  app.post("/api/membership-levels/reset", adminAuth, async (req: Request, res: Response) => {
    try {
      const resetResult = await storage.resetMembershipLevels();
      
      // Log activity
      await storage.createActivity({
        type: "membership_levels_reset",
        description: "Reset all membership levels to default",
        entityId: null,
        entityType: "membership_level"
      });
      
      res.json({ 
        success: true, 
        message: 'Membership levels reset successfully',
        levels: resetResult 
      });
    } catch (error) {
      console.error('Error resetting membership levels:', error);
      res.status(500).json({ error: 'Failed to reset membership levels' });
    }
  });

}