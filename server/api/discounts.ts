import type { Express, Request, Response } from "express";
import { discountsStorage } from '../storage/discounts';
import { customersStorage } from '../storage/customers';
import { 
  adminAuth,
  auditLog,
  requireAuth,
  AuthenticatedRequest 
} from '../middleware/auth';
import { insertDiscountSchema } from '../../shared/schema';
import { z } from 'zod';
import {
  GetDiscountsResponse,
  GetAutomaticDiscountsResponse,
  GetDiscountByIdResponse,
  GetDiscountByCodeResponse,
  PostDiscountsResponse,
  PutDiscountResponse,
  PatchDiscountResponse,
  DeleteDiscountResponse,
  GetDiscountUsagesResponse,
  PostDiscountUsagesResponse,
  GetDiscountUsageByIdResponse,
  PutDiscountUsageResponse,
  DeleteDiscountUsageResponse
} from '../../types/discounts';
import {
  type GetCustomerDiscountsResponse,
  type CustomerDiscountsApiResponse,
  type CustomerDiscountItem,
  EligibilityReason,
  type CustomerEligibilityType
} from '../../types/customer-discounts';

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
  app.get("/api/discounts", adminAuth, async (req: AuthenticatedRequest, res: Response<GetDiscountsResponse>) => {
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
      
      res.json(result as GetDiscountsResponse);
    } catch (error) {
      console.error('Error fetching discounts:', error);
      res.status(500).json({ message: "Failed to fetch discounts" } as GetDiscountsResponse);
    }
  });

  // Get active automatic discounts (Public for checkout calculations)
  app.get("/api/discounts/automatic", async (req: Request, res: Response<GetAutomaticDiscountsResponse>) => {
    try {
      const discounts = await discountsStorage.getActiveAutomaticDiscounts();
      res.json(discounts as GetAutomaticDiscountsResponse);
    } catch (error) {
      console.error('Error fetching automatic discounts:', error);
      res.status(500).json({ message: "Failed to fetch automatic discounts" } as GetAutomaticDiscountsResponse);
    }
  });

  // Get single discount (Admin only)
  app.get("/api/discounts/:id", adminAuth, async (req: AuthenticatedRequest, res: Response<GetDiscountByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" } as GetDiscountByIdResponse);
      }

      const discount = await discountsStorage.getDiscount(id);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" } as GetDiscountByIdResponse);
      }

      // Calculate actual usedCount from discount_usages table
      const usedCount = await discountsStorage.getTotalDiscountUsageCount(id);
      
      res.json({
        ...discount,
        usedCount
      } as GetDiscountByIdResponse);
    } catch (error) {
      console.error('Error fetching discount:', error);
      res.status(500).json({ message: "Failed to fetch discount" } as GetDiscountByIdResponse);
    }
  });

  // Get discount by code (Public for validation)
  app.get("/api/discounts/code/:code", async (req: Request, res: Response<GetDiscountByCodeResponse>) => {
    try {
      const { code } = req.params;
      
      const discount = await discountsStorage.getDiscountByCode(code);
      if (!discount) {
        return res.status(404).json({ message: "Discount code not found" } as GetDiscountByCodeResponse);
      }

      // Check if discount is active and within date range
      const now = new Date();
      if (!discount.isActive) {
        return res.status(400).json({ message: "Discount code is not active" } as GetDiscountByCodeResponse);
      }

      if (discount.startsAt && new Date(discount.startsAt) > now) {
        return res.status(400).json({ message: "Discount code is not yet valid" } as GetDiscountByCodeResponse);
      }

      if (discount.expiresAt && new Date(discount.expiresAt) < now) {
        return res.status(400).json({ message: "Discount code has expired" } as GetDiscountByCodeResponse);
      }

      res.json(discount as GetDiscountByCodeResponse);
    } catch (error) {
      console.error('Error validating discount code:', error);
      res.status(500).json({ message: "Failed to validate discount code" } as GetDiscountByCodeResponse);
    }
  });

  // Create discount (Admin only)
  app.post("/api/discounts", adminAuth, auditLog('create', 'discount'), async (req: AuthenticatedRequest, res: Response<PostDiscountsResponse>) => {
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
          return res.status(400).json({ message: "A discount with this code already exists" } as PostDiscountsResponse);
        }
      }

      const discount = await discountsStorage.createDiscount(discountData);
      res.status(201).json(discount as PostDiscountsResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating discount:', error);
      res.status(500).json({ message: "Failed to create discount" } as PostDiscountsResponse);
    }
  });

  // Update discount (Admin only)
  app.put("/api/discounts/:id", adminAuth, auditLog('update', 'discount'), async (req: AuthenticatedRequest, res: Response<PutDiscountResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" } as PutDiscountResponse);
      }

      const discountData = insertDiscountSchema.partial().parse(req.body);
      
      // Check for duplicate discount codes (if code is being updated)
      if (discountData.code) {
        const existingDiscount = await discountsStorage.getDiscountByCode(discountData.code);
        if (existingDiscount && existingDiscount.id !== id) {
          return res.status(400).json({ message: "A discount with this code already exists" } as PutDiscountResponse);
        }
      }

      const discount = await discountsStorage.updateDiscount(id, discountData);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" } as PutDiscountResponse);
      }

      res.json(discount as PutDiscountResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount:', error);
      res.status(500).json({ message: "Failed to update discount" } as PutDiscountResponse);
    }
  });

  // PATCH endpoint for partial updates (Admin only)
  app.patch("/api/discounts/:id", adminAuth, auditLog('update', 'discount'), async (req: AuthenticatedRequest, res: Response<PatchDiscountResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" } as PatchDiscountResponse);
      }

      const discountData = insertDiscountSchema.partial().parse(req.body);
      
      // Check for duplicate discount codes (if code is being updated)
      if (discountData.code) {
        const existingDiscount = await discountsStorage.getDiscountByCode(discountData.code);
        if (existingDiscount && existingDiscount.id !== id) {
          return res.status(400).json({ message: "A discount with this code already exists" } as PatchDiscountResponse);
        }
      }

      const discount = await discountsStorage.updateDiscount(id, discountData);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" } as PatchDiscountResponse);
      }

      res.json(discount as PatchDiscountResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount:', error);
      res.status(500).json({ message: "Failed to update discount" } as PatchDiscountResponse);
    }
  });

  // Delete discount (Admin only)
  app.delete("/api/discounts/:id", adminAuth, auditLog('delete', 'discount'), async (req: AuthenticatedRequest, res: Response<DeleteDiscountResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid discount ID" } as DeleteDiscountResponse);
      }

      const success = await discountsStorage.deleteDiscount(id);
      if (!success) {
        return res.status(404).json({ message: "Discount not found" } as DeleteDiscountResponse);
      }

      res.json({ message: "Discount deleted successfully" } as DeleteDiscountResponse);
    } catch (error) {
      console.error('Error deleting discount:', error);
      res.status(500).json({ message: "Failed to delete discount" } as DeleteDiscountResponse);
    }
  });

  // Discount Usage endpoints
  
  // Get all discount usages (Admin only)
  app.get("/api/discount-usages", adminAuth, async (req: AuthenticatedRequest, res: Response<GetDiscountUsagesResponse>) => {
    try {
      const usages = await discountsStorage.getDiscountUsages();
      res.json(usages as GetDiscountUsagesResponse);
    } catch (error) {
      console.error('Error fetching discount usages:', error);
      res.status(500).json({ message: "Failed to fetch discount usages" } as GetDiscountUsagesResponse);
    }
  });

  // Create discount usage (Internal/Public for order processing)
  app.post("/api/discount-usages", async (req: Request, res: Response<PostDiscountUsagesResponse>) => {
    try {
      // Basic validation for discount usage data
      const usageData = req.body;
      const usage = await discountsStorage.createDiscountUsage(usageData);
      res.status(201).json(usage as PostDiscountUsagesResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating discount usage:', error);
      res.status(500).json({ message: "Failed to create discount usage" } as PostDiscountUsagesResponse);
    }
  });

  // Get single discount usage (Admin only)
  app.get("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response<GetDiscountUsageByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" } as GetDiscountUsageByIdResponse);
      }

      const usage = await discountsStorage.getDiscountUsage(id);
      if (!usage) {
        return res.status(404).json({ message: "Discount usage not found" } as GetDiscountUsageByIdResponse);
      }

      res.json(usage as GetDiscountUsageByIdResponse);
    } catch (error) {
      console.error('Error fetching discount usage:', error);
      res.status(500).json({ message: "Failed to fetch discount usage" } as GetDiscountUsageByIdResponse);
    }
  });

  // Update discount usage (Admin only)
  app.put("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response<PutDiscountUsageResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" } as PutDiscountUsageResponse);
      }

      // Basic validation for discount usage data
      const usageData = req.body;
      const usage = await discountsStorage.updateDiscountUsage(id, usageData);
      
      if (!usage) {
        return res.status(404).json({ message: "Discount usage not found" } as PutDiscountUsageResponse);
      }

      res.json(usage as PutDiscountUsageResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating discount usage:', error);
      res.status(500).json({ message: "Failed to update discount usage" } as PutDiscountUsageResponse);
    }
  });

  // Delete discount usage (Admin only)
  app.delete("/api/discount-usages/:id", adminAuth, async (req: AuthenticatedRequest, res: Response<DeleteDiscountUsageResponse>) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid usage ID" } as DeleteDiscountUsageResponse);
      }

      const success = await discountsStorage.deleteDiscountUsage(id);
      if (!success) {
        return res.status(404).json({ message: "Discount usage not found" } as DeleteDiscountUsageResponse);
      }

      res.json({ message: "Discount usage deleted successfully" } as DeleteDiscountUsageResponse);
    } catch (error) {
      console.error('Error deleting discount usage:', error);
      res.status(500).json({ message: "Failed to delete discount usage" } as DeleteDiscountUsageResponse);
    }
  });

  // Get discounts for authenticated customer (Authenticated endpoint for mobile app)
  app.get("/api/customer-discounts", requireAuth, async (req: AuthenticatedRequest, res: Response<CustomerDiscountsApiResponse>) => {
    try {
      console.log('Customer discounts API: Starting request processing...');
      
      // Get customer ID from authenticated user
      const customerId = req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ 
          message: "Authentication required" 
        });
      }

      console.log('Customer discounts API: Processing for customer:', customerId);

      // Get customer information to check birth date for birthday coupons
      const customer = await customersStorage.getCustomer(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      const customerBirthDate = customer.birthDay ? new Date(customer.birthDay) : null;
      const now = new Date();

      // Get all active discounts
      const allDiscounts = await discountsStorage.getActiveDiscounts();
      
      console.log('Customer discounts API: Found', allDiscounts.length, 'total active discounts');
      
      // Filter discounts based on customer eligibility
      const customerDiscounts = allDiscounts.filter(discount => {
        // Only return discounts that have a discount code
        if (!discount.code || discount.code.trim() === '') {
          return false;
        }

        // Check if discount is currently active (not expired)
        if (discount.expiresAt && new Date(discount.expiresAt) < now) {
          return false;
        }

        // Check if discount has started
        if (discount.startsAt && new Date(discount.startsAt) > now) {
          return false;
        }

        // Check customer eligibility with strict typing
        const eligibility = discount.customerEligibility as CustomerEligibilityType;
        switch (eligibility) {
          case 'all':
            // Everyone is eligible
            break;
          
          case 'specific_customers':
            // Check if customer is in the eligible list
            if (!discount.eligibleCustomerIds || !Array.isArray(discount.eligibleCustomerIds) || !discount.eligibleCustomerIds.includes(customerId)) {
              return false;
            }
            break;
          
          case 'first_time_registration':
            // Check if customer is within valid days after registration
            if (discount.validDays && customer.createdAt) {
              const registrationDate = new Date(customer.createdAt);
              const validUntil = new Date(registrationDate);
              validUntil.setDate(registrationDate.getDate() + discount.validDays);
              
              if (now > validUntil) {
                return false;
              }
            }
            break;
        }

        // Check birthday coupon eligibility
        if (discount.isBirthdayCoupon && customerBirthDate) {
          const currentYear = now.getFullYear();
          
          // Create this year's birthday
          const thisYearBirthday = new Date(currentYear, customerBirthDate.getMonth(), customerBirthDate.getDate());
          
          // Check if current date is within the birthday coupon validity period
          const validFromDays = discount.validDaysBeforeBirthday || 0;
          const validToDays = discount.validDaysAfterBirthday || 0;
          
          const validFrom = new Date(thisYearBirthday);
          validFrom.setDate(thisYearBirthday.getDate() - validFromDays);
          
          const validTo = new Date(thisYearBirthday);
          validTo.setDate(thisYearBirthday.getDate() + validToDays);
          
          // If current date is not within birthday coupon period, exclude this discount
          if (now < validFrom || now > validTo) {
            return false;
          }
        }

        return true;
      });

      console.log('Customer discounts API: Found', customerDiscounts.length, 'eligible discounts for customer');

      // Transform discounts for mobile app response with strict typing
      const responseDiscounts: CustomerDiscountItem[] = customerDiscounts.map(discount => {
        const eligibility = discount.customerEligibility as CustomerEligibilityType;
        let eligibilityReason: string;
        
        switch (eligibility) {
          case 'all':
            eligibilityReason = EligibilityReason.ALL_CUSTOMERS;
            break;
          case 'specific_customers':
            eligibilityReason = EligibilityReason.SPECIFIC_CUSTOMERS;
            break;
          case 'first_time_registration':
            eligibilityReason = EligibilityReason.FIRST_TIME_REGISTRATION;
            break;
          default:
            eligibilityReason = EligibilityReason.AVAILABLE_DISCOUNT;
        }

        return {
          id: discount.id,
          code: discount.code,
          name: discount.name,
          description: discount.description,
          category: discount.category as CustomerDiscountItem['category'],
          type: discount.type as CustomerDiscountItem['type'],
          value: discount.value,
          minimumOrderAmount: discount.minimumOrderAmount,
          maximumDiscountAmount: discount.maximumDiscountAmount,
          usageLimit: discount.usageLimit,
          usedCount: Number(discount.usedCount) || 0,
          isActive: Boolean(discount.isActive),
          startsAt: discount.startsAt ? discount.startsAt.toISOString() : null,
          expiresAt: discount.expiresAt ? discount.expiresAt.toISOString() : null,
          appliesTo: discount.appliesTo as CustomerDiscountItem['appliesTo'],
          eligibleProductIds: discount.eligibleProductIds as number[] | null,
          eligibleCollectionIds: discount.eligibleCollectionIds as number[] | null,
          isBirthdayCoupon: Boolean(discount.isBirthdayCoupon),
          validDaysBeforeBirthday: discount.validDaysBeforeBirthday,
          validDaysAfterBirthday: discount.validDaysAfterBirthday,
          combinable: Boolean(discount.combinable),
          // Additional mobile-friendly fields
          isExpired: discount.expiresAt ? new Date(discount.expiresAt) < now : false,
          daysUntilExpiry: discount.expiresAt ? Math.ceil((new Date(discount.expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null,
          canUse: true, // All returned discounts are usable by this customer
          eligibilityReason,
          isBirthdaySpecial: discount.isBirthdayCoupon && customerBirthDate ? true : false
        };
      });

      const response: GetCustomerDiscountsResponse = {
        customerId,
        discounts: responseDiscounts,
        totalCount: responseDiscounts.length,
        message: `Found ${responseDiscounts.length} available discount(s) for customer`
      };

      console.log('Customer discounts API: Returning', responseDiscounts.length, 'discounts');
      res.json(response);

    } catch (error) {
      console.error('Error fetching customer discounts:', error);
      res.status(500).json({ 
        message: "Failed to fetch customer discounts" 
      });
    }
  });
}