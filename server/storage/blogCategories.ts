import { db } from "../db";
import { blogCategories } from "@shared/schema";
import { eq, desc, asc } from "drizzle-orm";
import type { BlogCategory, InsertBlogCategory } from "@shared/schema";

export interface IBlogCategoriesStorage {
  getBlogCategories(): Promise<BlogCategory[]>;
  getBlogCategory(id: number): Promise<BlogCategory | null>;
  createBlogCategory(category: InsertBlogCategory): Promise<BlogCategory>;
  updateBlogCategory(id: number, category: Partial<InsertBlogCategory>): Promise<BlogCategory | null>;
  deleteBlogCategory(id: number): Promise<boolean>;
  getActiveBlogCategories(): Promise<BlogCategory[]>;
}

export class DatabaseBlogCategoriesStorage implements IBlogCategoriesStorage {
  async getBlogCategories(): Promise<BlogCategory[]> {
    return await db
      .select()
      .from(blogCategories)
      .orderBy(asc(blogCategories.sortOrder), asc(blogCategories.name));
  }

  async getBlogCategory(id: number): Promise<BlogCategory | null> {
    const result = await db
      .select()
      .from(blogCategories)
      .where(eq(blogCategories.id, id))
      .limit(1);

    return result[0] || null;
  }

  async createBlogCategory(category: InsertBlogCategory): Promise<BlogCategory> {
    const result = await db.insert(blogCategories).values({
      ...category,
      updatedAt: new Date(),
    }).returning();

    if (!result[0]) {
      throw new Error("Failed to create blog category");
    }

    return result[0];
  }

  async updateBlogCategory(id: number, category: Partial<InsertBlogCategory>): Promise<BlogCategory | null> {
    const result = await db
      .update(blogCategories)
      .set({
        ...category,
        updatedAt: new Date(),
      })
      .where(eq(blogCategories.id, id))
      .returning();

    return result[0] || null;
  }

  async deleteBlogCategory(id: number): Promise<boolean> {
    const result = await db.delete(blogCategories).where(eq(blogCategories.id, id));
    return result.rowCount > 0;
  }

  async getActiveBlogCategories(): Promise<BlogCategory[]> {
    return await db
      .select()
      .from(blogCategories)
      .where(eq(blogCategories.isActive, true))
      .orderBy(asc(blogCategories.sortOrder), asc(blogCategories.name));
  }
}

export const blogCategoriesStorage = new DatabaseBlogCategoriesStorage();