import { eq } from 'drizzle-orm';
import { shippingMethods } from '../../shared/schema';
import { db } from '../db';

export interface IShippingStorage {
  // Shipping Methods
  getShippingMethods(): Promise<any[]>;
  getShippingMethod(id: number): Promise<any | null>;
  createShippingMethod(data: any): Promise<any>;
  updateShippingMethod(id: number, data: any): Promise<any | null>;
  deleteShippingMethod(id: number): Promise<boolean>;
}

export class DatabaseShippingStorage implements IShippingStorage {

  async getShippingMethods(): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(shippingMethods)
        .orderBy(shippingMethods.id);
      return result;
    } catch (error) {
      console.error('Error fetching shipping methods:', error);
      throw new Error('Failed to fetch shipping methods');
    }
  }

  async getShippingMethod(id: number): Promise<any | null> {
    try {
      const result = await db
        .select()
        .from(shippingMethods)
        .where(eq(shippingMethods.id, id))
        .limit(1);
      return result[0] || null;
    } catch (error) {
      console.error('Error fetching shipping method:', error);
      return null;
    }
  }

  async createShippingMethod(data: any): Promise<any> {
    try {
      const result = await db
        .insert(shippingMethods)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating shipping method:', error);
      throw new Error('Failed to create shipping method');
    }
  }

  async updateShippingMethod(id: number, data: any): Promise<any | null> {
    try {
      const result = await db
        .update(shippingMethods)
        .set(data)
        .where(eq(shippingMethods.id, id))
        .returning();
      return result[0] || null;
    } catch (error) {
      console.error('Error updating shipping method:', error);
      throw new Error('Failed to update shipping method');
    }
  }

  async deleteShippingMethod(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(shippingMethods)
        .where(eq(shippingMethods.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error deleting shipping method:', error);
      throw new Error('Failed to delete shipping method');
    }
  }
}

// Create singleton instance similar to other modules
let shippingStorageInstance: DatabaseShippingStorage | undefined;

export const shippingStorage = new DatabaseShippingStorage();