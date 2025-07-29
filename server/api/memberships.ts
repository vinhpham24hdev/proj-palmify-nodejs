import { Response, Express } from 'express';
import { adminAuth, requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { ZodError } from 'zod';
import { customersStorage } from '../storage/customers';
import { activitiesStorage } from '../storage/activities';
import { membershipsStorage } from '../storage/memberships';
import { 
  insertMembershipLevelSchema,
  insertCustomerMembershipSchema 
} from '../../shared/schema';
import {
  // Membership Levels types
  GetMembershipLevelsParams,
  GetMembershipLevelsResponse,
  GetMembershipLevelsRequestBody,
  GetMembershipLevelsQuery,
  GetMembershipLevelParams,
  GetMembershipLevelResponse,
  GetMembershipLevelRequestBody,
  GetMembershipLevelQuery,
  PostMembershipLevelParams,
  PostMembershipLevelResponse,
  PostMembershipLevelRequestBody,
  PostMembershipLevelQuery,
  PatchMembershipLevelParams,
  PatchMembershipLevelResponse,
  PatchMembershipLevelRequestBody,
  PatchMembershipLevelQuery,
  DeleteMembershipLevelParams,
  DeleteMembershipLevelResponse,
  DeleteMembershipLevelRequestBody,
  DeleteMembershipLevelQuery,
  PostMembershipLevelResetParams,
  PostMembershipLevelResetResponse,
  PostMembershipLevelResetRequestBody,
  PostMembershipLevelResetQuery,
  // Customer Memberships types
  GetCustomerMembershipsParams,
  GetCustomerMembershipsResponse,
  GetCustomerMembershipsRequestBody,
  GetCustomerMembershipsQuery,
  GetCustomerMembershipParams,
  GetCustomerMembershipResponse,
  GetCustomerMembershipRequestBody,
  GetCustomerMembershipQuery,
  PostCustomerMembershipParams,
  PostCustomerMembershipResponse,
  PostCustomerMembershipRequestBody,
  PostCustomerMembershipQuery,
  PatchCustomerMembershipParams,
  PatchCustomerMembershipResponse,
  PatchCustomerMembershipRequestBody,
  PatchCustomerMembershipQuery,
  DeleteCustomerMembershipParams,
  DeleteCustomerMembershipResponse,
  DeleteCustomerMembershipRequestBody,
  DeleteCustomerMembershipQuery
} from '../../types/memberships';

function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
  res.status(400).json({ 
    error: 'Validation failed', 
    details: errorMessages 
  });
}

