import type { Express, Request, Response } from "express";
import { z } from "zod";
import { ZodError } from "zod";
// Removed centralized storage import - using dedicated collectionsStorage
import { adminAuth, requireAuth } from "../middleware/auth";
import { insertCollectionSchema } from "../../shared/schema";
import { db } from "../db";
import { productCollections, collections, brands, products } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { collectionsStorage } from '../storage/collections';
import { brandsStorage } from '../storage/brands';

/**
 * Handle Zod validation errors
 */
function handleZodError(err: ZodError, res: Response) {
  const errors = err.errors.map(e => ({
    field: e.path.join('.'),
    message: e.message
  }));
  return res.status(400).json({
    message: "Validation failed",
    errors
  });
}

/**
 * Register all collection-related API routes
 */
export function registerCollectionRoutes(app: Express): void {
  
  // Get all collections
  app.get("/api/collections", async (req: Request, res: Response) => {
    try {
      const collections = await collectionsStorage.getCollections();
      
      // Add product count and brand info for each collection
      const collectionsWithCounts = await Promise.all(
        collections.map(async (collection) => {
          const [productCountResult] = await db.select({ count: sql<number>`count(*)` })
            .from(productCollections)
            .where(eq(productCollections.collectionId, collection.id));
          let brandName = null;
          
          // Get brand name if brandId exists
          if (collection.brandId) {
            const brand = await brandsStorage.getBrand(collection.brandId);
            brandName = brand?.name || null;
          }
          
          return {
            ...collection,
            brandName,
            productCount: productCountResult.count
          };
        })
      );
      
      res.json(collectionsWithCounts);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ message: "Failed to get collections" });
    }
  });

  // Get collection by ID
  app.get("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const collection = await collectionsStorage.getCollection(id);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ message: "Failed to get collection" });
    }
  });

  // Create collection
  app.post("/api/collections", async (req: Request, res: Response) => {
    try {
      const result = insertCollectionSchema.safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await collectionsStorage.createCollection(result.data);
      res.status(201).json(collection);
    } catch (error) {
      console.error("Error creating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  // Update collection
  app.patch("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCollectionSchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await collectionsStorage.updateCollection(id, result.data);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      console.error("Error updating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  // Update collection (PUT method)
  app.put("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCollectionSchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await collectionsStorage.updateCollection(id, result.data);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection);
    } catch (error) {
      console.error("Error updating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  // Get products in collection
  app.get("/api/collections/:id/products", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const collectionProducts = await db.select({ 
          id: products.id,
          name: products.name,
          price: products.price,
          description: products.description,
          imageUrl: products.imageUrl
        })
        .from(productCollections)
        .leftJoin(products, eq(productCollections.productId, products.id))
        .where(eq(productCollections.collectionId, id));
      res.json(collectionProducts);
    } catch (error) {
      console.error("Error fetching collection products:", error);
      res.status(500).json({ message: "Failed to get collection products" });
    }
  });

  // Delete collection
  app.delete("/api/collections/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await collectionsStorage.deleteCollection(id);
      if (!deleted) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json({ message: "Collection deleted successfully" });
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ message: "Failed to delete collection" });
    }
  });
}