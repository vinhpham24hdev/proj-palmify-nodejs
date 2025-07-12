import { db } from '../db';
import { markets, marketShippingMethods, type Market, type InsertMarket, type MarketShippingMethod, type InsertMarketShippingMethod } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Markets storage interface
export interface IMarketsStorage {
  getMarkets(): Promise<Market[]>;
  getMarket(id: number): Promise<Market | null>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: number, market: Partial<InsertMarket>): Promise<Market>;
  deleteMarket(id: number): Promise<void>;
  
  // Market Shipping Methods
  getMarketShippingMethods(marketId?: number): Promise<MarketShippingMethod[]>;
  getShippingMethod(id: number): Promise<MarketShippingMethod | undefined>;
  createMarketShippingMethod(methodData: InsertMarketShippingMethod): Promise<MarketShippingMethod>;
  updateMarketShippingMethod(id: number, methodData: Partial<InsertMarketShippingMethod>): Promise<MarketShippingMethod | undefined>;
  deleteMarketShippingMethod(id: number): Promise<boolean>;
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

  // Market Shipping Methods implementation
  async getMarketShippingMethods(marketId?: number): Promise<MarketShippingMethod[]> {
    if (marketId) {
      return await db.select().from(marketShippingMethods).where(eq(marketShippingMethods.marketId, marketId));
    }
    return await db.select().from(marketShippingMethods);
  }

  async getShippingMethod(id: number): Promise<MarketShippingMethod | undefined> {
    const [method] = await db.select().from(marketShippingMethods).where(eq(marketShippingMethods.id, id));
    return method || undefined;
  }

  async createMarketShippingMethod(methodData: InsertMarketShippingMethod): Promise<MarketShippingMethod> {
    const [method] = await db.insert(marketShippingMethods).values(methodData).returning();
    return method;
  }

  async updateMarketShippingMethod(id: number, methodData: Partial<InsertMarketShippingMethod>): Promise<MarketShippingMethod | undefined> {
    const [method] = await db
      .update(marketShippingMethods)
      .set(methodData)
      .where(eq(marketShippingMethods.id, id))
      .returning();
    return method || undefined;
  }

  async deleteMarketShippingMethod(id: number): Promise<boolean> {
    const result = await db.delete(marketShippingMethods).where(eq(marketShippingMethods.id, id));
    return result.rowCount > 0;
  }
}

// Create markets storage singleton
export const marketsStorage = new DatabaseMarketsStorage();