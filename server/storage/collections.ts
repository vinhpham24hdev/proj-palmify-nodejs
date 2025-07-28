import { eq, sql, desc } from 'drizzle-orm';
import { db } from '../db';
import { collections, products } from '../../shared/schema';
import type { Collection, InsertCollection } from '../../shared/schema';

export interface ICollectionsStorage {
  getCollections(): Promise<(Collection & { productCount: number })[]>;
  getCollection(id: number): Promise<Collection | null>;
  createCollection(data: InsertCollection): Promise<Collection>;
  updateCollection(id: number, data: Partial<InsertCollection>): Promise<Collection | null>;
  deleteCollection(id: number): Promise<boolean>;
  getProductsInCollection(collectionId: number): Promise<any[]>;
  removeCollectionFromProducts(collectionName: string): Promise<void>;
}

export class DatabaseCollectionsStorage implements ICollectionsStorage {
  async getCollections(): Promise<(Collection & { productCount: number })[]> {
    try {
      const collectionsWithCounts = await db
        .select({
          id: collections.id,
          name: collections.name,
          description: collections.description,
          imageUrl: collections.imageUrl,
          brandId: collections.brandId,
          collectionType: collections.collectionType,
          onlineStore: collections.onlineStore,
          pointOfSale: collections.pointOfSale,
          themeTemplate: collections.themeTemplate,
          searchEngineTitle: collections.searchEngineTitle,
          searchEngineDescription: collections.searchEngineDescription,
          createdAt: collections.createdAt,
          updatedAt: collections.updatedAt,
          productCount: sql<number>`(
            SELECT COUNT(*)::int 
            FROM ${products} 
            WHERE ${products.collections} LIKE '%' || ${collections.name} || '%'
          )`.as('productCount')
        })
        .from(collections)
        .orderBy(desc(collections.createdAt));

      return collectionsWithCounts;
    } catch (error) {
      console.error("Error fetching collections with counts:", error);
      throw new Error("Failed to fetch collections");
    }
  }

  async getCollection(id: number): Promise<Collection | null> {
    try {
      const result = await db
        .select()
        .from(collections)
        .where(eq(collections.id, id))
        .limit(1);

      return result[0] || null;
    } catch (error) {
      console.error("Error fetching collection:", error);
      throw new Error("Failed to fetch collection");
    }
  }

  async createCollection(data: InsertCollection): Promise<Collection> {
    try {
      const result = await db
        .insert(collections)
        .values({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      return result[0];
    } catch (error) {
      console.error("Error creating collection:", error);
      throw new Error("Failed to create collection");
    }
  }

  async updateCollection(id: number, data: Partial<InsertCollection>): Promise<Collection | null> {
    try {
      const result = await db
        .update(collections)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(collections.id, id))
        .returning();

      return result[0] || null;
    } catch (error) {
      console.error("Error updating collection:", error);
      throw new Error("Failed to update collection");
    }
  }

  async deleteCollection(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(collections)
        .where(eq(collections.id, id))
        .returning();

      return result.length > 0;
    } catch (error) {
      console.error("Error deleting collection:", error);
      throw new Error("Failed to delete collection");
    }
  }

  async getProductsInCollection(collectionId: number): Promise<any[]> {
    try {
      // First get the collection name
      const collection = await this.getCollection(collectionId);
      if (!collection) {
        return [];
      }

      // Find products that have this collection in their collections field
      const result = await db
        .select()
        .from(products)
        .where(like(products.collections, `%${collection.name}%`));

      return result;
    } catch (error) {
      console.error("Error fetching products in collection:", error);
      throw new Error("Failed to fetch products in collection");
    }
  }

  async removeCollectionFromProducts(collectionName: string): Promise<void> {
    try {
      // Get all products that contain this collection
      const productsWithCollection = await db
        .select()
        .from(products)
        .where(like(products.collections, `%${collectionName}%`));

      // Update each product to remove the collection name
      for (const product of productsWithCollection) {
        if (product.collections) {
          const collectionsArray = product.collections.split(',').map(c => c.trim());
          const updatedCollections = collectionsArray
            .filter(c => c !== collectionName)
            .join(',');

          await db
            .update(products)
            .set({ 
              collections: updatedCollections || null,
              updatedAt: new Date()
            })
            .where(eq(products.id, product.id));
        }
      }
    } catch (error) {
      console.error("Error removing collection from products:", error);
      throw new Error("Failed to remove collection from products");
    }
  }
}

export class MemoryCollectionsStorage implements ICollectionsStorage {
  private collections: Map<number, Collection> = new Map();
  private currentId = 1;

  async getCollections(): Promise<(Collection & { productCount: number })[]> {
    const collectionsArray = Array.from(this.collections.values());
    
    // Add product count calculation for memory storage
    const collectionsWithCounts = collectionsArray.map(collection => ({
      ...collection,
      productCount: 0 // In memory storage, we don't have products linked
    }));

    return collectionsWithCounts.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getCollection(id: number): Promise<Collection | null> {
    return this.collections.get(id) || null;
  }

  async createCollection(data: InsertCollection): Promise<Collection> {
    const now = new Date();
    const collection: Collection = {
      id: this.currentId++,
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    this.collections.set(collection.id, collection);
    return collection;
  }

  async updateCollection(id: number, data: Partial<InsertCollection>): Promise<Collection | null> {
    const existing = this.collections.get(id);
    if (!existing) return null;

    const updated: Collection = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };

    this.collections.set(id, updated);
    return updated;
  }

  async deleteCollection(id: number): Promise<boolean> {
    return this.collections.delete(id);
  }

  async getProductsInCollection(collectionId: number): Promise<any[]> {
    // In memory storage, return empty array since we don't have products linked
    return [];
  }

  async removeCollectionFromProducts(collectionName: string): Promise<void> {
    // In memory storage, this is a no-op since we don't have products linked
  }
}

// Create singleton instances
export const databaseCollectionsStorage = new DatabaseCollectionsStorage();
export const memoryCollectionsStorage = new MemoryCollectionsStorage();

// Export the appropriate storage based on environment
export const collectionsStorage = process.env.NODE_ENV === 'test' 
  ? memoryCollectionsStorage 
  : databaseCollectionsStorage;