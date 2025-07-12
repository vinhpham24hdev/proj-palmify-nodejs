import { db } from '../db';
import { activities, type Activity, type InsertActivity } from '@shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';

// Activities storage interface
export interface IActivitiesStorage {
  getActivities(options?: {
    page?: number;
    limit?: number;
    type?: string;
    userId?: string;
  }): Promise<Activity[]>;
  getActivity(id: number): Promise<Activity | null>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  deleteActivity(id: number): Promise<boolean>;
  getActivitiesByUser(userId: string, options?: { page?: number; limit?: number }): Promise<Activity[]>;
  getActivitiesByType(type: string, options?: { page?: number; limit?: number }): Promise<Activity[]>;
}

// Database implementation of activities storage
export class DatabaseActivitiesStorage implements IActivitiesStorage {
  async getActivities(options: {
    page?: number;
    limit?: number;
    type?: string;
    userId?: string;
  } = {}): Promise<Activity[]> {
    const { page = 1, limit = 20, type, userId } = options;
    const offset = (page - 1) * limit;

    let query = db.select().from(activities);

    // Add filters
    const conditions = [];
    if (type) {
      conditions.push(eq(activities.type, type));
    }
    if (userId) {
      conditions.push(eq(activities.userId, userId));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Add ordering and pagination
    return await query
      .orderBy(desc(activities.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getActivity(id: number): Promise<Activity | null> {
    const [activity] = await db.select().from(activities).where(eq(activities.id, id));
    return activity || null;
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values({
      ...activityData,
      createdAt: new Date()
    }).returning();
    return activity;
  }

  async deleteActivity(id: number): Promise<boolean> {
    const result = await db.delete(activities).where(eq(activities.id, id));
    return result.rowCount > 0;
  }

  async getActivitiesByUser(userId: string, options: { page?: number; limit?: number } = {}): Promise<Activity[]> {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    return await db.select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getActivitiesByType(type: string, options: { page?: number; limit?: number } = {}): Promise<Activity[]> {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    return await db.select()
      .from(activities)
      .where(eq(activities.type, type))
      .orderBy(desc(activities.createdAt))
      .limit(limit)
      .offset(offset);
  }
}

// Export singleton instance
export const activitiesStorage = new DatabaseActivitiesStorage();