import { eq } from "drizzle-orm";
import { db } from "../db";
import { promoBanners, type PromoBanner, type InsertPromoBanner } from "@shared/schema";

export interface IPromoBannersStorage {
  getPromoBanners(): Promise<PromoBanner[]>;
  getPromoBanner(id: number): Promise<PromoBanner | undefined>;
  createPromoBanner(bannerData: InsertPromoBanner): Promise<PromoBanner>;
  updatePromoBanner(id: number, bannerData: Partial<InsertPromoBanner>): Promise<PromoBanner | undefined>;
  deletePromoBanner(id: number): Promise<boolean>;
}

export class DatabasePromoBannersStorage implements IPromoBannersStorage {
  async getPromoBanners(): Promise<PromoBanner[]> {
    return await db.select().from(promoBanners).orderBy(promoBanners.sortOrder, promoBanners.createdAt);
  }

  async getPromoBanner(id: number): Promise<PromoBanner | undefined> {
    const [banner] = await db.select().from(promoBanners).where(eq(promoBanners.id, id));
    return banner || undefined;
  }

  async createPromoBanner(bannerData: InsertPromoBanner): Promise<PromoBanner> {
    const [banner] = await db.insert(promoBanners).values(bannerData).returning();
    return banner;
  }

  async updatePromoBanner(id: number, bannerData: Partial<InsertPromoBanner>): Promise<PromoBanner | undefined> {
    const [banner] = await db
      .update(promoBanners)
      .set({ ...bannerData, updatedAt: new Date() })
      .where(eq(promoBanners.id, id))
      .returning();
    return banner || undefined;
  }

  async deletePromoBanner(id: number): Promise<boolean> {
    const result = await db.delete(promoBanners).where(eq(promoBanners.id, id));
    return result.rowCount > 0;
  }
}

// Create promo banners storage singleton
export const promoBannersStorage = new DatabasePromoBannersStorage();