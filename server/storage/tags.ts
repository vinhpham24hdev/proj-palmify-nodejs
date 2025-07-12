import { eq, desc, sql, like } from 'drizzle-orm';
import { db } from '../db';
import { tags, type Tag, insertTagSchema, type InsertTag } from '@shared/schema';

export interface ITagsStorage {
  getTags(): Promise<Tag[]>;
  getTag(id: number): Promise<Tag | undefined>;
  createTag(data: InsertTag): Promise<Tag>;
  updateTag(id: number, data: Partial<InsertTag>): Promise<Tag | undefined>;
  deleteTag(id: number): Promise<boolean>;
  searchTags(query: string): Promise<Tag[]>;
}

export class DatabaseTagsStorage implements ITagsStorage {
  async getTags(): Promise<Tag[]> {
    try {
      const result = await db
        .select()
        .from(tags)
        .orderBy(desc(tags.createdAt));
      return result;
    } catch (error) {
      console.error('Error fetching tags:', error);
      throw error;
    }
  }

  async getTag(id: number): Promise<Tag | undefined> {
    try {
      const result = await db
        .select()
        .from(tags)
        .where(eq(tags.id, id))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error('Error fetching tag:', error);
      throw error;
    }
  }

  async createTag(data: InsertTag): Promise<Tag> {
    try {
      const result = await db
        .insert(tags)
        .values(data)
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error creating tag:', error);
      throw error;
    }
  }

  async updateTag(id: number, data: Partial<InsertTag>): Promise<Tag | undefined> {
    try {
      const result = await db
        .update(tags)
        .set(data)
        .where(eq(tags.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error('Error updating tag:', error);
      throw error;
    }
  }

  async deleteTag(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(tags)
        .where(eq(tags.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error('Error deleting tag:', error);
      throw error;
    }
  }

  async searchTags(query: string): Promise<Tag[]> {
    try {
      const result = await db
        .select()
        .from(tags)
        .where(like(tags.name, `%${query}%`))
        .orderBy(desc(tags.createdAt));
      return result;
    } catch (error) {
      console.error('Error searching tags:', error);
      throw error;
    }
  }
}

export class MemoryTagsStorage implements ITagsStorage {
  private tags = new Map<number, Tag>();
  private currentId = 1;

  constructor() {
    // Initialize with some sample tags
    this.createTag({ name: "Featured", color: "#3B82F6" });
    this.createTag({ name: "Sale", color: "#EF4444" });
    this.createTag({ name: "New Arrival", color: "#10B981" });
    this.createTag({ name: "Limited Edition", color: "#F59E0B" });
    this.createTag({ name: "Bestseller", color: "#8B5CF6" });
  }

  async getTags(): Promise<Tag[]> {
    return Array.from(this.tags.values()).sort((a, b) => 
      new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  async getTag(id: number): Promise<Tag | undefined> {
    return this.tags.get(id);
  }

  async createTag(data: InsertTag): Promise<Tag> {
    const id = this.currentId++;
    const tag: Tag = {
      id,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.tags.set(id, tag);
    return tag;
  }

  async updateTag(id: number, data: Partial<InsertTag>): Promise<Tag | undefined> {
    const existingTag = this.tags.get(id);
    if (!existingTag) return undefined;
    
    const updatedTag: Tag = {
      ...existingTag,
      ...data,
      updatedAt: new Date()
    };
    this.tags.set(id, updatedTag);
    return updatedTag;
  }

  async deleteTag(id: number): Promise<boolean> {
    return this.tags.delete(id);
  }

  async searchTags(query: string): Promise<Tag[]> {
    const allTags = await this.getTags();
    return allTags.filter(tag => 
      tag.name.toLowerCase().includes(query.toLowerCase())
    );
  }
}

// Create singleton instance
const tagsStorage = process.env.NODE_ENV === 'test' 
  ? new MemoryTagsStorage() 
  : new DatabaseTagsStorage();

export { tagsStorage };