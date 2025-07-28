import type { Express, Request, Response } from "express";
import { categoriesStorage } from '../storage/categories';
import { insertCategorySchema } from '../../shared/schema';
import { ZodError } from 'zod';
import { adminAuth } from '../middleware/auth';
import { extractFilePathFromUrl, deleteFile, STORAGE_BUCKETS } from '../supabase';
import {
  // Get all categories
  GetCategoriesParams, GetCategoriesResponse, GetCategoriesRequestBody, GetCategoriesQuery,
  // Get single category
  GetCategoryByIdParams, GetCategoryByIdResponse, GetCategoryByIdRequestBody, GetCategoryByIdQuery,
  // Create new category
  PostCategoriesParams, PostCategoriesResponse, PostCategoriesRequestBody, PostCategoriesQuery,
  // Update category
  PatchCategoryParams, PatchCategoryResponse, PatchCategoryRequestBody, PatchCategoryQuery,
  // Delete category
  DeleteCategoryParams, DeleteCategoryResponse, DeleteCategoryRequestBody, DeleteCategoryQuery
} from '../../types/categories';

// Helper function for Zod error handling
function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
  
  return res.status(400).json({
    message: "Validation failed",
    errors: errorMessages
  });
}

// Register categories API routes
export function registerCategoriesRoutes(app: Express) {
  
  // GET /api/categories - Get all categories
  app.get<GetCategoriesParams, GetCategoriesResponse, GetCategoriesRequestBody, GetCategoriesQuery>("/api/categories", async (req: Request<GetCategoriesParams, GetCategoriesResponse, GetCategoriesRequestBody, GetCategoriesQuery>, res: Response<GetCategoriesResponse>) => {
    try {
      const categories = await categoriesStorage.getCategories();
      res.json(categories as GetCategoriesResponse);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to get categories" });
    }
  });
  
  // GET /api/categories/:id - Get single category
  app.get<GetCategoryByIdParams, GetCategoryByIdResponse, GetCategoryByIdRequestBody, GetCategoryByIdQuery>("/api/categories/:id", async (req: Request<GetCategoryByIdParams, GetCategoryByIdResponse, GetCategoryByIdRequestBody, GetCategoryByIdQuery>, res: Response<GetCategoryByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const category = await categoriesStorage.getCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category as GetCategoryByIdResponse);
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ message: "Failed to get category" });
    }
  });
  
  // POST /api/categories - Create new category
  app.post<PostCategoriesParams, PostCategoriesResponse, PostCategoriesRequestBody, PostCategoriesQuery>("/api/categories", adminAuth, async (req: Request<PostCategoriesParams, PostCategoriesResponse, PostCategoriesRequestBody, PostCategoriesQuery>, res: Response<PostCategoriesResponse>) => {
    try {
      const result = insertCategorySchema.safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      const category = await categoriesStorage.createCategory(result.data);
      res.status(201).json(category as PostCategoriesResponse);
    } catch (error) {
      console.error("Error creating category:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });
  
  // PATCH /api/categories/:id - Update category
  app.patch<PatchCategoryParams, PatchCategoryResponse, PatchCategoryRequestBody, PatchCategoryQuery>("/api/categories/:id", adminAuth, async (req: Request<PatchCategoryParams, PatchCategoryResponse, PatchCategoryRequestBody, PatchCategoryQuery>, res: Response<PatchCategoryResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const result = insertCategorySchema.partial().safeParse(req.body);
      if (!result.success) {
        return handleZodError(result.error, res);
      }
      
      // Get current category to check for existing image
      const currentCategory = await categoriesStorage.getCategory(id);
      if (!currentCategory) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      // Delete old image if a new one is provided and different from current
      if (result.data.imageUrl && currentCategory.imageUrl && 
          result.data.imageUrl !== currentCategory.imageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentCategory.imageUrl, STORAGE_BUCKETS.CATEGORIES);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.CATEGORIES, oldImagePath);
            console.log('Deleted old category image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old category image:', deleteError);
        }
      }
      
      const category = await categoriesStorage.updateCategory(id, result.data);
      res.json(category as PatchCategoryResponse);
    } catch (error) {
      console.error("Error updating category:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update category" });
    }
  });
  
  // DELETE /api/categories/:id - Delete category
  app.delete<DeleteCategoryParams, DeleteCategoryResponse, DeleteCategoryRequestBody, DeleteCategoryQuery>("/api/categories/:id", async (req: Request<DeleteCategoryParams, DeleteCategoryResponse, DeleteCategoryRequestBody, DeleteCategoryQuery>, res: Response<DeleteCategoryResponse>) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get category to check for existing image before deletion
      const category = await categoriesStorage.getCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      // Delete associated image from storage before deleting category
      if (category.imageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(category.imageUrl, STORAGE_BUCKETS.CATEGORIES);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.CATEGORIES, imagePath);
            console.log('Deleted category image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete category image:', deleteError);
        }
      }
      
      const success = await categoriesStorage.deleteCategory(id);
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });
}