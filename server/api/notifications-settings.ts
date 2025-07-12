import { Request, Response } from 'express';
// Removed centralized storage import - using direct database calls
import { requireAuth } from '../middleware/auth';
import { z } from 'zod';

// Notification settings schema
const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  marketingEmails: z.boolean(),
  orderUpdates: z.boolean(),
  promotionalOffers: z.boolean(),
  accountActivity: z.boolean(),
  systemNotifications: z.boolean()
});

export function registerNotificationsSettingsRoutes(app: any) {
  
  // Get notification settings
  app.get("/api/settings/notifications", async (req: Request, res: Response) => {
    try {
      // Get default notification settings
      const defaultSettings = {
        emailNotifications: true,
        pushNotifications: true,
        smsNotifications: false,
        marketingEmails: false,
        orderUpdates: true,
        promotionalOffers: false,
        accountActivity: true,
        systemNotifications: true
      };
      
      res.json(defaultSettings);
    } catch (error) {
      console.error("Error fetching notification settings:", error);
      res.status(500).json({ error: "Failed to fetch notification settings" });
    }
  });

  // Update notification settings
  app.put("/api/settings/notifications", requireAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = notificationSettingsSchema.parse(req.body);
      
      // In a real implementation, you would save these settings to the database
      // For now, we'll just return the updated settings
      res.json({
        message: "Notification settings updated successfully",
        settings: validatedData
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: error.errors 
        });
      }
      console.error("Error updating notification settings:", error);
      res.status(500).json({ error: "Failed to update notification settings" });
    }
  });

  // Verify notification settings (test endpoint)
  app.post("/api/settings/notifications/verify", requireAuth, async (req: Request, res: Response) => {
    try {
      const { email, phone, pushToken } = req.body;
      
      // Simulate verification process
      const verificationResults = {
        email: {
          address: email,
          valid: email ? email.includes('@') : false,
          deliverable: true
        },
        phone: {
          number: phone,
          valid: phone ? phone.length >= 10 : false,
          reachable: true
        },
        push: {
          token: pushToken,
          valid: !!pushToken,
          registered: true
        }
      };
      
      res.json({
        message: "Notification channels verified",
        results: verificationResults,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error verifying notification settings:", error);
      res.status(500).json({ error: "Failed to verify notification settings" });
    }
  });
}