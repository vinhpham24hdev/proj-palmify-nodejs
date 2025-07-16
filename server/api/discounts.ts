import type { Express, Request, Response } from "express";
import { discountsStorage } from '../storage/discounts';
import { 
  adminAuth,
  auditLog,
  AuthenticatedRequest 
} from '../middleware/auth';
import { insertDiscountSchema } from '../../shared/schema';
import { z } from 'zod';

// Helper function for Zod validation errors
const handleZodError = (err: z.ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: err.errors 
  });
};

// Discounts API Registration Function
export function registerDiscountsRoutes(app: Express): void {
  
  // Get all discounts with pagination (Admin only)
  app.get("/api/discounts", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string || '';
      const status = req.query.status as 'all' | 'active' | 'inactive' | 'expired' || 'all';
      const sortBy = req.query.sortBy as 'createdAt' | 'name' | 'code' | 'category' || 'createdAt';
      const sortOrder = req.query.sortOrder as 'asc' | 'desc' || 'desc';

      // Validate pagination parameters
      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({ 
          message: "Invalid pagination parameters. Page must be >= 1, limit must be between 1 and 100." 
        });
      }

      const result = await discountsStorage.getDiscountsPaginated({
        page,
        limit,
        search,
        status,
        sortBy,
        sortOrder
      });
      
      res.json(result);
    } catch (error) {
      console.error('Error fetching discounts:', error);
      res.status(500).json({ message: "Failed to fetch discounts" });
    }
  });

  // Get active automatic discounts (Public for checkout calculations)
  app.get("/api/discounts/automatic", async (req: Request, res: Response) => {
    try {
      const discounts = await discountsStorage.getActiveAutomaticDiscounts();
      res.json(discounts);
    } catch (error) {
      console.error('Error fetching automatic discounts:', error);
      res.status(500).json({ message: "Failed to fetch automatic discounts" });
    }
  });

  // Get single discount (Admin only)
  app.get("/api/discounts/:id", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" });
      }

      const discount = await discountsStorage.getDiscount(id);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }

      // Calculate actual usedCount from discount_usages table
      const usedCount = await discountsStorage.getTotalDiscountUsageCount(id);
      
      res.json({
        ...discount,
        usedCount
      });
    } catch (error) {
      console.error('Error fetching discount:', error);
      res.status(500).json({ message: "Failed to fetch discount" });
    }
  });

  // Get discount by code (Public for validation)
  app.get("/api/discounts/code/:code", async (req: Request, res: Response) => {
    try {
      const { code } = req.params;
      
      const discount = await discountsStorage.getDiscountByCode(code);
      if (!discount) {
        return res.status(404).json({ message: "Discount code not found" });
      }

      // Check if discount is active and within date range
      const now = new Date();
      if (!discount.isActive) {
        return res.status(400).json({ message: "Discount code is not active" });
      }

      if (discount.startsAt && new Date(discount.startsAt) > now) {
        return res.status(400).json({ message: "Discount code is not yet valid" });
      }

      if (discount.expiresAt && new Date(discount.expiresAt) < now) {
        return res.status(400).json({ message: "Discount code has expired" });
      }

      res.json(discount);
    } catch (error) {
      console.error('Error validating discount code:', error);
      res.status(500).json({ message: "Failed to validate discount code" });
    }
  });

  // Create discount (Admin only)
  app.post("/api/discounts", adminAuth, auditLog('create', 'discount'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      console.log('🚀 SERVER - Raw request body:', JSON.stringify(req.body, null, 2));
      console.log('🚀 SERVER - Value field specifically:', req.body.value, 'Type:', typeof req.body.value);
      
      const discountData = insertDiscountSchema.parse(req.body);
      
      console.log('🚀 SERVER - After Zod parsing:', JSON.stringify(discountData, null, 2));
      console.log('🚀 SERVER - Parsed value field:', discountData.value, 'Type:', typeof discountData.value);
      
      // Check for duplicate discount codes (if code is provided)
      if (discountData.code) {
        const existingDiscount = await discountsStorage.getDiscountByCode(discountData.code);
        if (existingDiscount) {
          return res.status(400).json({ message: "A discount with this code already exists" });
        }
      }

      const discount = await discountsStorage.createDiscount(discountData);
      res.status(201).json(discount);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating discount:', error);
      res.status(500).json({ message: "Failed to create discount" });
    }
  });

  // Update discount (Admin only)
  app.put("/api/discounts/:id", adminAuth, auditLog('update', 'discount'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" });
      }

      const discountData = insertDiscountSchema.partial().parse(req.body);
      
      // Check for duplicate discount codes (if code is being updated)
      if (discountData.code) {
        const existingDiscount = await discountsStorage.getDiscountByCode(discountData.code);
        if (existingDiscount && existingDiscount.id !== id) {
          return res.status(400).json({ message: "A discount with this code already exists" });
        }
      }

      const discount = await discountsStorage.updateDiscount(id, discountData);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }

      res.json(discount);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount:', error);
      res.status(500).json({ message: "Failed to update discount" });
    }
  });

  // PATCH endpoint for partial updates (Admin only)
  app.patch("/api/discounts/:id", adminAuth, auditLog('update', 'discount'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" });
      }

      const discountData = insertDiscountSchema.partial().parse(req.body);
      
      // Check for duplicate discount codes (if code is being updated)
      if (discountData.code) {
        const existingDiscount = await discountsStorage.getDiscountByCode(discountData.code);
        if (existingDiscount && existingDiscount.id !== id) {
          return res.status(400).json({ message: "A discount with this code already exists" });
        }
      }

      const discount = await discountsStorage.updateDiscount(id, discountData);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }

      res.json(discount);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount:', error);
      res.status(500).json({ message: "Failed to update discount" });
    }
  });

  // Delete discount (Admin only)
  app.delete("/api/discounts/:id", adminAuth, auditLog('delete', 'discount'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" });
      }

      const success = await discountsStorage.deleteDiscount(id);
      if (!success) {
        return res.status(404).json({ message: "Discount not found" });
      }

      res.json({ message: "Discount deleted successfully" });
    } catch (error) {
      console.error('Error deleting discount:', error);
      res.status(500).json({ message: "Failed to delete discount" });
    }
  });

  // Discount Usage endpoints
  
  // Get all discount usages (Admin only)
  app.get("/api/discount-usages", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const usages = await discountsStorage.getDiscountUsages();
      res.json(usages);
    } catch (error) {
      console.error('Error fetching discount usages:', error);
      res.status(500).json({ message: "Failed to fetch discount usages" });
    }
  });

  // Create discount usage (Internal/Public for order processing)
  app.post("/api/discount-usages", async (req: Request, res: Response) => {
    try {
      // Basic validation for discount usage data
      const usageData = req.body;
      const usage = await discountsStorage.createDiscountUsage(usageData);
      res.status(201).json(usage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating discount usage:', error);
      res.status(500).json({ message: "Failed to create discount usage" });
    }
  });

  // Get single discount usage (Admin only)
  app.get("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" });
      }

      const usage = await discountsStorage.getDiscountUsage(id);
      if (!usage) {
        return res.status(404).json({ message: "Discount usage not found" });
      }

      res.json(usage);
    } catch (error) {
      console.error('Error fetching discount usage:', error);
      res.status(500).json({ message: "Failed to fetch discount usage" });
    }
  });

  // Update discount usage (Admin only)
  app.put("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" });
      }

      // Basic validation for discount usage data
      const usageData = req.body;
      const usage = await discountsStorage.updateDiscountUsage(id, usageData);
      
      if (!usage) {
        return res.status(404).json({ message: "Discount usage not found" });
      }

      res.json(usage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount usage:', error);
      res.status(500).json({ message: "Failed to update discount usage" });
    }
  });

  // Delete discount usage (Admin only)
  app.delete("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" });
      }

      const success = await discountsStorage.deleteDiscountUsage(id);
      if (!success) {
        return res.status(404).json({ message: "Discount usage not found" });
      }

      res.json({ message: "Discount usage deleted successfully" });
    } catch (error) {
      console.error('Error deleting discount usage:', error);
      res.status(500).json({ message: "Failed to delete discount usage" });
    }
  });
}