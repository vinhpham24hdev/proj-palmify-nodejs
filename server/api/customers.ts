import { Request, Response, Router } from 'express';
import { ZodError } from 'zod';
import { 
  insertCustomerSchema
} from '@shared/schema';
import { storage } from '../storage';
import { 
  adminAuth, 
  auditLog,
  AuthenticatedRequest 
} from '../middleware/auth';

const router = Router();

// Helper function to handle Zod validation errors
function handleZodError(error: ZodError, res: Response) {
  const errors = error.errors.map(err => ({
    path: err.path.join('.'),
    message: err.message
  }));
  res.status(400).json({ 
    message: "Validation failed", 
    errors 
  });
}

// Customer CRUD routes - All require admin authentication
router.get("/", adminAuth, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    
    // Get all customers first to maintain existing functionality
    const allCustomers = await storage.getCustomers();
    
    // Calculate pagination info
    const totalCustomers = allCustomers.length;
    const totalPages = Math.ceil(totalCustomers / limit);
    
    // Apply pagination
    const customers = allCustomers.slice(offset, offset + limit);
    
    // Return paginated response
    res.json({
      customers,
      pagination: {
        page,
        limit,
        totalCustomers,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ message: "Failed to get customers" });
  }
});

router.get("/:id", adminAuth, async (req: Request, res: Response) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const customer = await storage.getCustomer(id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json(customer);
  } catch (error) {
    console.error("Error fetching customer:", error);
    res.status(500).json({ message: "Failed to get customer" });
  }
});

router.post("/", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const customerData = insertCustomerSchema.parse(req.body);
    const customer = await storage.createCustomer(customerData);
    
    // Create activity for new customer
    await storage.createActivity({
      type: "customer_created",
      description: "New customer registered",
      entityId: customer.id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.status(201).json(customer);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    console.error("Error creating customer:", error);
    res.status(500).json({ message: "Failed to create customer" });
  }
});

router.patch("/:id", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const customerData = insertCustomerSchema.partial().parse(req.body);
    const customer = await storage.updateCustomer(id, customerData);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    
    // Create activity for customer update
    await storage.createActivity({
      type: "customer_updated",
      description: "Customer information updated",
      entityId: customer.id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.json(customer);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    console.error("Error updating customer:", error);
    res.status(500).json({ message: "Failed to update customer" });
  }
});

router.delete("/:id", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const success = await storage.deleteCustomer(id);
    if (!success) {
      return res.status(404).json({ message: "Customer not found" });
    }
    
    // Create activity for customer deletion
    await storage.createActivity({
      type: "customer_deleted",
      description: "Customer deleted",
      entityId: id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.status(204).end();
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ message: "Failed to delete customer" });
  }
});

// Customer reward points endpoint
router.get("/:id/reward-points", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id;
    const result = await storage.getCustomerRewardPoints(customerId);
    res.json(result);
  } catch (error) {
    console.error("Error fetching customer reward points:", error);
    res.status(500).json({ message: "Failed to get customer reward points" });
  }
});

// Customer tags endpoints
router.get("/:id/tags", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const tags = await storage.getCustomerTags(customerId);
    res.json(tags);
  } catch (error) {
    console.error("Error fetching customer tags:", error);
    res.status(500).json({ message: "Failed to fetch customer tags" });
  }
});

router.post("/:id/tags", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const { tagId } = req.body;
    
    if (!tagId) {
      return res.status(400).json({ message: "Tag ID is required" });
    }
    
    const customerTag = await storage.addTagToCustomer(customerId, tagId);
    res.status(201).json(customerTag);
  } catch (error) {
    console.error("Error adding tag to customer:", error);
    res.status(500).json({ message: "Failed to add tag to customer" });
  }
});

router.delete("/:id/tags/:tagId", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const tagId = parseInt(req.params.tagId);
    
    const success = await storage.removeTagFromCustomer(customerId, tagId);
    
    if (!success) {
      return res.status(404).json({ message: "Customer tag association not found" });
    }
    
    res.json({ message: "Tag removed from customer" });
  } catch (error) {
    console.error("Error removing tag from customer:", error);
    res.status(500).json({ message: "Failed to remove tag from customer" });
  }
});

// Customer membership discount endpoint  
router.get("/:id/membership-discount", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const membership = await storage.getCustomerMembershipWithLevel(customerId);
    
    if (!membership || !membership.isActive) {
      return res.json({ discountPercentage: 0, membershipLevel: null });
    }
    
    res.json({
      discountPercentage: membership.membershipLevel.discountPercentage,
      membershipLevel: membership.membershipLevel.name
    });
  } catch (error) {
    console.error("Error fetching membership discount:", error);
    res.status(500).json({ message: "Failed to fetch membership discount" });
  }
});

// Customer referral code endpoints
router.get("/:id/referral-code", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    let code = await storage.getReferralCodeByCustomer(customerId);
    
    if (!code) {
      // Generate a referral code for the customer if they don't have one
      const generatedCode = await storage.generateReferralCode(customerId);
      code = await storage.getReferralCodeByCode(generatedCode);
    }
    
    res.json(code);
  } catch (error) {
    console.error("Error fetching customer referral code:", error);
    res.status(500).json({ message: "Failed to fetch referral code" });
  }
});

router.get("/:id/referrals", adminAuth, async (req: Request, res: Response) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const referrals = await storage.getReferralsByReferrer(customerId);
    res.json(referrals);
  } catch (error) {
    console.error("Error fetching customer referrals:", error);
    res.status(500).json({ message: "Failed to fetch customer referrals" });
  }
});

export function registerCustomersRoutes(app: any) {
  app.use('/api/customers', router);
}

export default router;