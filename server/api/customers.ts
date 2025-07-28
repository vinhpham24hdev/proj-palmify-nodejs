import { Request, Response, Router, Express } from 'express';
import { ZodError } from 'zod';
import { insertCustomerSchema } from '../../shared/schema';
import { customersStorage } from '../storage/customers';
import { referralsStorage } from '../storage/referrals';
import { activitiesStorage } from '../storage/activities';
import { 
  adminAuth, 
  auditLog,
  AuthenticatedRequest 
} from '../middleware/auth';
import {
  // Get all customers
  GetCustomersParams, GetCustomersResponse, GetCustomersRequestBody, GetCustomersQuery,
  // Get single customer
  GetCustomerByIdParams, GetCustomerByIdResponse, GetCustomerByIdRequestBody, GetCustomerByIdQuery,
  // Create customer
  PostCustomersParams, PostCustomersResponse, PostCustomersRequestBody, PostCustomersQuery,
  // Update customer
  PatchCustomerParams, PatchCustomerResponse, PatchCustomerRequestBody, PatchCustomerQuery,
  // Delete customer
  DeleteCustomerParams, DeleteCustomerResponse, DeleteCustomerRequestBody, DeleteCustomerQuery,
  // Customer reward points
  GetCustomerRewardPointsParams, GetCustomerRewardPointsResponse, GetCustomerRewardPointsRequestBody, GetCustomerRewardPointsQuery,
  // Customer tags
  GetCustomerTagsParams, GetCustomerTagsResponse, GetCustomerTagsRequestBody, GetCustomerTagsQuery,
  PostCustomerTagsParams, PostCustomerTagsResponse, PostCustomerTagsRequestBody, PostCustomerTagsQuery,
  DeleteCustomerTagParams, DeleteCustomerTagResponse, DeleteCustomerTagRequestBody, DeleteCustomerTagQuery,
  // Customer membership discount
  GetCustomerMembershipDiscountParams, GetCustomerMembershipDiscountResponse, GetCustomerMembershipDiscountRequestBody, GetCustomerMembershipDiscountQuery,
  // Customer referral code
  GetCustomerReferralCodeParams, GetCustomerReferralCodeResponse, GetCustomerReferralCodeRequestBody, GetCustomerReferralCodeQuery,
  // Customer referrals
  GetCustomerReferralsParams, GetCustomerReferralsResponse, GetCustomerReferralsRequestBody, GetCustomerReferralsQuery
} from '../../types/customers';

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
router.get<GetCustomersParams, GetCustomersResponse, GetCustomersRequestBody, GetCustomersQuery>("/", adminAuth, async (req: Request<GetCustomersParams, GetCustomersResponse, GetCustomersRequestBody, GetCustomersQuery>, res: Response<GetCustomersResponse>) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    
    // Get all customers first to maintain existing functionality
    const allCustomers = await customersStorage.getCustomers();
    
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
    } as GetCustomersResponse);
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ message: "Failed to get customers" } as GetCustomersResponse);
  }
});

router.get<GetCustomerByIdParams, GetCustomerByIdResponse, GetCustomerByIdRequestBody, GetCustomerByIdQuery>("/:id", adminAuth, async (req: Request<GetCustomerByIdParams, GetCustomerByIdResponse, GetCustomerByIdRequestBody, GetCustomerByIdQuery>, res: Response<GetCustomerByIdResponse>) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const customer = await customersStorage.getCustomer(id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" } as GetCustomerByIdResponse);
    }
    res.json(customer as GetCustomerByIdResponse);
  } catch (error) {
    console.error("Error fetching customer:", error);
    res.status(500).json({ message: "Failed to get customer" } as GetCustomerByIdResponse);
  }
});

