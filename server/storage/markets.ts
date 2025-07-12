import { db } from '../db';
import { markets, type Market, type InsertMarket } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Markets storage interface
export interface IMarketsStorage {
  getMarkets(): Promise<Market[]>;
  getMarket(id: number): Promise<Market | null>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: number, market: Partial<InsertMarket>): Promise<Market>;
  deleteMarket(id: number): Promise<void>;
}

// Database implementation for markets storage
export class DatabaseMarketsStorage implements IMarketsStorage {
  async getMarkets(): Promise<Market[]> {
    return await db.select().from(markets);
  }

  async getMarket(id: number): Promise<Market | null> {
    const [market] = await db.select().from(markets).where(eq(markets.id, id));
    return market || null;
  }

  async createMarket(marketData: InsertMarket): Promise<Market> {
    const [market] = await db.insert(markets).values(marketData).returning();
    return market;
  }

  async updateMarket(id: number, marketData: Partial<InsertMarket>): Promise<Market> {
    const [market] = await db
      .update(markets)
      .set(marketData)
      .where(eq(markets.id, id))
      .returning();
    return market;
  }

  async deleteMarket(id: number): Promise<void> {
    await db.delete(markets).where(eq(markets.id, id));
  }
}

// Create markets storage singleton
export const marketsStorage = new DatabaseMarketsStorage();