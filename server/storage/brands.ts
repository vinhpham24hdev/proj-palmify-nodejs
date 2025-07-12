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

export class MemoryBrandsStorage implements IBrandsStorage {
  private brands: Map<number, Brand> = new Map();
  private currentId = 1;

  async getBrands(): Promise<Brand[]> {
    return Array.from(this.brands.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    return this.brands.get(id) || undefined;
  }

  async createBrand(brand: InsertBrand): Promise<Brand> {
    const newBrand: Brand = {
      id: this.currentId++,
      ...brand,
      createdAt: new Date()
    };
    this.brands.set(newBrand.id, newBrand);
    return newBrand;
  }

  async updateBrand(id: number, updates: Partial<InsertBrand>): Promise<Brand | undefined> {
    const existing = this.brands.get(id);
    if (!existing) {
      return undefined;
    }
    
    const updated: Brand = {
      ...existing,
      ...updates
    };
    this.brands.set(id, updated);
    return updated;
  }

  async deleteBrand(id: number): Promise<boolean> {
    return this.brands.delete(id);
  }
}

// Create singleton instances
export const brandsStorage = process.env.NODE_ENV === 'test' 
  ? new MemoryBrandsStorage() 
  : new DatabaseBrandsStorage();