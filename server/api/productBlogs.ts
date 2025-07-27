import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { insertProductBlogSchema, type InsertProductBlog } from "@shared/schema";
import { requireAuth } from "../middleware/auth";
// Note: Using manual validation since middleware/validation doesn't exist
import { DatabaseProductBlogsStorage } from "../storage/productBlogs";
import type { 
  ProductBlogWithProduct,
  CreateProductBlogRequest,
  UpdateProductBlogRequest,
  ProductBlogApiResponse,
  ProductBlogCreateApiRequest,
  ProductBlogUpdateApiRequest,
  ProductBlogDeleteApiResponse,
  ProductBlogErrorApiResponse
} from "../../types/productBlog";

const router = Router();
const productBlogsStorage = new DatabaseProductBlogsStorage();

// Utility function to safely convert dates to ISO strings
function toISOString(date: Date | string | null): string {
  if (!date) return new Date().toISOString();
  if (date instanceof Date) return date.toISOString();
  if (typeof date === 'string') return date;
  return new Date().toISOString();
}

// Get all product blogs with product information
router.get("/", async (req: Request, res: Response<ProductBlogApiResponse[] | ProductBlogErrorApiResponse>) => {
  try {
    const blogs: ProductBlogWithProduct[] = await productBlogsStorage.getProductBlogs();
    const response: ProductBlogApiResponse[] = blogs.map(blog => ({
        id: blog.id,
        title: blog.title,
        slug: blog.slug,
        excerpt: blog.excerpt,
        content: blog.content,
        featuredImage: blog.featuredImageUrl,
        status: blog.status as "draft" | "published" | "archived",
        publishedAt: blog.publishedAt,
        metaTitle: blog.seoTitle,
        metaDescription: blog.seoDescription,
        tags: blog.tags || [],
        viewCount: blog.viewCount,
        productId: blog.productId,
        createdAt: toISOString(blog.createdAt),
        updatedAt: toISOString(blog.updatedAt),
        product: {
          id: blog.productId,
          name: blog.product.name,
          slug: blog.product.slug,
          featuredImage: blog.product.featuredImageUrl
        }
      }));
    res.json(response);
  } catch (error) {
    console.error("Error fetching product blogs:", error);
    res.status(500).json({ error: "Failed to fetch product blogs" });
  }
});

// Get product blog by ID
router.get("/:id", async (req: Request, res: Response<ProductBlogApiResponse | ProductBlogErrorApiResponse>) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid blog ID" });
    }

    const blog: ProductBlogWithProduct | null = await productBlogsStorage.getProductBlog(id);
    if (!blog) {
      return res.status(404).json({ error: "Product blog not found" });
    }

    const response: ProductBlogApiResponse = {
      id: blog.id,
      title: blog.title,
      slug: blog.slug,
      excerpt: blog.excerpt,
      content: blog.content,
      featuredImage: blog.featuredImageUrl,
      status: blog.status as "draft" | "published" | "archived",
      publishedAt: blog.publishedAt,
      metaTitle: blog.seoTitle,
      metaDescription: blog.seoDescription,
      tags: blog.tags || [],
      viewCount: blog.viewCount,
      productId: blog.productId,
      createdAt: toISOString(blog.createdAt),
      updatedAt: toISOString(blog.updatedAt),
      product: {
        id: blog.productId,
        name: blog.product.name,
        slug: blog.product.slug,
        featuredImage: blog.product.featuredImageUrl
      }
    };
    res.json(response);
  } catch (error) {
    console.error("Error fetching product blog:", error);
    res.status(500).json({ error: "Failed to fetch product blog" });
  }
});

// Get product blogs by product ID
router.get("/product/:productId", async (req: Request, res: Response) => {
  try {
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const blogs: ProductBlogWithProduct[] = await productBlogsStorage.getProductBlogsByProduct(productId);
    res.json(blogs);
  } catch (error) {
    console.error("Error fetching product blogs:", error);
    res.status(500).json({ error: "Failed to fetch product blogs" });
  }
});

