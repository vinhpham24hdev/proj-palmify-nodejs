import { db } from '../db';
import { bannerSlides, type BannerSlide, type InsertBannerSlide } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Banner slides storage interface
export interface IBannersStorage {
  getBannerSlides(): Promise<BannerSlide[]>;
  getBannerSlide(id: number): Promise<BannerSlide | undefined>;
  createBannerSlide(slideData: InsertBannerSlide): Promise<BannerSlide>;
  updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined>;
  deleteBannerSlide(id: number): Promise<boolean>;
}

// Database implementation for banner slides storage
export class DatabaseBannersStorage implements IBannersStorage {
  async getBannerSlides(): Promise<BannerSlide[]> {
    return await db.select().from(bannerSlides).orderBy(bannerSlides.sortOrder, bannerSlides.id);
  }

  async getBannerSlide(id: number): Promise<BannerSlide | undefined> {
    const [slide] = await db.select().from(bannerSlides).where(eq(bannerSlides.id, id));
    return slide || undefined;
  }

  async createBannerSlide(slideData: InsertBannerSlide): Promise<BannerSlide> {
    const [slide] = await db.insert(bannerSlides).values({
      ...slideData,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    return slide;
  }

  async updateBannerSlide(id: number, slideData: Partial<InsertBannerSlide>): Promise<BannerSlide | undefined> {
    const [slide] = await db
      .update(bannerSlides)
      .set({ ...slideData, updatedAt: new Date() })
      .where(eq(bannerSlides.id, id))
      .returning();
    return slide || undefined;
  }

  async deleteBannerSlide(id: number): Promise<boolean> {
    const result = await db.delete(bannerSlides).where(eq(bannerSlides.id, id));
    return result.rowCount > 0;
  }
}

// Create banner slides storage singleton
export const bannersStorage = new DatabaseBannersStorage();