export function registerMembershipsRoutes(app: Express): void {

  // Membership Levels Management (Admin)
  app.get<GetMembershipLevelsParams, GetMembershipLevelsResponse, GetMembershipLevelsRequestBody, GetMembershipLevelsQuery>("/api/membership-levels", adminAuth, async (req: AuthenticatedRequest<GetMembershipLevelsParams, GetMembershipLevelsResponse, GetMembershipLevelsRequestBody, GetMembershipLevelsQuery>, res: Response<GetMembershipLevelsResponse>) => {
    try {
      const levels = await membershipsStorage.getMembershipLevels();
      res.json(levels as GetMembershipLevelsResponse);
    } catch (error) {
      console.error('Error fetching membership levels:', error);
      res.status(500).json({ error: 'Failed to fetch membership levels' } as GetMembershipLevelsResponse);
    }
  });

  app.get<GetMembershipLevelParams, GetMembershipLevelResponse, GetMembershipLevelRequestBody, GetMembershipLevelQuery>("/api/membership-levels/:id", adminAuth, async (req: AuthenticatedRequest<GetMembershipLevelParams, GetMembershipLevelResponse, GetMembershipLevelRequestBody, GetMembershipLevelQuery>, res: Response<GetMembershipLevelResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const level = await membershipsStorage.getMembershipLevel(id);
      
      if (!level) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      res.json(level as GetMembershipLevelResponse);
    } catch (error) {
      console.error('Error fetching membership level:', error);
      res.status(500).json({ error: 'Failed to fetch membership level' } as GetMembershipLevelResponse);
    }
  });

  app.post<PostMembershipLevelParams, PostMembershipLevelResponse, PostMembershipLevelRequestBody, PostMembershipLevelQuery>("/api/membership-levels", adminAuth, async (req: AuthenticatedRequest<PostMembershipLevelParams, PostMembershipLevelResponse, PostMembershipLevelRequestBody, PostMembershipLevelQuery>, res: Response<PostMembershipLevelResponse>) => {
    try {
      const validatedData = insertMembershipLevelSchema.parse(req.body);
      const level = await membershipsStorage.createMembershipLevel(validatedData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_level_created",
        description: `Created membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.status(201).json(level as PostMembershipLevelResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating membership level:', error);
      res.status(500).json({ error: 'Failed to create membership level' } as PostMembershipLevelResponse);
    }
  });

  app.patch<PatchMembershipLevelParams, PatchMembershipLevelResponse, PatchMembershipLevelRequestBody, PatchMembershipLevelQuery>("/api/membership-levels/:id", adminAuth, async (req: AuthenticatedRequest<PatchMembershipLevelParams, PatchMembershipLevelResponse, PatchMembershipLevelRequestBody, PatchMembershipLevelQuery>, res: Response<PatchMembershipLevelResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertMembershipLevelSchema.partial().parse(req.body);
      const level = await membershipsStorage.updateMembershipLevel(id, validatedData);
      
      if (!level) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_level_updated",
        description: `Updated membership level: ${level.name}`,
        entityId: level.id,
        entityType: "membership_level"
      });
      
      res.json(level as PatchMembershipLevelResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating membership level:', error);
      res.status(500).json({ error: 'Failed to update membership level' } as PatchMembershipLevelResponse);
    }
  });

  app.delete<DeleteMembershipLevelParams, DeleteMembershipLevelResponse, DeleteMembershipLevelRequestBody, DeleteMembershipLevelQuery>("/api/membership-levels/:id", adminAuth, async (req: AuthenticatedRequest<DeleteMembershipLevelParams, DeleteMembershipLevelResponse, DeleteMembershipLevelRequestBody, DeleteMembershipLevelQuery>, res: Response<DeleteMembershipLevelResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await membershipsStorage.deleteMembershipLevel(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Membership level not found' });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_level_deleted",
        description: `Deleted membership level ID: ${id}`,
        entityId: id,
        entityType: "membership_level"
      });
      
      res.json({ success: true } as DeleteMembershipLevelResponse);
    } catch (error) {
      console.error('Error deleting membership level:', error);
      res.status(500).json({ error: 'Failed to delete membership level' } as DeleteMembershipLevelResponse);
    }
  });

  // Customer Memberships Management
  app.get<GetCustomerMembershipsParams, GetCustomerMembershipsResponse, GetCustomerMembershipsRequestBody, GetCustomerMembershipsQuery>("/api/customer-memberships", adminAuth, async (req: AuthenticatedRequest<GetCustomerMembershipsParams, GetCustomerMembershipsResponse, GetCustomerMembershipsRequestBody, GetCustomerMembershipsQuery>, res: Response<GetCustomerMembershipsResponse>) => {
    try {
      const memberships = await membershipsStorage.getCustomerMemberships();
      res.json(memberships as GetCustomerMembershipsResponse);
    } catch (error) {
      console.error('Error fetching customer memberships:', error);
      res.status(500).json({ error: 'Failed to fetch customer memberships' } as GetCustomerMembershipsResponse);
    }
  });

  app.get<GetCustomerMembershipParams, GetCustomerMembershipResponse, GetCustomerMembershipRequestBody, GetCustomerMembershipQuery>("/api/customer-memberships/:customerId", requireAuth, async (req: AuthenticatedRequest<GetCustomerMembershipParams, GetCustomerMembershipResponse, GetCustomerMembershipRequestBody, GetCustomerMembershipQuery>, res: Response<GetCustomerMembershipResponse>) => {
    try {
      const customerId = req.params.customerId;
      const membership = await membershipsStorage.getCustomerMembershipWithLevel(customerId);
      res.json(membership as GetCustomerMembershipResponse);
    } catch (error) {
      console.error('Error fetching customer membership:', error);
      res.status(500).json({ error: 'Failed to fetch customer membership' } as GetCustomerMembershipResponse);
    }
  });

  app.post<PostCustomerMembershipParams, PostCustomerMembershipResponse, PostCustomerMembershipRequestBody, PostCustomerMembershipQuery>("/api/customer-memberships", adminAuth, async (req: AuthenticatedRequest<PostCustomerMembershipParams, PostCustomerMembershipResponse, PostCustomerMembershipRequestBody, PostCustomerMembershipQuery>, res: Response<PostCustomerMembershipResponse>) => {
    try {
      const validatedData = insertCustomerMembershipSchema.parse(req.body);
      const membership = await membershipsStorage.createCustomerMembership(validatedData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "customer_membership_created",
        description: `Created customer membership for: ${membership.customerId}`,
        entityId: membership.id,
        entityType: "customer_membership"
      });
      
      res.status(201).json(membership as PostCustomerMembershipResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating customer membership:', error);
      res.status(500).json({ error: 'Failed to create customer membership' } as PostCustomerMembershipResponse);
    }
  });

  app.patch<PatchCustomerMembershipParams, PatchCustomerMembershipResponse, PatchCustomerMembershipRequestBody, PatchCustomerMembershipQuery>("/api/customer-memberships/:id", adminAuth, async (req: AuthenticatedRequest<PatchCustomerMembershipParams, PatchCustomerMembershipResponse, PatchCustomerMembershipRequestBody, PatchCustomerMembershipQuery>, res: Response<PatchCustomerMembershipResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertCustomerMembershipSchema.partial().parse(req.body);
      const membership = await membershipsStorage.updateCustomerMembership(id, validatedData);
      
      if (!membership) {
        return res.status(404).json({ error: 'Customer membership not found' });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "customer_membership_updated",
        description: `Updated customer membership for: ${membership.customerId}`,
        entityId: membership.id,
        entityType: "customer_membership"
      });
      
      res.json(membership as PatchCustomerMembershipResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating customer membership:', error);
      res.status(500).json({ error: 'Failed to update customer membership' } as PatchCustomerMembershipResponse);
    }
  });

  app.delete<DeleteCustomerMembershipParams, DeleteCustomerMembershipResponse, DeleteCustomerMembershipRequestBody, DeleteCustomerMembershipQuery>("/api/customer-memberships/:id", adminAuth, async (req: AuthenticatedRequest<DeleteCustomerMembershipParams, DeleteCustomerMembershipResponse, DeleteCustomerMembershipRequestBody, DeleteCustomerMembershipQuery>, res: Response<DeleteCustomerMembershipResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await membershipsStorage.deleteCustomerMembership(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Customer membership not found' });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "customer_membership_deleted",
        description: `Deleted customer membership ID: ${id}`,
        entityId: id,
        entityType: "customer_membership"
      });
      
      res.json({ success: true } as DeleteCustomerMembershipResponse);
    } catch (error) {
      console.error('Error deleting customer membership:', error);
      res.status(500).json({ error: 'Failed to delete customer membership' } as DeleteCustomerMembershipResponse);
    }
  });

  // Membership Level Reset (Admin utility)
  app.post<PostMembershipLevelResetParams, PostMembershipLevelResetResponse, PostMembershipLevelResetRequestBody, PostMembershipLevelResetQuery>("/api/membership-levels/reset", adminAuth, async (req: AuthenticatedRequest<PostMembershipLevelResetParams, PostMembershipLevelResetResponse, PostMembershipLevelResetRequestBody, PostMembershipLevelResetQuery>, res: Response<PostMembershipLevelResetResponse>) => {
    try {
      const resetResult = await membershipsStorage.resetMembershipLevels();
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_levels_reset",
        description: "Reset all membership levels to default",
        entityId: null,
        entityType: "membership_level"
      });
      
      res.json({ 
        success: true, 
        message: 'Membership levels reset successfully',
        levels: resetResult 
      } as PostMembershipLevelResetResponse);
    } catch (error) {
      console.error('Error resetting membership levels:', error);
      res.status(500).json({ error: 'Failed to reset membership levels' } as PostMembershipLevelResetResponse);
    }
  });

}