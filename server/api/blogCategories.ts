import type { Request, Response, Application } from "express";
import { ZodError } from "zod";
import { blogCategoriesStorage } from "../storage/blogCategories";
import { activitiesStorage } from "../storage/activities";
import { insertBlogCategorySchema } from "../../shared/schema";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import {
  // Get all blog categories
  GetBlogCategoriesParams, GetBlogCategoriesResponse, GetBlogCategoriesRequestBody, GetBlogCategoriesQuery,
  // Get active blog categories (public)
  GetActiveBlogCategoriesParams, GetActiveBlogCategoriesResponse, GetActiveBlogCategoriesRequestBody, GetActiveBlogCategoriesQuery,
  // Get specific blog category
  GetBlogCategoryByIdParams, GetBlogCategoryByIdResponse, GetBlogCategoryByIdRequestBody, GetBlogCategoryByIdQuery,
  // Create new blog category
  PostBlogCategoriesParams, PostBlogCategoriesResponse, PostBlogCategoriesRequestBody, PostBlogCategoriesQuery,
  // Update blog category
  PutBlogCategoryParams, PutBlogCategoryResponse, PutBlogCategoryRequestBody, PutBlogCategoryQuery,
  // Delete blog category
  DeleteBlogCategoryParams, DeleteBlogCategoryResponse, DeleteBlogCategoryRequestBody, DeleteBlogCategoryQuery
} from '../../types/blogCategories';

// Error handling utility
const handleZodError = (error: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: error.errors 
  });
};

// Generate URL-friendly slug from name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    .substring(0, 100);
};

export function registerBlogCategoriesRoutes(app: Application) {
  // GET /api/blog/categories - Get all blog categories
  app.get<GetBlogCategoriesParams, GetBlogCategoriesResponse, GetBlogCategoriesRequestBody, GetBlogCategoriesQuery>("/api/blog/categories", async (req: Request<GetBlogCategoriesParams, GetBlogCategoriesResponse, GetBlogCategoriesRequestBody, GetBlogCategoriesQuery>, res: Response<GetBlogCategoriesResponse>) => {
    try {
      const categories = await blogCategoriesStorage.getBlogCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching blog categories:", error);
      res.status(500).json({ message: "Failed to fetch blog categories" });
    }
  });

  // GET /api/blog/categories/active - Get active blog categories (public)
  app.get<GetActiveBlogCategoriesParams, GetActiveBlogCategoriesResponse, GetActiveBlogCategoriesRequestBody, GetActiveBlogCategoriesQuery>("/api/blog/categories/active", async (req: Request<GetActiveBlogCategoriesParams, GetActiveBlogCategoriesResponse, GetActiveBlogCategoriesRequestBody, GetActiveBlogCategoriesQuery>, res: Response<GetActiveBlogCategoriesResponse>) => {
    try {
      const categories = await blogCategoriesStorage.getActiveBlogCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching active blog categories:", error);
      res.status(500).json({ message: "Failed to fetch active blog categories" });
    }
  });

  // GET /api/blog/categories/:id - Get specific blog category
  app.get<GetBlogCategoryByIdParams, GetBlogCategoryByIdResponse, GetBlogCategoryByIdRequestBody, GetBlogCategoryByIdQuery>("/api/blog/categories/:id", async (req: Request<GetBlogCategoryByIdParams, GetBlogCategoryByIdResponse, GetBlogCategoryByIdRequestBody, GetBlogCategoryByIdQuery>, res: Response<GetBlogCategoryByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const category = await blogCategoriesStorage.getBlogCategory(id);
      
      if (!category) {
        return res.status(404).json({ message: "Blog category not found" });
      }
      
      res.json(category);
    } catch (error) {
      console.error("Error fetching blog category:", error);
      res.status(500).json({ message: "Failed to fetch blog category" });
    }
  });

  // POST /api/blog/categories - Create new blog category
  app.post<PostBlogCategoriesParams, PostBlogCategoriesResponse, PostBlogCategoriesRequestBody, PostBlogCategoriesQuery>("/api/blog/categories", requireAuth, async (req: AuthenticatedRequest<PostBlogCategoriesParams, PostBlogCategoriesResponse, PostBlogCategoriesRequestBody, PostBlogCategoriesQuery>, res: Response<PostBlogCategoriesResponse>) => {
    try {
      // Generate slug from name
      const slug = generateSlug(req.body.name);
      
      const categoryData = insertBlogCategorySchema.parse({
        ...req.body,
        slug,
      });

      const category = await blogCategoriesStorage.createBlogCategory(categoryData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_category_created",
        description: `Created blog category: ${category.name}`,
        entityId: category.id.toString(),
        entityType: "blog_category"
      });
      
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating blog category:", error);
      res.status(500).json({ message: "Failed to create blog category" });
    }
  });

  // PUT /api/blog/categories/:id - Update blog category
  app.put<PutBlogCategoryParams, PutBlogCategoryResponse, PutBlogCategoryRequestBody, PutBlogCategoryQuery>("/api/blog/categories/:id", requireAuth, async (req: AuthenticatedRequest<PutBlogCategoryParams, PutBlogCategoryResponse, PutBlogCategoryRequestBody, PutBlogCategoryQuery>, res: Response<PutBlogCategoryResponse>) => {
    try {
      const id = parseInt(req.params.id);
      
      let updateData = { ...req.body };
      
      // Generate new slug if name changed
      if (req.body.name) {
        updateData.slug = generateSlug(req.body.name);
      }
      
      const categoryData = insertBlogCategorySchema.partial().parse(updateData);
      const category = await blogCategoriesStorage.updateBlogCategory(id, categoryData);
      
      if (!category) {
        return res.status(404).json({ message: "Blog category not found" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_category_updated",
        description: `Updated blog category: ${category.name}`,
        entityId: category.id.toString(),
        entityType: "blog_category"
      });
      
      res.json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating blog category:", error);
      res.status(500).json({ message: "Failed to update blog category" });
    }
  });

  // DELETE /api/blog/categories/:id - Delete blog category
  app.delete<DeleteBlogCategoryParams, DeleteBlogCategoryResponse, DeleteBlogCategoryRequestBody, DeleteBlogCategoryQuery>("/api/blog/categories/:id", requireAuth, async (req: AuthenticatedRequest<DeleteBlogCategoryParams, DeleteBlogCategoryResponse, DeleteBlogCategoryRequestBody, DeleteBlogCategoryQuery>, res: Response<DeleteBlogCategoryResponse>) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get category details for logging
      const category = await blogCategoriesStorage.getBlogCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Blog category not found" });
      }
      
      const success = await blogCategoriesStorage.deleteBlogCategory(id);
      
      if (!success) {
        return res.status(404).json({ message: "Blog category not found" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_category_deleted",
        description: `Deleted blog category: ${category.name}`,
        entityId: id.toString(),
        entityType: "blog_category"
      });
      
      res.json({ message: "Blog category deleted successfully" });
    } catch (error) {
      console.error("Error deleting blog category:", error);
      res.status(500).json({ message: "Failed to delete blog category" });
    }
  });
}