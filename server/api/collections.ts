import type { Express, Request, Response } from "express";
import { ZodError } from "zod";
import { insertCollectionSchema } from "../../shared/schema";
import { db } from "../db";
import { productCollections, products } from "../../shared/schema";
import { eq, sql } from "drizzle-orm";
import { collectionsStorage } from '../storage/collections';
import { brandsStorage } from '../storage/brands';
import {
  // Get all collections
  GetCollectionsParams, GetCollectionsResponse, GetCollectionsRequestBody, GetCollectionsQuery,
  // Get single collection
  GetCollectionByIdParams, GetCollectionByIdResponse, GetCollectionByIdRequestBody, GetCollectionByIdQuery,
  // Create new collection
  PostCollectionsParams, PostCollectionsResponse, PostCollectionsRequestBody, PostCollectionsQuery,
  // Update collection (PATCH)
  PatchCollectionParams, PatchCollectionResponse, PatchCollectionRequestBody, PatchCollectionQuery,
  // Update collection (PUT)
  PutCollectionParams, PutCollectionResponse, PutCollectionRequestBody, PutCollectionQuery,
  // Get products in collection
  GetCollectionProductsParams, GetCollectionProductsResponse, GetCollectionProductsRequestBody, GetCollectionProductsQuery,
  // Delete collection
  DeleteCollectionParams, DeleteCollectionResponse, DeleteCollectionRequestBody, DeleteCollectionQuery
} from '../../types/collections';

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
  app.get<GetCollectionsParams, GetCollectionsResponse, GetCollectionsRequestBody, GetCollectionsQuery>("/api/collections", async (req: Request<GetCollectionsParams, GetCollectionsResponse, GetCollectionsRequestBody, GetCollectionsQuery>, res: Response<GetCollectionsResponse>) => {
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
      
      res.json(collectionsWithCounts as GetCollectionsResponse);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ message: "Failed to get collections" });
    }
  });

  // Get collection by ID
  app.get<GetCollectionByIdParams, GetCollectionByIdResponse, GetCollectionByIdRequestBody, GetCollectionByIdQuery>("/api/collections/:id", async (req: Request<GetCollectionByIdParams, GetCollectionByIdResponse, GetCollectionByIdRequestBody, GetCollectionByIdQuery>, res: Response<GetCollectionByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const collection = await collectionsStorage.getCollection(id);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json(collection as GetCollectionByIdResponse);
    } catch (error) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ message: "Failed to get collection" });
    }
  });

  // Create collection
  app.post<PostCollectionsParams, PostCollectionsResponse, PostCollectionsRequestBody, PostCollectionsQuery>("/api/collections", async (req: Request<PostCollectionsParams, PostCollectionsResponse, PostCollectionsRequestBody, PostCollectionsQuery>, res: Response<PostCollectionsResponse>) => {
    try {
      const result = insertCollectionSchema.safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const collection = await collectionsStorage.createCollection(result.data);
      res.status(201).json(collection as PostCollectionsResponse);
    } catch (error) {
      console.error("Error creating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  // Update collection
  app.patch<PatchCollectionParams, PatchCollectionResponse, PatchCollectionRequestBody, PatchCollectionQuery>("/api/collections/:id", async (req: Request<PatchCollectionParams, PatchCollectionResponse, PatchCollectionRequestBody, PatchCollectionQuery>, res: Response<PatchCollectionResponse>) => {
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
      res.json(collection as PatchCollectionResponse);
    } catch (error) {
      console.error("Error updating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  // Update collection (PUT method)
  app.put<PutCollectionParams, PutCollectionResponse, PutCollectionRequestBody, PutCollectionQuery>("/api/collections/:id", async (req: Request<PutCollectionParams, PutCollectionResponse, PutCollectionRequestBody, PutCollectionQuery>, res: Response<PutCollectionResponse>) => {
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
      res.json(collection as PutCollectionResponse);
    } catch (error) {
      console.error("Error updating collection:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update collection" });
    }
  });

  // Get products in collection
  app.get<GetCollectionProductsParams, GetCollectionProductsResponse, GetCollectionProductsRequestBody, GetCollectionProductsQuery>("/api/collections/:id/products", async (req: Request<GetCollectionProductsParams, GetCollectionProductsResponse, GetCollectionProductsRequestBody, GetCollectionProductsQuery>, res: Response<GetCollectionProductsResponse>) => {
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
      res.json(collectionProducts as GetCollectionProductsResponse);
    } catch (error) {
      console.error("Error fetching collection products:", error);
      res.status(500).json({ message: "Failed to get collection products" });
    }
  });

  // Delete collection
  app.delete<DeleteCollectionParams, DeleteCollectionResponse, DeleteCollectionRequestBody, DeleteCollectionQuery>("/api/collections/:id", async (req: Request<DeleteCollectionParams, DeleteCollectionResponse, DeleteCollectionRequestBody, DeleteCollectionQuery>, res: Response<DeleteCollectionResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await collectionsStorage.deleteCollection(id);
      if (!deleted) {
        return res.status(404).json({ message: "Collection not found" });
      }
      res.json({ message: "Collection deleted successfully" } as DeleteCollectionResponse);
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ message: "Failed to delete collection" });
    }
  });
}