import { Request, Response } from 'express';
// Removed centralized storage import - using direct database calls
import { adminAuth } from '../middleware/auth';
import { insertPushNotificationSchema } from '../../shared/schema';
import { ZodError } from 'zod';

export function registerPushNotificationsRoutes(app: any) {
  
  // Get all push notifications (admin only)
  app.get("/api/push-notifications", adminAuth, async (req: Request, res: Response) => {
    try {
      const notifications = await storage.getPushNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching push notifications:", error);
      res.status(500).json({ error: "Failed to fetch push notifications" });
    }
  });

  // Create new push notification (admin only)
  app.post("/api/push-notifications", adminAuth, async (req: Request, res: Response) => {
    try {
      const validatedData = insertPushNotificationSchema.parse(req.body);
      const notification = await storage.createPushNotification(validatedData);
      res.status(201).json(notification);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: "Validation failed", details: error.errors });
      }
      console.error("Error creating push notification:", error);
      res.status(500).json({ error: "Failed to create push notification" });
    }
  });

  // Get single push notification (admin only)
  app.get("/api/push-notifications/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid notification ID" });
      }
      
      const notification = await storage.getPushNotification(id);
      if (!notification) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      
      res.json(notification);
    } catch (error) {
      console.error("Error fetching push notification:", error);
      res.status(500).json({ error: "Failed to fetch push notification" });
    }
  });

  // Update push notification (admin only)
  app.put("/api/push-notifications/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid notification ID" });
      }
      
      const validatedData = insertPushNotificationSchema.parse(req.body);
      const notification = await storage.updatePushNotification(id, validatedData);
      
      if (!notification) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      
      res.json(notification);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: "Validation failed", details: error.errors });
      }
      console.error("Error updating push notification:", error);
      res.status(500).json({ error: "Failed to update push notification" });
    }
  });

  // Delete push notification (admin only)
  app.delete("/api/push-notifications/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid notification ID" });
      }
      
      const success = await storage.deletePushNotification(id);
      if (!success) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting push notification:", error);
      res.status(500).json({ error: "Failed to delete push notification" });
    }
  });
}