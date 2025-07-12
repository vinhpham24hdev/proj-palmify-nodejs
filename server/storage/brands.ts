import type { Brand, InsertBrand } from "@shared/schema";
import { db } from "../db";
import { brands } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IBrandsStorage {
  getBrands(): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(brand: InsertBrand): Promise<Brand>;
  updateBrand(id: number, updates: Partial<InsertBrand>): Promise<Brand | undefined>;
  deleteBrand(id: number): Promise<boolean>;
}

export class DatabaseBrandsStorage implements IBrandsStorage {
  async getBrands(): Promise<Brand[]> {
    const result = await db.select().from(brands).orderBy(brands.name);
    return result;
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const result = await db.select().from(brands).where(eq(brands.id, id));
    return result[0] || undefined;
  }

  async createBrand(brand: InsertBrand): Promise<Brand> {
    const result = await db.insert(brands).values(brand).returning();
    return result[0];
  }

  async updateBrand(id: number, updates: Partial<InsertBrand>): Promise<Brand | undefined> {
    const result = await db
      .update(brands)
      .set(updates)
      .where(eq(brands.id, id))
      .returning();
    return result[0] || undefined;
  }

  async deleteBrand(id: number): Promise<boolean> {
    const result = await db.delete(brands).where(eq(brands.id, id));
    return result.rowCount > 0;
  }
}

// Create singleton instance
export const brandsStorage = new DatabaseBrandsStorage();