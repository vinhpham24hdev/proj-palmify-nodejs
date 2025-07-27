import { db } from "../db";
import { blogPosts, blogCategories, profiles } from "@shared/schema";
import { eq, desc, asc, like, and, sql } from "drizzle-orm";
import type { BlogPost, InsertBlogPost } from "@shared/schema";

export interface IBlogPostsStorage {
  getBlogPosts(page: number, limit: number, status?: string, categoryId?: number): Promise<{
    posts: (BlogPost & { 
      author: { firstName: string; lastName: string; email: string } | null;
      category: { name: string } | null;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  getPublishedPosts(page: number, limit: number, categoryId?: number): Promise<{
    posts: (BlogPost & { 
      author: { firstName: string; lastName: string; email: string } | null;
      category: { name: string } | null;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  getBlogPost(id: number): Promise<BlogPost | null>;
  getBlogPostBySlug(slug: string): Promise<BlogPost | null>;
  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  updateBlogPost(id: number, post: Partial<InsertBlogPost>): Promise<BlogPost | null>;
  deleteBlogPost(id: number): Promise<boolean>;
  incrementViewCount(id: number): Promise<void>;
}

export class DatabaseBlogPostsStorage implements IBlogPostsStorage {
  async getBlogPosts(page: number, limit: number, status?: string, categoryId?: number) {
    const offset = (page - 1) * limit;
    
    let query = db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        content: blogPosts.content,
        featuredImageUrl: blogPosts.featuredImageUrl,
        authorId: blogPosts.authorId,
        categoryId: blogPosts.categoryId,
        tags: blogPosts.tags,
        status: blogPosts.status,
        seoTitle: blogPosts.seoTitle,
        seoDescription: blogPosts.seoDescription,
        publishedAt: blogPosts.publishedAt,
        viewCount: blogPosts.viewCount,
        isActive: blogPosts.isActive,
        createdAt: blogPosts.createdAt,
        updatedAt: blogPosts.updatedAt,
        author: {
          firstName: profiles.firstName,
          lastName: profiles.lastName,
          email: profiles.email,
        },
        category: {
          name: blogCategories.name,
        },
      })
      .from(blogPosts)
      .leftJoin(profiles, eq(blogPosts.authorId, profiles.id))
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id));

    const conditions = [];
    
    if (status) {
      conditions.push(eq(blogPosts.status, status));
    }
    
    if (categoryId) {
      conditions.push(eq(blogPosts.categoryId, categoryId));
    }

    if (conditions.length > 0) {
      // @ts-ignore - Drizzle typing issue with multiple conditions
      query = query.where(and(...conditions));
    }

    const posts = await query
      .orderBy(desc(blogPosts.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    let countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(blogPosts);

    if (conditions.length > 0) {
      // @ts-ignore - Drizzle typing issue with multiple conditions
      countQuery = countQuery.where(and(...conditions));
    }

    const [{ count: total }] = await countQuery;
    const totalPages = Math.ceil(total / limit);

    return {
      posts,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getPublishedPosts(page: number, limit: number, categoryId?: number) {
    const offset = (page - 1) * limit;
    
    let query = db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        content: blogPosts.content,
        featuredImageUrl: blogPosts.featuredImageUrl,
        authorId: blogPosts.authorId,
        categoryId: blogPosts.categoryId,
        tags: blogPosts.tags,
        status: blogPosts.status,
        seoTitle: blogPosts.seoTitle,
        seoDescription: blogPosts.seoDescription,
        publishedAt: blogPosts.publishedAt,
        viewCount: blogPosts.viewCount,
        isActive: blogPosts.isActive,
        createdAt: blogPosts.createdAt,
        updatedAt: blogPosts.updatedAt,
        author: {
          firstName: profiles.firstName,
          lastName: profiles.lastName,
          email: profiles.email,
        },
        category: {
          name: blogCategories.name,
        },
      })
      .from(blogPosts)
      .leftJoin(profiles, eq(blogPosts.authorId, profiles.id))
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id));

    const conditions = [
      eq(blogPosts.status, 'published'),
      eq(blogPosts.isActive, true)
    ];
    
    if (categoryId) {
      conditions.push(eq(blogPosts.categoryId, categoryId));
    }

    const posts = await query
      .where(and(...conditions))
      .orderBy(desc(blogPosts.publishedAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    let countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(blogPosts)
      .where(and(...conditions));

    const [{ count: total }] = await countQuery;
    const totalPages = Math.ceil(total / limit);

    return {
      posts,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getBlogPost(id: number): Promise<BlogPost | null> {
    const result = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.id, id))
      .limit(1);

    return result[0] || null;
  }

  async getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
    const result = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.slug, slug))
      .limit(1);

    return result[0] || null;
  }

  async createBlogPost(post: InsertBlogPost): Promise<BlogPost> {
    const result = await db.insert(blogPosts).values({
      ...post,
      updatedAt: new Date(),
    }).returning();

    if (!result[0]) {
      throw new Error("Failed to create blog post");
    }

    return result[0];
  }

  async updateBlogPost(id: number, post: Partial<InsertBlogPost>): Promise<BlogPost | null> {
    const result = await db
      .update(blogPosts)
      .set({
        ...post,
        updatedAt: new Date(),
      })
      .where(eq(blogPosts.id, id))
      .returning();

    return result[0] || null;
  }

  async deleteBlogPost(id: number): Promise<boolean> {
    const result = await db.delete(blogPosts).where(eq(blogPosts.id, id));
    return result.rowCount > 0;
  }

  async incrementViewCount(id: number): Promise<void> {
    await db
      .update(blogPosts)
      .set({
        viewCount: sql`${blogPosts.viewCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(blogPosts.id, id));
  }
}

export const blogPostsStorage = new DatabaseBlogPostsStorage();