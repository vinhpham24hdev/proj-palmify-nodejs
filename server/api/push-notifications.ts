import { Request, Response } from 'express';
import { db } from "../db";
import { pushNotifications } from "@shared/schema";
import { eq } from "drizzle-orm";
import { adminAuth } from '../middleware/auth';
import { insertPushNotificationSchema } from '../../shared/schema';
import { ZodError } from 'zod';

export function registerPushNotificationsRoutes(app: any) {
  
  // Get all push notifications (admin only)
  app.get("/api/push-notifications", adminAuth, async (req: Request, res: Response) => {
    try {
      const notifications = await db.select().from(pushNotifications);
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
      const [notification] = await db.insert(pushNotifications).values(validatedData).returning();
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
      
      const notification = await db.select().from(pushNotifications).where(eq(pushNotifications.id, id)).limit(1);
      if (notification.length === 0) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      
      res.json(notification[0]);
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
      const [notification] = await db.update(pushNotifications).set(validatedData).where(eq(pushNotifications.id, id)).returning();
      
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
      
      const result = await db.delete(pushNotifications).where(eq(pushNotifications.id, id));
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Push notification not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting push notification:", error);
      res.status(500).json({ error: "Failed to delete push notification" });
    }
  });
}