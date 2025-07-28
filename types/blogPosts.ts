import type { ParamsDictionary } from 'express-serve-static-core';
import type { BlogPost, InsertBlogPost } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface BlogPostModel extends BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImageUrl: string | null;
  authorId: string;
  categoryId: number | null;
  tags: string[];
  status: "draft" | "published" | "archived";
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: Date | null;
  viewCount: number;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface BlogPostWithAuthorAndCategory {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImageUrl: string | null;
  authorId: string;
  categoryId: number | null;
  tags: string[];
  status: string;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: Date | null;
  viewCount: number;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
  author: {
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  category: {
    name: string;
  } | null;
}

export interface BlogPostListResponse {
  posts: BlogPostWithAuthorAndCategory[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateBlogPostRequestBody {
  title: string;
  excerpt?: string;
  content: string;
  featuredImageUrl?: string;
  categoryId?: number;
  tags?: string[];
  status?: "draft" | "published" | "archived";
  seoTitle?: string;
  seoDescription?: string;
  isActive?: boolean;
}

export interface UpdateBlogPostRequestBody extends Partial<CreateBlogPostRequestBody> {
  slug?: string;
  publishedAt?: Date;
}

export interface DeleteBlogPostSuccessResponse {
  message: string;
}

export interface BlogPostErrorResponse {
  message: string;
  errors?: Array<{
    code: string;
    message: string;
    path: (string | number)[];
  }>;
}

// ==============================================
// GET /api/blog/posts - Get all blog posts (admin)
// ==============================================

export interface GetBlogPostsParams extends ParamsDictionary {}
export interface GetBlogPostsRequestBody {}
export interface GetBlogPostsQuery {
  page?: string;
  limit?: string;
  status?: string;
  categoryId?: string;
}
export type GetBlogPostsResponse = BlogPostListResponse | BlogPostErrorResponse;

// ==============================================
// GET /api/blog/posts/published - Get published posts (public)
// ==============================================

export interface GetPublishedBlogPostsParams extends ParamsDictionary {}
export interface GetPublishedBlogPostsRequestBody {}
export interface GetPublishedBlogPostsQuery {
  page?: string;
  limit?: string;
  categoryId?: string;
}
export type GetPublishedBlogPostsResponse = BlogPostListResponse | BlogPostErrorResponse;

// ==============================================
// GET /api/blog/posts/:id - Get specific blog post
// ==============================================

export interface GetBlogPostByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetBlogPostByIdRequestBody {}
export interface GetBlogPostByIdQuery {}
export type GetBlogPostByIdResponse = BlogPost | BlogPostErrorResponse;

// ==============================================
// GET /api/blog/posts/slug/:slug - Get blog post by slug (public)
// ==============================================

export interface GetBlogPostBySlugParams extends ParamsDictionary {
  slug: string;
}
export interface GetBlogPostBySlugRequestBody {}
export interface GetBlogPostBySlugQuery {}
export type GetBlogPostBySlugResponse = BlogPost | BlogPostErrorResponse;

// ==============================================
// POST /api/blog/posts - Create new blog post
// ==============================================

export interface PostBlogPostsParams extends ParamsDictionary {}
export interface PostBlogPostsRequestBody extends CreateBlogPostRequestBody {}
export interface PostBlogPostsQuery {}
export type PostBlogPostsResponse = BlogPost | BlogPostErrorResponse;

// ==============================================
// PUT /api/blog/posts/:id - Update blog post
// ==============================================

export interface PutBlogPostParams extends ParamsDictionary {
  id: string;
}
export interface PutBlogPostRequestBody extends UpdateBlogPostRequestBody {}
export interface PutBlogPostQuery {}
export type PutBlogPostResponse = BlogPost | BlogPostErrorResponse;

// ==============================================
// DELETE /api/blog/posts/:id - Delete blog post
// ==============================================

export interface DeleteBlogPostParams extends ParamsDictionary {
  id: string;
}
export interface DeleteBlogPostRequestBody {}
export interface DeleteBlogPostQuery {}
export type DeleteBlogPostResponse = DeleteBlogPostSuccessResponse | BlogPostErrorResponse;