router.post<PostCustomersParams, PostCustomersResponse, PostCustomersRequestBody, PostCustomersQuery>("/", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response<PostCustomersResponse>) => {
  try {
    const customerData = insertCustomerSchema.parse(req.body);
    const customer = await customersStorage.createCustomer(customerData);
    
    // Create activity for new customer
    await activitiesStorage.createActivity({
      type: "customer_created",
      description: "New customer registered",
      entityId: customer.id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.status(201).json(customer as PostCustomersResponse);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    console.error("Error creating customer:", error);
    res.status(500).json({ message: "Failed to create customer" } as PostCustomersResponse);
  }
});

router.patch<PatchCustomerParams, PatchCustomerResponse, PatchCustomerRequestBody, PatchCustomerQuery>("/:id", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response<PatchCustomerResponse>) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const customerData = insertCustomerSchema.partial().parse(req.body);
    const customer = await customersStorage.updateCustomer(id, customerData);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" } as PatchCustomerResponse);
    }
    
    // Create activity for customer update
    await activitiesStorage.createActivity({
      type: "customer_updated",
      description: "Customer information updated",
      entityId: customer.id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.json(customer as PatchCustomerResponse);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    console.error("Error updating customer:", error);
    res.status(500).json({ message: "Failed to update customer" } as PatchCustomerResponse);
  }
});

router.delete<DeleteCustomerParams, DeleteCustomerResponse, DeleteCustomerRequestBody, DeleteCustomerQuery>("/:id", adminAuth, auditLog, async (req: AuthenticatedRequest, res: Response<DeleteCustomerResponse>) => {
  try {
    const id = req.params.id; // Customer ID is UUID string
    const success = await customersStorage.deleteCustomer(id);
    if (!success) {
      return res.status(404).json({ message: "Customer not found" } as DeleteCustomerResponse);
    }
    
    // Create activity for customer deletion
    await activitiesStorage.createActivity({
      type: "customer_deleted",
      description: "Customer deleted",
      entityId: id,
      entityType: "customer",
      userId: req.user?.id || null
    });
    
    res.status(204).end();
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ message: "Failed to delete customer" } as DeleteCustomerResponse);
  }
});

// Customer reward points endpoint
router.get<GetCustomerRewardPointsParams, GetCustomerRewardPointsResponse, GetCustomerRewardPointsRequestBody, GetCustomerRewardPointsQuery>("/:id/reward-points", adminAuth, async (req: Request<GetCustomerRewardPointsParams, GetCustomerRewardPointsResponse, GetCustomerRewardPointsRequestBody, GetCustomerRewardPointsQuery>, res: Response<GetCustomerRewardPointsResponse>) => {
  try {
    const customerId = req.params.id;
    const result = await customersStorage.getCustomerRewardPoints(customerId);
    res.json(result as GetCustomerRewardPointsResponse);
  } catch (error) {
    console.error("Error fetching customer reward points:", error);
    res.status(500).json({ message: "Failed to get customer reward points" } as GetCustomerRewardPointsResponse);
  }
});

// Customer tags endpoints
router.get<GetCustomerTagsParams, GetCustomerTagsResponse, GetCustomerTagsRequestBody, GetCustomerTagsQuery>("/:id/tags", adminAuth, async (req: Request<GetCustomerTagsParams, GetCustomerTagsResponse, GetCustomerTagsRequestBody, GetCustomerTagsQuery>, res: Response<GetCustomerTagsResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const tags = await customersStorage.getCustomerTags(customerId);
    res.json(tags as GetCustomerTagsResponse);
  } catch (error) {
    console.error("Error fetching customer tags:", error);
    res.status(500).json({ message: "Failed to fetch customer tags" } as GetCustomerTagsResponse);
  }
});

router.post<PostCustomerTagsParams, PostCustomerTagsResponse, PostCustomerTagsRequestBody, PostCustomerTagsQuery>("/:id/tags", adminAuth, async (req: Request<PostCustomerTagsParams, PostCustomerTagsResponse, PostCustomerTagsRequestBody, PostCustomerTagsQuery>, res: Response<PostCustomerTagsResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const { tagId } = req.body;
    
    if (!tagId) {
      return res.status(400).json({ message: "Tag ID is required" } as PostCustomerTagsResponse);
    }
    
    const customerTag = await customersStorage.addTagToCustomer(customerId, tagId);
    res.status(201).json(customerTag as PostCustomerTagsResponse);
  } catch (error) {
    console.error("Error adding tag to customer:", error);
    res.status(500).json({ message: "Failed to add tag to customer" } as PostCustomerTagsResponse);
  }
});

