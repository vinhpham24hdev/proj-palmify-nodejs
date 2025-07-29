import { eq } from "drizzle-orm";
import { db } from "../db";
import { promoBanners, type PromoBanner, type InsertPromoBanner } from "../../shared/schema";
import { 
  PromoBannerModel,
  CreatePromoBannerRequestBody,
  UpdatePromoBannerRequestBody,
  PromoBannersStorageInterface
} from '../../types/promoBanners';

export interface IPromoBannersStorage extends PromoBannersStorageInterface {}

export class DatabasePromoBannersStorage implements IPromoBannersStorage {
  async getPromoBanners(): Promise<PromoBannerModel[]> {
    const results = await db.select().from(promoBanners).orderBy(promoBanners.sortOrder, promoBanners.createdAt);
    return results as unknown as PromoBannerModel[];
  }

  async getPromoBanner(id: number): Promise<PromoBannerModel | undefined> {
    const [banner] = await db.select().from(promoBanners).where(eq(promoBanners.id, id));
    return (banner || undefined) as unknown as PromoBannerModel | undefined;
  }

  async createPromoBanner(bannerData: CreatePromoBannerRequestBody): Promise<PromoBannerModel> {
    const insertData = {
      ...bannerData,
      isActive: bannerData.isActive ?? true,
      sortOrder: bannerData.sortOrder ?? 0
    } as InsertPromoBanner;
    const [banner] = await db.insert(promoBanners).values(insertData).returning();
    return banner as unknown as PromoBannerModel;
  }

  async updatePromoBanner(id: number, bannerData: UpdatePromoBannerRequestBody): Promise<PromoBannerModel | undefined> {
    const [banner] = await db
      .update(promoBanners)
      .set({ ...bannerData, updatedAt: new Date() } as Partial<InsertPromoBanner>)
      .where(eq(promoBanners.id, id))
      .returning();
    return (banner || undefined) as unknown as PromoBannerModel | undefined;
  }

  async deletePromoBanner(id: number): Promise<boolean> {
    const result = await db.delete(promoBanners).where(eq(promoBanners.id, id));
    return result.rowCount > 0;
  }
}

// Create promo banners storage singleton
export const promoBannersStorage = new DatabasePromoBannersStorage();