import { db } from '../db';
import { fcmTokens, FcmToken, InsertFcmToken } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { FcmTokenModel } from '../../types/notifications';

export interface INotificationsStorage {
  // FCM Token management
  getFcmTokensByUserId(userId: string): Promise<FcmTokenModel[]>;
  getFcmToken(id: number): Promise<FcmTokenModel | null>;
  getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmTokenModel | null>;
  createFcmToken(token: InsertFcmToken): Promise<FcmTokenModel>;
  updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmTokenModel | null>;
  deleteFcmToken(id: number): Promise<boolean>;
  deleteFcmTokenByToken(token: string): Promise<boolean>;
  updateFcmTokenLastUsed(token: string): Promise<boolean>;
}

export class DatabaseNotificationsStorage implements INotificationsStorage {
  async getFcmTokensByUserId(userId: string): Promise<FcmTokenModel[]> {
    const tokens = await db.select().from(fcmTokens).where(eq(fcmTokens.userId, userId));
    return tokens as FcmTokenModel[];
  }

  async getFcmToken(id: number): Promise<FcmTokenModel | null> {
    const [token] = await db.select().from(fcmTokens).where(eq(fcmTokens.id, id));
    return (token || null) as FcmTokenModel | null;
  }

  async getFcmTokenByDeviceId(userId: string, deviceId: string): Promise<FcmTokenModel | null> {
    const [token] = await db
      .select()
      .from(fcmTokens)
      .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.deviceId, deviceId)));
    return (token || null) as FcmTokenModel | null;
  }

  async createFcmToken(tokenData: InsertFcmToken): Promise<FcmTokenModel> {
    // Check if token already exists for this device
    const existingToken = await this.getFcmTokenByDeviceId(tokenData.userId, tokenData.deviceId || '');
    
    if (existingToken) {
      // Update existing token
      const [updated] = await db
        .update(fcmTokens)
        .set({
          ...tokenData,
          isActive: true,
          lastUsed: new Date()
        })
        .where(eq(fcmTokens.id, existingToken.id))
        .returning();
      return updated as FcmTokenModel;
    } else {
      // Create new token
      const [token] = await db.insert(fcmTokens).values({
        ...tokenData,
        createdAt: new Date(),
        lastUsed: new Date()
      }).returning();
      return token as FcmTokenModel;
    }
  }

  async updateFcmToken(id: number, tokenData: Partial<InsertFcmToken>): Promise<FcmTokenModel | null> {
    const [token] = await db
      .update(fcmTokens)
      .set(tokenData)
      .where(eq(fcmTokens.id, id))
      .returning();
    return (token || null) as FcmTokenModel | null;
  }

  async deleteFcmToken(id: number): Promise<boolean> {
    const result = await db.delete(fcmTokens).where(eq(fcmTokens.id, id));
    return result.rowCount > 0;
  }

  async deleteFcmTokenByToken(token: string): Promise<boolean> {
    const result = await db.delete(fcmTokens).where(eq(fcmTokens.token, token));
    return result.rowCount > 0;
  }

  async updateFcmTokenLastUsed(token: string): Promise<boolean> {
    const result = await db
      .update(fcmTokens)
      .set({ lastUsed: new Date() })
      .where(eq(fcmTokens.token, token));
    return result.rowCount > 0;
  }
}

// Singleton instance
export const notificationsStorage = new DatabaseNotificationsStorage();