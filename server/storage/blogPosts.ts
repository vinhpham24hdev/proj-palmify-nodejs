import { db } from "../db";
import { blogPosts, blogCategories, profiles } from "@shared/schema";
import { eq, desc, asc, and, like, isNull, sql } from "drizzle-orm";
import type { BlogPost, InsertBlogPost, BlogCategory } from "@shared/schema";

export interface IBlogPostsStorage {
  getBlogPosts(page?: number, limit?: number, status?: string, categoryId?: number): Promise<{
    posts: (BlogPost & { author: { firstName: string; lastName: string; email: string } | null; category: { name: string } | null })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  getBlogPost(id: number): Promise<BlogPost & { author: { firstName: string; lastName: string; email: string } | null; category: { name: string } | null } | null>;
  getBlogPostBySlug(slug: string): Promise<BlogPost & { author: { firstName: string; lastName: string; email: string } | null; category: { name: string } | null } | null>;
  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  updateBlogPost(id: number, post: Partial<InsertBlogPost>): Promise<BlogPost | null>;
  deleteBlogPost(id: number): Promise<boolean>;
  incrementViewCount(id: number): Promise<void>;
  getPublishedPosts(page?: number, limit?: number, categoryId?: number): Promise<{
    posts: (BlogPost & { author: { firstName: string; lastName: string; email: string } | null; category: { name: string } | null })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
}

export class DatabaseBlogPostsStorage implements IBlogPostsStorage {
  async getBlogPosts(page = 1, limit = 10, status?: string, categoryId?: number) {
    const offset = (page - 1) * limit;
    
    let whereConditions = [];
    
    if (status && status !== 'all') {
      whereConditions.push(eq(blogPosts.status, status));
    }
    
    if (categoryId) {
      whereConditions.push(eq(blogPosts.categoryId, categoryId));
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    const posts = await db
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
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(whereClause)
      .orderBy(desc(blogPosts.createdAt))
      .limit(limit)
      .offset(offset);

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(blogPosts)
      .where(whereClause);
    
    const total = totalResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      posts,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getBlogPost(id: number) {
    const result = await db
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
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(eq(blogPosts.id, id))
      .limit(1);

    return result[0] || null;
  }

  async getBlogPostBySlug(slug: string) {
    const result = await db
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
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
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
      })
      .where(eq(blogPosts.id, id));
  }

  async getPublishedPosts(page = 1, limit = 10, categoryId?: number) {
    const offset = (page - 1) * limit;
    
    let whereConditions = [eq(blogPosts.status, 'published'), eq(blogPosts.isActive, true)];
    
    if (categoryId) {
      whereConditions.push(eq(blogPosts.categoryId, categoryId));
    }

    const whereClause = and(...whereConditions);

    const posts = await db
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
      .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
      .where(whereClause)
      .orderBy(desc(blogPosts.publishedAt))
      .limit(limit)
      .offset(offset);

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(blogPosts)
      .where(whereClause);
    
    const total = totalResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      posts,
      total,
      page,
      limit,
      totalPages,
    };
  }
}

export const blogPostsStorage = new DatabaseBlogPostsStorage();