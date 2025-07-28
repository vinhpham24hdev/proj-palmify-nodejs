import type { Request, Response, Application } from "express";
import { ZodError } from "zod";
import { blogPostsStorage } from "../storage/blogPosts";
import { activitiesStorage } from "../storage/activities";
import { insertBlogPostSchema } from "../../shared/schema";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import {
  // Get all blog posts (admin)
  GetBlogPostsParams, GetBlogPostsResponse, GetBlogPostsRequestBody, GetBlogPostsQuery,
  // Get published posts (public)
  GetPublishedBlogPostsParams, GetPublishedBlogPostsResponse, GetPublishedBlogPostsRequestBody, GetPublishedBlogPostsQuery,
  // Get specific blog post
  GetBlogPostByIdParams, GetBlogPostByIdResponse, GetBlogPostByIdRequestBody, GetBlogPostByIdQuery,
  // Get blog post by slug (public)
  GetBlogPostBySlugParams, GetBlogPostBySlugResponse, GetBlogPostBySlugRequestBody, GetBlogPostBySlugQuery,
  // Create new blog post
  PostBlogPostsParams, PostBlogPostsResponse, PostBlogPostsRequestBody, PostBlogPostsQuery,
  // Update blog post
  PutBlogPostParams, PutBlogPostResponse, PutBlogPostRequestBody, PutBlogPostQuery,
  // Delete blog post
  DeleteBlogPostParams, DeleteBlogPostResponse, DeleteBlogPostRequestBody, DeleteBlogPostQuery
} from '../../types/blogPosts';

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
  app.get<GetBlogPostsParams, GetBlogPostsResponse, GetBlogPostsRequestBody, GetBlogPostsQuery>("/api/blog/posts", requireAuth, async (req: AuthenticatedRequest<GetBlogPostsParams, GetBlogPostsResponse, GetBlogPostsRequestBody, GetBlogPostsQuery>, res: Response<GetBlogPostsResponse>) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string;
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;

      const result = await blogPostsStorage.getBlogPosts(page, limit, status, categoryId);
      res.json(result as GetBlogPostsResponse);
    } catch (error) {
      console.error("Error fetching blog posts:", error);
      res.status(500).json({ message: "Failed to fetch blog posts" });
    }
  });

  // GET /api/blog/posts/published - Get published posts (public)
  app.get<GetPublishedBlogPostsParams, GetPublishedBlogPostsResponse, GetPublishedBlogPostsRequestBody, GetPublishedBlogPostsQuery>("/api/blog/posts/published", async (req: Request<GetPublishedBlogPostsParams, GetPublishedBlogPostsResponse, GetPublishedBlogPostsRequestBody, GetPublishedBlogPostsQuery>, res: Response<GetPublishedBlogPostsResponse>) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;

      const result = await blogPostsStorage.getPublishedPosts(page, limit, categoryId);
      res.json(result as GetPublishedBlogPostsResponse);
    } catch (error) {
      console.error("Error fetching published blog posts:", error);
      res.status(500).json({ message: "Failed to fetch published blog posts" });
    }
  });

  // GET /api/blog/posts/:id - Get specific blog post
  app.get<GetBlogPostByIdParams, GetBlogPostByIdResponse, GetBlogPostByIdRequestBody, GetBlogPostByIdQuery>("/api/blog/posts/:id", async (req: Request<GetBlogPostByIdParams, GetBlogPostByIdResponse, GetBlogPostByIdRequestBody, GetBlogPostByIdQuery>, res: Response<GetBlogPostByIdResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const post = await blogPostsStorage.getBlogPost(id);
      
      if (!post) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      
      res.json(post as GetBlogPostByIdResponse);
    } catch (error) {
      console.error("Error fetching blog post:", error);
      res.status(500).json({ message: "Failed to fetch blog post" });
    }
  });

  // GET /api/blog/posts/slug/:slug - Get blog post by slug (public)
  app.get<GetBlogPostBySlugParams, GetBlogPostBySlugResponse, GetBlogPostBySlugRequestBody, GetBlogPostBySlugQuery>("/api/blog/posts/slug/:slug", async (req: Request<GetBlogPostBySlugParams, GetBlogPostBySlugResponse, GetBlogPostBySlugRequestBody, GetBlogPostBySlugQuery>, res: Response<GetBlogPostBySlugResponse>) => {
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
      
      res.json(post as GetBlogPostBySlugResponse);
    } catch (error) {
      console.error("Error fetching blog post by slug:", error);
      res.status(500).json({ message: "Failed to fetch blog post" });
    }
  });

  // POST /api/blog/posts - Create new blog post
  app.post<PostBlogPostsParams, PostBlogPostsResponse, PostBlogPostsRequestBody, PostBlogPostsQuery>("/api/blog/posts", requireAuth, async (req: AuthenticatedRequest<PostBlogPostsParams, PostBlogPostsResponse, PostBlogPostsRequestBody, PostBlogPostsQuery>, res: Response<PostBlogPostsResponse>) => {
    try {
      const user = req.user!;
      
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
        description: `Created blog post: ${post.title}`,
        entityId: post.id.toString(),
        entityType: "blog_post"
      });
      
      res.status(201).json(post as PostBlogPostsResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating blog post:", error);
      res.status(500).json({ message: "Failed to create blog post" });
    }
  });

  // PUT /api/blog/posts/:id - Update blog post
  app.put<PutBlogPostParams, PutBlogPostResponse, PutBlogPostRequestBody, PutBlogPostQuery>("/api/blog/posts/:id", requireAuth, async (req: AuthenticatedRequest<PutBlogPostParams, PutBlogPostResponse, PutBlogPostRequestBody, PutBlogPostQuery>, res: Response<PutBlogPostResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const user = req.user!;
      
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
      
      res.json(post as PutBlogPostResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating blog post:", error);
      res.status(500).json({ message: "Failed to update blog post" });
    }
  });

  // DELETE /api/blog/posts/:id - Delete blog post
  app.delete<DeleteBlogPostParams, DeleteBlogPostResponse, DeleteBlogPostRequestBody, DeleteBlogPostQuery>("/api/blog/posts/:id", requireAuth, async (req: AuthenticatedRequest<DeleteBlogPostParams, DeleteBlogPostResponse, DeleteBlogPostRequestBody, DeleteBlogPostQuery>, res: Response<DeleteBlogPostResponse>) => {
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