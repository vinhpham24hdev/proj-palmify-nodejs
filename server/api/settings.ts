import { Express, Request, Response } from 'express';
import { ZodError } from 'zod';
import { settingsStorage } from '../storage/settings';
import { adminAuth, requireAuth } from '../middleware/auth';
import { activitiesStorage } from '../storage/activities';
import { 
  insertMembershipSettingsSchema,
  insertReferralSettingsSchema,
  insertSystemSettingsSchema 
} from '../../shared/schema';
// Removed centralized storage import - using dedicated storage modules

function handleZodError(error: ZodError, res: Response) {
  return res.status(400).json({
    error: 'Validation failed',
    details: error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }))
  });
}

export function registerSettingsRoutes(app: Express): void {
  // Membership Settings routes
  app.get("/api/membership-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settings = await settingsStorage.getMembershipSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching membership settings:", error);
      res.status(500).json({ message: "Failed to fetch membership settings" });
    }
  });

  app.post("/api/membership-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settingsData = insertMembershipSettingsSchema.parse(req.body);
      const settings = await settingsStorage.updateMembershipSettings(settingsData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_settings_updated",
        description: `Updated membership settings: reset type ${settingsData.resetType}`,
        entityType: "membership_settings"
      });
      
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating membership settings:", error);
      res.status(500).json({ message: "Failed to update membership settings" });
    }
  });

  // Store Settings routes
  app.get("/api/store-settings", async (req: Request, res: Response) => {
    try {
      // Return default store settings based on Settings > General configuration
      const storeSettings = {
        addressLine1: "九龍九龍灣宏開道",
        addressLine2: "13號9樓01室", 
        city: "Hong Kong",
        countryState: "Hong Kong — Kowloon",
        postcode: "0000000",
        sellingLocation: "specific",
        sellingCountries: ["Hong Kong", "United Kingdom", "United States", "Australia"],
        shippingLocation: "specific",
        shippingCountries: ["Hong Kong", "United Kingdom"],
        weightUnit: "kg",
        defaultProductCondition: "new",
        trackInventory: true,
        continueSellingWhenOutOfStock: false,
        requireShippingAddress: true
      };
      
      res.json(storeSettings);
    } catch (error) {
      console.error("Error fetching store settings:", error);
      res.status(500).json({ message: "Failed to fetch store settings" });
    }
  });

  // Reset all membership levels manually
  app.post("/api/membership-levels/reset", requireAuth, async (req: Request, res: Response) => {
    try {
      await storage.recalculateAllMembershipLevels();
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "membership_levels_reset",
        description: "Manually reset all membership levels",
        entityType: "membership_levels"
      });
      
      res.json({ message: "All membership levels have been reset successfully" });
    } catch (error) {
      console.error("Error resetting membership levels:", error);
      res.status(500).json({ message: "Failed to reset membership levels" });
    }
  });

  // Reward Points Settings routes
  app.get("/api/reward-points-settings", async (req: Request, res: Response) => {
    try {
      const settings = await settingsStorage.getRewardPointsSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching reward points settings:", error);
      res.status(500).json({ message: "Failed to fetch reward points settings" });
    }
  });

  app.post("/api/reward-points-settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const settingsData = { ...req.body };
      
      // Handle date serialization
      if (settingsData.pointsExpiryDate) {
        settingsData.pointsExpiryDate = new Date(settingsData.pointsExpiryDate).toISOString();
      }
      
      const settings = await settingsStorage.createRewardPointsSettings(settingsData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "reward_points_settings_created",
        description: "Created new reward points settings",
        entityId: settings.id,
        entityType: "reward_points_settings"
      });
      
      res.status(201).json(settings);
    } catch (error) {
      console.error("Error creating reward points settings:", error);
      res.status(500).json({ message: "Failed to create reward points settings" });
    }
  });

  // Referral Settings routes
  app.get('/api/referral-settings', adminAuth, async (req: Request, res: Response) => {
    try {
      const settings = await settingsStorage.getReferralSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching referral settings:', error);
      res.status(500).json({ error: 'Failed to fetch referral settings' });
    }
  });

  app.patch('/api/referral-settings', adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertReferralSettingsSchema.partial().parse(req.body);
      const settings = await settingsStorage.updateReferralSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error updating referral settings:', error);
      res.status(500).json({ error: 'Failed to update referral settings' });
    }
  });

  // System Settings routes
  app.get('/api/system-settings', adminAuth, async (req: Request, res: Response) => {
    try {
      const settings = await settingsStorage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching system settings:', error);
      res.status(500).json({ error: 'Failed to fetch system settings' });
    }
  });

  app.patch('/api/system-settings', adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertSystemSettingsSchema.partial().parse(req.body);
      const settings = await settingsStorage.updateSystemSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', details: error.errors });
      }
      console.error('Error updating system settings:', error);
      res.status(500).json({ error: 'Failed to update system settings' });
    }
  });
}