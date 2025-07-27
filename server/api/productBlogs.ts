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
  ProductBlogResponse,
  ProductBlogListResponse
} from "../../types/productBlog";

const router = Router();
const productBlogsStorage = new DatabaseProductBlogsStorage();

// Get all product blogs with product information
router.get("/", async (req: Request, res: Response) => {
  try {
    const blogs: ProductBlogWithProduct[] = await productBlogsStorage.getProductBlogs();
    res.json(blogs);
  } catch (error) {
    console.error("Error fetching product blogs:", error);
    res.status(500).json({ error: "Failed to fetch product blogs" });
  }
});

// Get product blog by ID
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid blog ID" });
    }

    const blog: ProductBlogWithProduct | null = await productBlogsStorage.getProductBlog(id);
    if (!blog) {
      return res.status(404).json({ error: "Product blog not found" });
    }

    res.json(blog);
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
  async (req: Request, res: Response) => {
    // Manual validation
    const result = insertProductBlogSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Validation failed", details: result.error.issues });
    }
    try {
      const data: CreateProductBlogRequest = result.data;
      const blog: ProductBlogWithProduct = await productBlogsStorage.createProductBlog(data);
      
      res.status(201).json(blog);
    } catch (error) {
      console.error("Error creating product blog:", error);
      res.status(500).json({ error: "Failed to create product blog" });
    }
  }
);

// Update product blog
router.put("/:id", 
  requireAuth, 
  async (req: Request, res: Response) => {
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

      res.json(blog);
    } catch (error) {
      console.error("Error updating product blog:", error);
      res.status(500).json({ error: "Failed to update product blog" });
    }
  }
);

// Delete product blog
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid blog ID" });
    }

    const success: boolean = await productBlogsStorage.deleteProductBlog(id);
    if (!success) {
      return res.status(404).json({ error: "Product blog not found" });
    }

    res.json({ success: true });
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