// Create new product blog
router.post("/", 
  requireAuth, 
  async (req: Request<{}, ProductBlogApiResponse | ProductBlogErrorApiResponse, ProductBlogCreateApiRequest>, res: Response<ProductBlogApiResponse | ProductBlogErrorApiResponse>) => {
    // Manual validation
    const result = insertProductBlogSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Validation failed", details: result.error.issues });
    }
    try {
      const data: CreateProductBlogRequest = result.data;
      const blog: ProductBlogWithProduct = await productBlogsStorage.createProductBlog(data);
      
      const response: ProductBlogApiResponse = {
        id: blog.id,
        title: blog.title,
        slug: blog.slug,
        excerpt: blog.excerpt,
        content: blog.content,
        featuredImage: blog.featuredImage,
        status: blog.status,
        publishedAt: blog.publishedAt,
        metaTitle: blog.metaTitle,
        metaDescription: blog.metaDescription,
        tags: blog.tags,
        viewCount: blog.viewCount,
        productId: blog.productId,
        createdAt: blog.createdAt,
        updatedAt: blog.updatedAt,
        product: {
          id: blog.product.id,
          name: blog.product.name,
          slug: blog.product.slug,
          featuredImage: blog.product.featuredImage
        }
      };
      res.status(201).json(response);
    } catch (error) {
      console.error("Error creating product blog:", error);
      res.status(500).json({ error: "Failed to create product blog" });
    }
  }
);

// Update product blog
router.put("/:id", 
  requireAuth, 
  async (req: Request<{id: string}, ProductBlogApiResponse | ProductBlogErrorApiResponse, ProductBlogUpdateApiRequest>, res: Response<ProductBlogApiResponse | ProductBlogErrorApiResponse>) => {
    // Manual validation for partial update
    const result = insertProductBlogSchema.partial().safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Validation failed", details: result.error.issues });
    }
    
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid blog ID" });
      }

      const data: UpdateProductBlogRequest = { ...result.data, id };
      const blog: ProductBlogWithProduct | null = await productBlogsStorage.updateProductBlog(id, data);
      
      if (!blog) {
        return res.status(404).json({ error: "Product blog not found" });
      }

      const response: ProductBlogApiResponse = {
        id: blog.id,
        title: blog.title,
        slug: blog.slug,
        excerpt: blog.excerpt,
        content: blog.content,
        featuredImage: blog.featuredImageUrl,
        status: blog.status as "draft" | "published" | "archived",
        publishedAt: blog.publishedAt,
        metaTitle: blog.seoTitle,
        metaDescription: blog.seoDescription,
        tags: blog.tags || [],
        viewCount: blog.viewCount,
        productId: blog.productId,
        createdAt: toISOString(blog.createdAt),
        updatedAt: toISOString(blog.updatedAt),
        product: {
          id: blog.productId,
          name: blog.product.name,
          slug: blog.product.slug,
          featuredImage: blog.product.featuredImageUrl
        }
      };
      res.json(response);
    } catch (error) {
      console.error("Error updating product blog:", error);
      res.status(500).json({ error: "Failed to update product blog" });
    }
  }
);

// Delete product blog
router.delete("/:id", requireAuth, async (req: Request<{id: string}>, res: Response<ProductBlogDeleteApiResponse | ProductBlogErrorApiResponse>) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid blog ID" });
    }

    const success: boolean = await productBlogsStorage.deleteProductBlog(id);
    if (!success) {
      return res.status(404).json({ error: "Product blog not found" });
    }

    const response: ProductBlogDeleteApiResponse = { success: true };
    res.json(response);
  } catch (error) {
    console.error("Error deleting product blog:", error);
    res.status(500).json({ error: "Failed to delete product blog" });
  }
});

// Search product blogs
router.get("/search/:query", async (req: Request, res: Response) => {
  try {
    const query: string = req.params.query;
    const blogs: ProductBlogWithProduct[] = await productBlogsStorage.searchProductBlogs(query);
    res.json(blogs);
  } catch (error) {
    console.error("Error searching product blogs:", error);
    res.status(500).json({ error: "Failed to search product blogs" });
  }
});

// Increment view count
router.post("/:id/view", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid blog ID" });
    }

    await productBlogsStorage.incrementViewCount(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error incrementing view count:", error);
    res.status(500).json({ error: "Failed to increment view count" });
  }
});

export default router;