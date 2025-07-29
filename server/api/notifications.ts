import { Response, Express } from 'express';
import { requireAuth, customerAuth, AuthenticatedRequest } from '../middleware/auth';
import { notificationsStorage } from '../storage/notifications';
import { ZodError } from 'zod';
import {
  // Express parameter types
  GetFcmTokensParams,
  GetFcmTokensResponse,
  GetFcmTokensRequestBody,
  GetFcmTokensQuery,
  PostFcmTokenRegisterParams,
  PostFcmTokenRegisterRequestBody,
  PostFcmTokenRegisterQuery,
  RegisterFcmTokenResponse,
  GetFcmTokenParams,
  GetFcmTokenResponse,
  GetFcmTokenRequestBody,
  GetFcmTokenQuery,
  DeleteFcmTokenParams,
  DeleteFcmTokenResponse,
  DeleteFcmTokenRequestBody,
  DeleteFcmTokenQuery,
  DeleteFcmTokenByTokenParams,
  DeleteFcmTokenByTokenResponse,
  DeleteFcmTokenByTokenRequestBody,
  DeleteFcmTokenByTokenQuery,
  PatchFcmTokenLastUsedParams,
  PatchFcmTokenLastUsedResponse,
  PatchFcmTokenLastUsedRequestBody,
  PatchFcmTokenLastUsedQuery
} from '../../types/notifications';

function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
  res.status(400).json({ 
    error: 'Validation failed', 
    details: errorMessages 
  });
}

