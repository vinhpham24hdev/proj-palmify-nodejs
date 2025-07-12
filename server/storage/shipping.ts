import { eq } from 'drizzle-orm';
import { marketShippingMethods } from '../../shared/schema';
import { db } from '../db';

export interface IShippingStorage {
  // Market Shipping Methods (new system)
  getMarketShippingMethods(): Promise<any[]>;
  getMarketShippingMethod(id: number): Promise<any | null>;
  createMarketShippingMethod(data: any): Promise<any>;
  updateMarketShippingMethod(id: number, data: any): Promise<any | null>;
  deleteMarketShippingMethod(id: number): Promise<boolean>;
}

export class DatabaseShippingStorage implements IShippingStorage {

  async getMarketShippingMethods(): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(marketShippingMethods)
        .orderBy(marketShippingMethods.id);
      return result;
    } catch (error) {
      console.error('Error fetching market shipping methods:', error);
      throw new Error('Failed to fetch market shipping methods');
    }
  }

  async getMarketShippingMethod(id: number): Promise<any | null> {
    try {
      const result = await db
        .select()
        .from(marketShippingMethods)
        .where(eq(marketShippingMethods.id, id))
        .limit(1);
      return result[0] || null;
    } catch (error) {
      console.error('Error fetching market shipping method:', error);
      return null;
    }
  }

  async createMarketShippingMethod(data: any): Promise<any> {
    try {
      const result = await db
        .insert(marketShippingMethods)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating market shipping method:', error);
      throw new Error('Failed to create market shipping method');
    }
  }

  async updateMarketShippingMethod(id: number, data: any): Promise<any | null> {
    try {
      const result = await db
        .update(marketShippingMethods)
        .set(data)
        .where(eq(marketShippingMethods.id, id))
        .returning();
      return result[0] || null;
    } catch (error) {
      console.error('Error updating market shipping method:', error);
      throw new Error('Failed to update market shipping method');
    }
  }

  async deleteMarketShippingMethod(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(marketShippingMethods)
        .where(eq(marketShippingMethods.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error deleting market shipping method:', error);
      throw new Error('Failed to delete market shipping method');
    }
  }
}

// Create singleton instance similar to other modules
let shippingStorageInstance: DatabaseShippingStorage | undefined;

export const shippingStorage = new DatabaseShippingStorage();