import { Express, Request, Response } from 'express';
import { ZodError } from 'zod';
import { insertReferralCodeSchema, insertReferralSchema } from '@shared/schema';
import { referralsStorage } from '../storage/referrals';
import { adminAuth, customerAuth, AuthenticatedRequest } from '../middleware/auth';

export function registerReferralsRoutes(app: Express) {
  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      error: "Validation failed", 
      details: err.errors 
    });
  };

  // ===============================
  // REFERRAL CODES API ENDPOINTS
  // ===============================

  // Admin - Get all referral codes
  app.get("/api/referral-codes", adminAuth, async (req: Request, res: Response) => {
    try {
      const codes = await referralsStorage.getReferralCodes();
      res.json(codes);
    } catch (error) {
      console.error("Error fetching referral codes:", error);
      res.status(500).json({ error: "Failed to fetch referral codes" });
    }
  });

  // Admin - Get referral code by ID
  app.get("/api/referral-codes/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid referral code ID" });
      }
      
      const code = await referralsStorage.getReferralCode(id);
      if (!code) {
        return res.status(404).json({ error: "Referral code not found" });
      }
      
      res.json(code);
    } catch (error) {
      console.error("Error fetching referral code:", error);
      res.status(500).json({ error: "Failed to fetch referral code" });
    }
  });

  // Admin - Create referral code
  app.post("/api/referral-codes", adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertReferralCodeSchema.parse(req.body);
      const code = await referralsStorage.createReferralCode(validatedData);
      res.status(201).json(code);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating referral code:", error);
      res.status(500).json({ error: "Failed to create referral code" });
    }
  });

  // Admin - Update referral code
  app.patch("/api/referral-codes/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid referral code ID" });
      }
      
      const validatedData = insertReferralCodeSchema.partial().parse(req.body);
      const code = await referralsStorage.updateReferralCode(id, validatedData);
      
      if (!code) {
        return res.status(404).json({ error: "Referral code not found" });
      }
      
      res.json(code);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating referral code:", error);
      res.status(500).json({ error: "Failed to update referral code" });
    }
  });

  // Admin - Delete referral code
  app.delete("/api/referral-codes/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid referral code ID" });
      }
      
      const success = await referralsStorage.deleteReferralCode(id);
      if (!success) {
        return res.status(404).json({ error: "Referral code not found" });
      }
      
      res.json({ message: "Referral code deleted successfully" });
    } catch (error) {
      console.error("Error deleting referral code:", error);
      res.status(500).json({ error: "Failed to delete referral code" });
    }
  });

  // Customer - Get my referral code
  app.get("/api/shop/referral-code", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customer = req.user!;
      let code = await referralsStorage.getReferralCodeByCustomer(customer.id);
      
      if (!code) {
        // Generate a referral code for the customer if they don't have one
        const generatedCode = await referralsStorage.generateReferralCode(customer.id);
        code = await referralsStorage.getReferralCodeByCode(generatedCode);
      }
      
      res.json(code);
    } catch (error) {
      console.error("Error fetching customer referral code:", error);
      res.status(500).json({ error: "Failed to fetch referral code" });
    }
  });

  // Validate referral code (public endpoint for registration)
  app.get("/api/referral-codes/validate/:code", async (req: Request, res: Response) => {
    try {
      const { code } = req.params;
      const referralCode = await referralsStorage.getReferralCodeByCode(code);
      
      if (!referralCode || !referralCode.isActive) {
        return res.status(404).json({ error: "Invalid or inactive referral code" });
      }
      
      res.json({ 
        valid: true, 
        code: referralCode.code,
        customerId: referralCode.customerId
      });
    } catch (error) {
      console.error("Error validating referral code:", error);
      res.status(500).json({ error: "Failed to validate referral code" });
    }
  });

  // ===============================
  // REFERRALS API ENDPOINTS
  // ===============================

  // Admin - Get all referrals
  app.get("/api/referrals", adminAuth, async (req: Request, res: Response) => {
    try {
      const referrals = await referralsStorage.getReferrals();
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching referrals:", error);
      res.status(500).json({ error: "Failed to fetch referrals" });
    }
  });

  // Admin - Get all referrals with customer details for admin panel
  app.get("/api/referrals/details", adminAuth, async (req: Request, res: Response) => {
    try {
      const referrals = await referralsStorage.getReferralsWithDetails();
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching referrals with details:", error);
      res.status(500).json({ error: "Failed to fetch referrals with details" });
    }
  });

  // Customer - Get my referrals (people I referred)
  app.get("/api/shop/referrals", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customer = req.user!;
      const referrals = await referralsStorage.getReferralsByReferrer(customer.id);
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching customer referrals:", error);
      res.status(500).json({ error: "Failed to fetch referrals" });
    }
  });

  // Admin - Create referral (when someone registers with a code)
  app.post("/api/referrals", async (req: Request, res: Response) => {
    try {
      const validatedData = insertReferralSchema.parse(req.body);
      const referral = await referralsStorage.createReferral(validatedData);
      
      // Update referral code usage count
      const referralCode = await referralsStorage.getReferralCodeByCustomer(validatedData.referrerId);
      if (referralCode) {
        await referralsStorage.updateReferralCode(referralCode.id, {
          usageCount: referralCode.usageCount + 1
        });
      }
      
      res.status(201).json(referral);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating referral:", error);
      res.status(500).json({ error: "Failed to create referral" });
    }
  });
}