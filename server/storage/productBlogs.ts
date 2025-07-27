import { db } from "../db";
import { productBlogs, products, type ProductBlog, type InsertProductBlog } from "@shared/schema";
import { eq, desc, ilike, and, sql } from "drizzle-orm";
import type { 
  ProductBlogWithProduct, 
  CreateProductBlogRequest, 
  UpdateProductBlogRequest,
  ProductInfo
} from "../../types/productBlog";

export interface IProductBlogsStorage {
  getProductBlogs(): Promise<ProductBlogWithProduct[]>;
  getProductBlog(id: number): Promise<ProductBlogWithProduct | null>;
  getProductBlogBySlug(slug: string): Promise<ProductBlogWithProduct | null>;
  getProductBlogsByProduct(productId: number): Promise<ProductBlog[]>;
  createProductBlog(data: CreateProductBlogRequest): Promise<ProductBlog>;
  updateProductBlog(id: number, data: UpdateProductBlogRequest): Promise<ProductBlog | null>;
  deleteProductBlog(id: number): Promise<boolean>;
  searchProductBlogs(query: string): Promise<ProductBlogWithProduct[]>;
  incrementViewCount(id: number): Promise<void>;
}

export class DatabaseProductBlogsStorage implements IProductBlogsStorage {
  async getProductBlogs(): Promise<ProductBlogWithProduct[]> {
    try {
      // First get the blogs with raw SQL to ensure we get all fields
      const query = `
        SELECT 
          pb.id, pb.title, pb.slug, pb.excerpt, pb.content, pb.product_id as "productId",
          pb.status, pb.featured_image_url as "featuredImageUrl", pb.tags, 
          pb.seo_title as "seoTitle", pb.seo_description as "seoDescription",
          pb.published_at as "publishedAt", pb.view_count as "viewCount",
          pb.created_at as "createdAt", pb.updated_at as "updatedAt",
          p.name as "productName"
        FROM product_blogs pb
        INNER JOIN products p ON pb.product_id = p.id
        ORDER BY pb.created_at DESC
      `;
      
      const result = await db.execute(sql.raw(query));

      // Transform the result to match the expected interface
      return result.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        productId: row.productId,
        status: row.status,
        featuredImageUrl: row.featuredImageUrl,
        tags: row.tags || [],
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        publishedAt: row.publishedAt,
        viewCount: row.viewCount || 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        product: {
          name: row.productName || 'Unknown Product',
          slug: row.slug || '',
        } as ProductInfo,
      }));
    } catch (error) {
      console.error('Error fetching product blogs:', error);
      throw error;
    }
  }

  async getProductBlog(id: number): Promise<ProductBlogWithProduct | null> {
    try {
      const query = `
        SELECT 
          pb.id, pb.title, pb.slug, pb.excerpt, pb.content, pb.product_id as "productId",
          pb.status, pb.featured_image_url as "featuredImageUrl", pb.tags, 
          pb.seo_title as "seoTitle", pb.seo_description as "seoDescription",
          pb.published_at as "publishedAt", pb.view_count as "viewCount",
          pb.created_at as "createdAt", pb.updated_at as "updatedAt",
          p.name as "productName"
        FROM product_blogs pb
        INNER JOIN products p ON pb.product_id = p.id
        WHERE pb.id = $1
      `;
      
      const result = await db.execute(sql.raw(query.replace('$1', id.toString())));
      const rows = result.rows as any[];
      
      if (!rows.length) return null;
      
      const row = rows[0];
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        productId: row.productId,
        status: row.status,
        featuredImageUrl: row.featuredImageUrl,
        tags: row.tags || [],
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        publishedAt: row.publishedAt,
        viewCount: row.viewCount || 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        product: {
          name: row.productName || 'Unknown Product',
          slug: row.slug || '',
        } as ProductInfo,
      };
    } catch (error) {
      console.error('Error fetching product blog:', error);
      throw error;
    }
  }

  async getProductBlogBySlug(slug: string): Promise<ProductBlogWithProduct | null> {
    try {
      const query = `
        SELECT 
          pb.id, pb.title, pb.slug, pb.excerpt, pb.content, pb.product_id as "productId",
          pb.status, pb.featured_image_url as "featuredImageUrl", pb.tags, 
          pb.seo_title as "seoTitle", pb.seo_description as "seoDescription",
          pb.published_at as "publishedAt", pb.view_count as "viewCount",
          pb.created_at as "createdAt", pb.updated_at as "updatedAt",
          p.name as "productName"
        FROM product_blogs pb
        INNER JOIN products p ON pb.product_id = p.id
        WHERE pb.slug = $1
      `;
      
      const result = await db.execute(sql.raw(query.replace('$1', `'${slug}'`)));
      const rows = result.rows as any[];
      
      if (!rows.length) return null;
      
      const row = rows[0];
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        productId: row.productId,
        status: row.status,
        featuredImageUrl: row.featuredImageUrl,
        tags: row.tags || [],
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        publishedAt: row.publishedAt,
        viewCount: row.viewCount || 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        product: {
          name: row.productName || 'Unknown Product',
          slug: row.slug || '',
        } as ProductInfo,
      };
    } catch (error) {
      console.error('Error fetching product blog by slug:', error);
      throw error;
    }
  }

  async getProductBlogsByProduct(productId: number): Promise<ProductBlog[]> {
    return await db
      .select()
      .from(productBlogs)
      .where(eq(productBlogs.productId, productId))
      .orderBy(desc(productBlogs.createdAt));
  }

  async createProductBlog(data: CreateProductBlogRequest): Promise<ProductBlog> {
    const result = await db
      .insert(productBlogs)
      .values({
        ...data,
        publishedAt: data.status === "published" ? new Date() : null,
      })
      .returning();

    return result[0];
  }

  async updateProductBlog(id: number, data: UpdateProductBlogRequest): Promise<ProductBlog | null> {
    const updateData: any = { ...data };
    
    // Set publishedAt if status is being changed to published
    if (data.status === "published") {
      updateData.publishedAt = new Date();
    } else if (data.status === "draft" || data.status === "archived") {
      updateData.publishedAt = null;
    }

    const result = await db
      .update(productBlogs)
      .set(updateData)
      .where(eq(productBlogs.id, id))
      .returning();

    return result[0] || null;
  }

  async deleteProductBlog(id: number): Promise<boolean> {
    const result = await db
      .delete(productBlogs)
      .where(eq(productBlogs.id, id));

    return result.rowCount > 0;
  }

  async searchProductBlogs(query: string): Promise<(ProductBlog & { product: { name: string; slug: string } })[]> {
    try {
      const result = await db
        .select()
        .from(productBlogs)
        .innerJoin(products, eq(productBlogs.productId, products.id))
        .where(
          and(
            ilike(productBlogs.title, `%${query}%`),
            eq(productBlogs.status, "published")
          )
        )
        .orderBy(desc(productBlogs.createdAt));

      // Transform the result to match the expected interface
      return result.map((row: any) => ({
        id: row.product_blogs.id,
        title: row.product_blogs.title,
        slug: row.product_blogs.slug,
        excerpt: row.product_blogs.excerpt,
        content: row.product_blogs.content,
        productId: row.product_blogs.product_id,
        status: row.product_blogs.status,
        featuredImageUrl: row.product_blogs.featured_image_url,
        tags: row.product_blogs.tags,
        seoTitle: row.product_blogs.seo_title,
        seoDescription: row.product_blogs.seo_description,
        publishedAt: row.product_blogs.published_at,
        viewCount: row.product_blogs.view_count,
        createdAt: row.product_blogs.created_at,
        updatedAt: row.product_blogs.updated_at,
        product: {
          name: row.products.name,
          slug: row.products.slug,
        },
      }));
    } catch (error) {
      console.error('Error searching product blogs:', error);
      throw error;
    }
  }

  async incrementViewCount(id: number): Promise<void> {
    await db
      .update(productBlogs)
      .set({
        viewCount: sql`${productBlogs.viewCount} + 1`,
      })
      .where(eq(productBlogs.id, id));
  }
}

