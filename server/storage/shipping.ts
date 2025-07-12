import { and, eq, sql } from 'drizzle-orm';
import { shippingZones, shippingRegions, shippingMethods } from '../../shared/schema';
import { db } from '../db';

export interface IShippingStorage {
  // Shipping Methods
  getShippingMethods(): Promise<any[]>;
  getShippingMethod(id: number): Promise<any | null>;
  createShippingMethod(data: any): Promise<any>;
  updateShippingMethod(id: number, data: any): Promise<any | null>;
  deleteShippingMethod(id: number): Promise<boolean>;

  // Shipping Zones
  getShippingZones(): Promise<any[]>;
  getShippingZone(id: number): Promise<any | null>;
  createShippingZone(data: any): Promise<any>;
  updateShippingZone(id: number, data: any): Promise<any | null>;
  deleteShippingZone(id: number): Promise<boolean>;

  // Shipping Regions
  getShippingRegions(zoneId?: number): Promise<any[]>;
  getShippingRegion(id: number): Promise<any | null>;
  createShippingRegion(data: any): Promise<any>;
  updateShippingRegion(id: number, data: any): Promise<any | null>;
  deleteShippingRegion(id: number): Promise<boolean>;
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

  async getShippingZones(): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(shippingZones)
        .orderBy(shippingZones.id);
      return result;
    } catch (error) {
      console.error('Error fetching shipping zones:', error);
      throw new Error('Failed to fetch shipping zones');
    }
  }

  async getShippingZone(id: number): Promise<any | null> {
    try {
      const result = await db
        .select()
        .from(shippingZones)
        .where(eq(shippingZones.id, id))
        .limit(1);
      return result[0] || null;
    } catch (error) {
      console.error('Error fetching shipping zone:', error);
      throw new Error('Failed to fetch shipping zone');
    }
  }

  async createShippingZone(data: any): Promise<any> {
    try {
      const result = await db
        .insert(shippingZones)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating shipping zone:', error);
      throw new Error('Failed to create shipping zone');
    }
  }

  async updateShippingZone(id: number, data: any): Promise<any | null> {
    try {
      const result = await db
        .update(shippingZones)
        .set(data)
        .where(eq(shippingZones.id, id))
        .returning();
      return result[0] || null;
    } catch (error) {
      console.error('Error updating shipping zone:', error);
      throw new Error('Failed to update shipping zone');
    }
  }

  async deleteShippingZone(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(shippingZones)
        .where(eq(shippingZones.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error deleting shipping zone:', error);
      throw new Error('Failed to delete shipping zone');
    }
  }

  async getShippingRegions(zoneId?: number): Promise<any[]> {
    try {
      let query = db
        .select()
        .from(shippingRegions);
      
      if (zoneId !== undefined) {
        query = query.where(eq(shippingRegions.zoneId, zoneId));
      }
      
      const result = await query.orderBy(shippingRegions.id);
      return result;
    } catch (error) {
      console.error('Error fetching shipping regions:', error);
      throw new Error('Failed to fetch shipping regions');
    }
  }

  async getShippingRegion(id: number): Promise<any | null> {
    try {
      const result = await db
        .select()
        .from(shippingRegions)
        .where(eq(shippingRegions.id, id))
        .limit(1);
      return result[0] || null;
    } catch (error) {
      console.error('Error fetching shipping region:', error);
      throw new Error('Failed to fetch shipping region');
    }
  }

  async createShippingRegion(data: any): Promise<any> {
    try {
      const result = await db
        .insert(shippingRegions)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating shipping region:', error);
      throw new Error('Failed to create shipping region');
    }
  }

  async updateShippingRegion(id: number, data: any): Promise<any | null> {
    try {
      const result = await db
        .update(shippingRegions)
        .set(data)
        .where(eq(shippingRegions.id, id))
        .returning();
      return result[0] || null;
    } catch (error) {
      console.error('Error updating shipping region:', error);
      throw new Error('Failed to update shipping region');
    }
  }

  async deleteShippingRegion(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(shippingRegions)
        .where(eq(shippingRegions.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error deleting shipping region:', error);
      throw new Error('Failed to delete shipping region');
    }
  }
}

// Create singleton instance similar to other modules
let shippingStorageInstance: DatabaseShippingStorage | undefined;

export const shippingStorage = new DatabaseShippingStorage();