router.delete<DeleteCustomerTagParams, DeleteCustomerTagResponse, DeleteCustomerTagRequestBody, DeleteCustomerTagQuery>("/:id/tags/:tagId", adminAuth, async (req: Request<DeleteCustomerTagParams, DeleteCustomerTagResponse, DeleteCustomerTagRequestBody, DeleteCustomerTagQuery>, res: Response<DeleteCustomerTagResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const tagId = parseInt(req.params.tagId);
    
    const success = await customersStorage.removeTagFromCustomer(customerId, tagId);
    
    if (!success) {
      return res.status(404).json({ message: "Customer tag association not found" } as DeleteCustomerTagResponse);
    }
    
    res.json({ message: "Tag removed from customer" } as DeleteCustomerTagResponse);
  } catch (error) {
    console.error("Error removing tag from customer:", error);
    res.status(500).json({ message: "Failed to remove tag from customer" } as DeleteCustomerTagResponse);
  }
});

// Customer membership discount endpoint  
router.get<GetCustomerMembershipDiscountParams, GetCustomerMembershipDiscountResponse, GetCustomerMembershipDiscountRequestBody, GetCustomerMembershipDiscountQuery>("/:id/membership-discount", adminAuth, async (req: Request<GetCustomerMembershipDiscountParams, GetCustomerMembershipDiscountResponse, GetCustomerMembershipDiscountRequestBody, GetCustomerMembershipDiscountQuery>, res: Response<GetCustomerMembershipDiscountResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const membership = await customersStorage.getCustomerMembershipWithLevel(customerId);
    
    if (!membership || !membership.isActive) {
      return res.json({ discountPercentage: 0, membershipLevel: null } as GetCustomerMembershipDiscountResponse);
    }
    
    res.json({
      discountPercentage: membership.membershipLevel.discountPercentage,
      membershipLevel: membership.membershipLevel.name
    } as GetCustomerMembershipDiscountResponse);
  } catch (error) {
    console.error("Error fetching membership discount:", error);
    res.status(500).json({ message: "Failed to fetch membership discount" } as GetCustomerMembershipDiscountResponse);
  }
});

// Customer referral code endpoints
router.get<GetCustomerReferralCodeParams, GetCustomerReferralCodeResponse, GetCustomerReferralCodeRequestBody, GetCustomerReferralCodeQuery>("/:id/referral-code", adminAuth, async (req: Request<GetCustomerReferralCodeParams, GetCustomerReferralCodeResponse, GetCustomerReferralCodeRequestBody, GetCustomerReferralCodeQuery>, res: Response<GetCustomerReferralCodeResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    let code = await customersStorage.getReferralCodeByCustomer(customerId);
    
    if (!code) {
      // Generate a referral code for the customer if they don't have one
      const generatedCode = await customersStorage.generateReferralCode(customerId);
      code = await customersStorage.getReferralCodeByCode(generatedCode);
    }
    
    res.json(code as GetCustomerReferralCodeResponse);
  } catch (error) {
    console.error("Error fetching customer referral code:", error);
    res.status(500).json({ message: "Failed to fetch referral code" } as GetCustomerReferralCodeResponse);
  }
});

router.get<GetCustomerReferralsParams, GetCustomerReferralsResponse, GetCustomerReferralsRequestBody, GetCustomerReferralsQuery>("/:id/referrals", adminAuth, async (req: Request<GetCustomerReferralsParams, GetCustomerReferralsResponse, GetCustomerReferralsRequestBody, GetCustomerReferralsQuery>, res: Response<GetCustomerReferralsResponse>) => {
  try {
    const customerId = req.params.id; // Customer ID is UUID string
    const referrals = await referralsStorage.getReferralsByReferrer(customerId);
    res.json(referrals as GetCustomerReferralsResponse);
  } catch (error) {
    console.error("Error fetching customer referrals:", error);
    res.status(500).json({ message: "Failed to fetch customer referrals" } as GetCustomerReferralsResponse);
  }
});

export function registerCustomersRoutes(app: Express) {
  app.use('/api/customers', router);
}

export default router;