export class MemoryProductBlogsStorage implements IProductBlogsStorage {
  private productBlogs: ProductBlog[] = [];
  private nextId = 1;

  async getProductBlogs(): Promise<(ProductBlog & { product: { name: string; slug: string } })[]> {
    // Mock implementation for memory storage
    return this.productBlogs.map(blog => ({
      ...blog,
      product: { name: "Sample Product", slug: "sample-product" }
    }));
  }

  async getProductBlog(id: number): Promise<ProductBlog | null> {
    return this.productBlogs.find(blog => blog.id === id) || null;
  }

  async getProductBlogBySlug(slug: string): Promise<ProductBlog | null> {
    return this.productBlogs.find(blog => blog.slug === slug) || null;
  }

  async getProductBlogsByProduct(productId: number): Promise<ProductBlog[]> {
    return this.productBlogs.filter(blog => blog.productId === productId);
  }

  async createProductBlog(data: InsertProductBlog): Promise<ProductBlog> {
    const newBlog: ProductBlog = {
      id: this.nextId++,
      ...data,
      publishedAt: data.status === "published" ? new Date() : null,
      viewCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.productBlogs.push(newBlog);
    return newBlog;
  }

  async updateProductBlog(id: number, data: Partial<InsertProductBlog>): Promise<ProductBlog | null> {
    const index = this.productBlogs.findIndex(blog => blog.id === id);
    if (index === -1) return null;

    const updateData: any = { ...data };
    if (data.status === "published") {
      updateData.publishedAt = new Date();
    } else if (data.status === "draft" || data.status === "archived") {
      updateData.publishedAt = null;
    }

    this.productBlogs[index] = {
      ...this.productBlogs[index],
      ...updateData,
      updatedAt: new Date(),
    };

    return this.productBlogs[index];
  }

  async deleteProductBlog(id: number): Promise<boolean> {
    const index = this.productBlogs.findIndex(blog => blog.id === id);
    if (index === -1) return false;

    this.productBlogs.splice(index, 1);
    return true;
  }

  async searchProductBlogs(query: string): Promise<(ProductBlog & { product: { name: string; slug: string } })[]> {
    return this.productBlogs
      .filter(blog => 
        blog.title.toLowerCase().includes(query.toLowerCase()) && 
        blog.status === "published"
      )
      .map(blog => ({
        ...blog,
        product: { name: "Sample Product", slug: "sample-product" }
      }));
  }

  async incrementViewCount(id: number): Promise<void> {
    const blog = this.productBlogs.find(b => b.id === id);
    if (blog) {
      blog.viewCount++;
    }
  }
}