export function registerNotificationsRoutes(app: Express): void {
  // GET /api/fcm-tokens - Get all FCM tokens for authenticated user
  app.get<GetFcmTokensParams, GetFcmTokensResponse, GetFcmTokensRequestBody, GetFcmTokensQuery>("/api/fcm-tokens", requireAuth, async (req: AuthenticatedRequest<GetFcmTokensParams, GetFcmTokensResponse, GetFcmTokensRequestBody, GetFcmTokensQuery>, res: Response<GetFcmTokensResponse>) => {
    try {
      const userId = req.user!.id;
      
      const tokens = await notificationsStorage.getFcmTokensByUserId(userId);
      res.json(tokens as GetFcmTokensResponse);
    } catch (error) {
      console.error("Error getting FCM tokens:", error);
      res.status(500).json({ error: "Failed to get FCM tokens" } as GetFcmTokensResponse);
    }
  });

  // POST /api/fcm-token/register - Register/Update FCM token for device
  // Also handle /api/api/fcm-token/register for mobile app compatibility (duplicate /api/ prefix)
  const fcmRegisterHandler = async (req: AuthenticatedRequest<PostFcmTokenRegisterParams, RegisterFcmTokenResponse, PostFcmTokenRegisterRequestBody, PostFcmTokenRegisterQuery>, res: Response<RegisterFcmTokenResponse>) => {
    try {
      const userId = req.user!.id;
      const { fcmToken, deviceId, deviceType = 'android' as const, appVersion = '1.0.0' } = req.body;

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
          deviceType: deviceType as "android" | "ios" | "web",
          appVersion,
          isActive: true
        });
        res.json({ 
          success: true, 
          message: 'FCM token updated for device',
          token: updatedToken! 
        } as RegisterFcmTokenResponse);
      } else {
        // Create new token for this device
        const tokenData = {
          userId,
          token: fcmToken,
          deviceType: deviceType as "android" | "ios" | "web",
          deviceId,
          appVersion,
          isActive: true
        };

        const newToken = await notificationsStorage.createFcmToken(tokenData);
        res.json({ 
          success: true, 
          message: 'FCM token registered for device',
          token: newToken 
        } as RegisterFcmTokenResponse);
      }
    } catch (error) {
      console.error('Error registering FCM token:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to register FCM token' 
      } as RegisterFcmTokenResponse);
    }
  };

  // Register both endpoints for mobile app compatibility
  app.post<PostFcmTokenRegisterParams, RegisterFcmTokenResponse, PostFcmTokenRegisterRequestBody, PostFcmTokenRegisterQuery>('/api/fcm-token/register', customerAuth, fcmRegisterHandler);
  app.post<PostFcmTokenRegisterParams, RegisterFcmTokenResponse, PostFcmTokenRegisterRequestBody, PostFcmTokenRegisterQuery>('/api/api/fcm-token/register', customerAuth, fcmRegisterHandler);

  // GET /api/fcm-tokens/:id - Get specific FCM token
  app.get<GetFcmTokenParams, GetFcmTokenResponse, GetFcmTokenRequestBody, GetFcmTokenQuery>("/api/fcm-tokens/:id", requireAuth, async (req: AuthenticatedRequest<GetFcmTokenParams, GetFcmTokenResponse, GetFcmTokenRequestBody, GetFcmTokenQuery>, res: Response<GetFcmTokenResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const token = await notificationsStorage.getFcmToken(id);
      
      if (!token) {
        return res.status(404).json({ error: "FCM token not found" } as GetFcmTokenResponse);
      }
      
      res.json(token as GetFcmTokenResponse);
    } catch (error) {
      console.error("Error fetching FCM token:", error);
      res.status(500).json({ error: "Failed to fetch FCM token" } as GetFcmTokenResponse);
    }
  });

  // DELETE /api/fcm-tokens/:id - Delete FCM token
  app.delete<DeleteFcmTokenParams, DeleteFcmTokenResponse, DeleteFcmTokenRequestBody, DeleteFcmTokenQuery>("/api/fcm-tokens/:id", requireAuth, async (req: AuthenticatedRequest<DeleteFcmTokenParams, DeleteFcmTokenResponse, DeleteFcmTokenRequestBody, DeleteFcmTokenQuery>, res: Response<DeleteFcmTokenResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const success = await notificationsStorage.deleteFcmToken(id);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" } as DeleteFcmTokenResponse);
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting FCM token:", error);
      res.status(500).json({ error: "Failed to delete FCM token" } as DeleteFcmTokenResponse);
    }
  });

  // DELETE /api/fcm-token/by-token - Delete FCM token by token value
  app.delete<DeleteFcmTokenByTokenParams, DeleteFcmTokenByTokenResponse, DeleteFcmTokenByTokenRequestBody, DeleteFcmTokenByTokenQuery>("/api/fcm-token/by-token", requireAuth, async (req: AuthenticatedRequest<DeleteFcmTokenByTokenParams, DeleteFcmTokenByTokenResponse, DeleteFcmTokenByTokenRequestBody, DeleteFcmTokenByTokenQuery>, res: Response<DeleteFcmTokenByTokenResponse>) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ error: "Token value is required" } as DeleteFcmTokenByTokenResponse);
      }
      
      const success = await notificationsStorage.deleteFcmTokenByToken(token);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" } as DeleteFcmTokenByTokenResponse);
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting FCM token:", error);
      res.status(500).json({ error: "Failed to delete FCM token" } as DeleteFcmTokenByTokenResponse);
    }
  });

  // PATCH /api/fcm-token/:id/last-used - Update last used timestamp
  app.patch<PatchFcmTokenLastUsedParams, PatchFcmTokenLastUsedResponse, PatchFcmTokenLastUsedRequestBody, PatchFcmTokenLastUsedQuery>("/api/fcm-token/:id/last-used", requireAuth, async (req: AuthenticatedRequest<PatchFcmTokenLastUsedParams, PatchFcmTokenLastUsedResponse, PatchFcmTokenLastUsedRequestBody, PatchFcmTokenLastUsedQuery>, res: Response<PatchFcmTokenLastUsedResponse>) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ error: "Token value is required" } as PatchFcmTokenLastUsedResponse);
      }
      
      const success = await notificationsStorage.updateFcmTokenLastUsed(token);
      
      if (!success) {
        return res.status(404).json({ error: "FCM token not found" } as PatchFcmTokenLastUsedResponse);
      }
      
      res.json({ success: true, message: "Last used timestamp updated" } as PatchFcmTokenLastUsedResponse);
    } catch (error) {
      console.error("Error updating FCM token:", error);
      res.status(500).json({ error: "Failed to update FCM token" } as PatchFcmTokenLastUsedResponse);
    }
  });
}