import { Request, Response, Application } from "express";
import { ZodError } from "zod";
import { blogPostsStorage } from "../storage/blogPosts";
import { blogCategoriesStorage } from "../storage/blogCategories";
import { activitiesStorage } from "../storage/activities";
import { insertBlogPostSchema } from "@shared/schema";
import { requireAuth } from "../middleware/auth";

// Error handling utility
const handleZodError = (error: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: error.errors 
  });
};

// Generate URL-friendly slug from title
const generateSlug = (title: string): string => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    .substring(0, 100);
};

export function registerBlogPostsRoutes(app: Application) {
  // GET /api/blog/posts - Get all blog posts (admin)
  app.get("/api/blog/posts", requireAuth, async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string;
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;

      const result = await blogPostsStorage.getBlogPosts(page, limit, status, categoryId);
      res.json(result);
    } catch (error) {
      console.error("Error fetching blog posts:", error);
      res.status(500).json({ message: "Failed to fetch blog posts" });
    }
  });

  // GET /api/blog/posts/published - Get published posts (public)
  app.get("/api/blog/posts/published", async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;

      const result = await blogPostsStorage.getPublishedPosts(page, limit, categoryId);
      res.json(result);
    } catch (error) {
      console.error("Error fetching published blog posts:", error);
      res.status(500).json({ message: "Failed to fetch published blog posts" });
    }
  });

  // GET /api/blog/posts/:id - Get specific blog post
  app.get("/api/blog/posts/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const post = await blogPostsStorage.getBlogPost(id);
      
      if (!post) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      res.json(post);
    } catch (error) {
      console.error("Error fetching blog post:", error);
      res.status(500).json({ message: "Failed to fetch blog post" });
    }
  });

  // GET /api/blog/posts/slug/:slug - Get blog post by slug (public)
  app.get("/api/blog/posts/slug/:slug", async (req: Request, res: Response) => {
    try {
      const slug = req.params.slug;
      const post = await blogPostsStorage.getBlogPostBySlug(slug);
      
      if (!post) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      // Increment view count for published posts
      if (post.status === 'published') {
        await blogPostsStorage.incrementViewCount(post.id);
      }
      
      res.json(post);
    } catch (error) {
      console.error("Error fetching blog post by slug:", error);
      res.status(500).json({ message: "Failed to fetch blog post" });
    }
  });

  // POST /api/blog/posts - Create new blog post
  app.post("/api/blog/posts", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      
      // Generate slug from title
      const slug = generateSlug(req.body.title);
      
      // Set publish date if status is published
      const publishedAt = req.body.status === 'published' ? new Date() : null;
      
      const postData = insertBlogPostSchema.parse({
        ...req.body,
        slug,
        authorId: user.id,
        publishedAt,
      });

      const post = await blogPostsStorage.createBlogPost(postData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_post_created",
        description: `Created blog post: ${postData.title}`,
        entityId: post.id.toString(),
        entityType: "blog_post"
      });
      
      res.status(201).json(post);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating blog post:", error);
      res.status(500).json({ message: "Failed to create blog post" });
    }
  });

  // PUT /api/blog/posts/:id - Update blog post
  app.put("/api/blog/posts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const user = (req as any).user;
      
      // Get existing post to check ownership (optional - you might want all admins to edit)
      const existingPost = await blogPostsStorage.getBlogPost(id);
      if (!existingPost) {
        return res.status(404).json({ message: "Blog post not found" });
      }

      let updateData = { ...req.body };
      
      // Generate new slug if title changed
      if (req.body.title && req.body.title !== existingPost.title) {
        updateData.slug = generateSlug(req.body.title);
      }
      
      // Set publish date if status changed to published
      if (req.body.status === 'published' && existingPost.status !== 'published') {
        updateData.publishedAt = new Date();
      }
      
      const postData = insertBlogPostSchema.partial().parse(updateData);
      const post = await blogPostsStorage.updateBlogPost(id, postData);
      
      if (!post) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_post_updated",
        description: `Updated blog post: ${post.title}`,
        entityId: post.id.toString(),
        entityType: "blog_post"
      });
      
      res.json(post);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating blog post:", error);
      res.status(500).json({ message: "Failed to update blog post" });
    }
  });

  // DELETE /api/blog/posts/:id - Delete blog post
  app.delete("/api/blog/posts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get post details for logging
      const post = await blogPostsStorage.getBlogPost(id);
      if (!post) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      const success = await blogPostsStorage.deleteBlogPost(id);
      
      if (!success) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "blog_post_deleted",
        description: `Deleted blog post: ${post.title}`,
        entityId: id.toString(),
        entityType: "blog_post"
      });
      
      res.json({ message: "Blog post deleted successfully" });
    } catch (error) {
      console.error("Error deleting blog post:", error);
      res.status(500).json({ message: "Failed to delete blog post" });
    }
  });
}