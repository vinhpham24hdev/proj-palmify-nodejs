import type { Express, Request, Response } from "express";
import { notificationsStorage } from '../storage/notifications';
import { requireAuth, customerAuth } from '../middleware/auth';

export function registerNotificationsRoutes(app: Express) {
  // GET /api/fcm-tokens - Get all FCM tokens for authenticated user
  app.get("/api/fcm-tokens", requireAuth, async (req: any, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const tokens = await notificationsStorage.getFcmTokensByUserId(userId);
      res.json(tokens);
    } catch (error) {
      console.error("Error getting FCM tokens:", error);
      res.status(500).json({ error: "Failed to get FCM tokens" });
    }
  });

  // POST /api/fcm-token/register - Register/Update FCM token for device
  // Also handle /api/api/fcm-token/register for mobile app compatibility (duplicate /api/ prefix)
  const fcmRegisterHandler = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { fcmToken, deviceId, deviceType = 'android', appVersion = '1.0.0' } = req.body;

      if (!fcmToken || !deviceId) {
        return res.status(400).json({ 
          success: false, 
          error: 'FCM token and device ID are required' 
        });
      }

      // Check if this device already has a token registered
      const existingToken = await notificationsStorage.getFcmTokenByDeviceId(userId, deviceId);
      
      if (existingToken) {
        // Update existing token for this device
        const updatedToken = await notificationsStorage.updateFcmToken(existingToken.id, {
          token: fcmToken,
          deviceType,
          appVersion,
          isActive: true,
          lastUsed: new Date()
        });
        res.json({ 
          success: true, 
          message: 'FCM token updated for device',
          token: updatedToken 
        });
      } else {
        // Create new token for this device
        const tokenData = {
          userId,
          token: fcmToken,
          deviceType,
          deviceId,
          appVersion,
          isActive: true,
          lastUsed: new Date()
        };

        const newToken = await notificationsStorage.createFcmToken(tokenData);
        res.json({ 
          success: true, 
          message: 'FCM token registered for device',
          token: newToken 
        });
      }
    } catch (error) {
      console.error('Error registering FCM token:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to register FCM token' 
      });
    }
  };

  // Register both endpoints for mobile app compatibility
  app.post('/api/fcm-token/register', customerAuth, fcmRegisterHandler);
  app.post('/api/api/fcm-token/register', customerAuth, fcmRegisterHandler);

  // GET /api/fcm-tokens/:id - Get specific FCM token
  app.get("/api/fcm-tokens/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const token = await notificationsStorage.getFcmToken(id);
      
      if (!token) {
        return res.status(404).json({ error: "FCM token not found" });
      }
      
      res.json(token);
    } catch (error) {
      console.error("Error fetching FCM token:", error);
      res.status(500).json({ error: "Failed to fetch FCM token" });
    }
  });

  // DELETE /api/fcm-tokens/:id - Delete FCM token
  app.delete("/api/fcm-tokens/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await notificationsStorage.deleteFcmToken(id);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting FCM token:", error);
      res.status(500).json({ error: "Failed to delete FCM token" });
    }
  });

  // DELETE /api/fcm-token/by-token - Delete FCM token by token value
  app.delete("/api/fcm-token/by-token", requireAuth, async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ error: "Token value is required" });
      }
      
      const success = await notificationsStorage.deleteFcmTokenByToken(token);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting FCM token:", error);
      res.status(500).json({ error: "Failed to delete FCM token" });
    }
  });

  // PATCH /api/fcm-token/:id/last-used - Update last used timestamp
  app.patch("/api/fcm-token/:id/last-used", requireAuth, async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ error: "Token value is required" });
      }
      
      const success = await notificationsStorage.updateFcmTokenLastUsed(token);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" });
      }
      
      res.json({ success: true, message: "Last used timestamp updated" });
    } catch (error) {
      console.error("Error updating FCM token:", error);
      res.status(500).json({ error: "Failed to update FCM token" });
    }
  });
}