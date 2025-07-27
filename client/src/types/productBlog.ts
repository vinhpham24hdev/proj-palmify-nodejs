// Product Blog Types
// This file contains all TypeScript type definitions for the product blog system

// Database entity types
export interface ProductBlog {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  productId: number;
  status: 'draft' | 'published' | 'archived';
  featuredImageUrl: string | null;
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

// Product information for blog association
export interface ProductInfo {
  name: string;
  slug: string;
}

// Complete product blog with associated product info
export interface ProductBlogWithProduct extends ProductBlog {
  product: ProductInfo;
}

// Form data types for creating/editing product blogs
export interface ProductBlogFormData {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  productId: number | null;
  status: 'draft' | 'published' | 'archived';
  tags: string[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  featuredImageUrl?: string | null;
}

// API request/response types
export interface CreateProductBlogRequest extends ProductBlogFormData {}

export interface UpdateProductBlogRequest extends Partial<ProductBlogFormData> {
  id: number;
}

export interface ProductBlogResponse {
  success: boolean;
  productBlog?: ProductBlogWithProduct;
  error?: string;
}

export interface ProductBlogListResponse {
  success: boolean;
  productBlogs?: ProductBlogWithProduct[];
  total?: number;
  error?: string;
}

// STRICT API CONTRACT TYPES FOR MOBILE COMPATIBILITY
// These types define exact request/response structure to prevent breaking changes
export interface ProductBlogApiResponse {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  tags: string[];
  viewCount: number;
  productId: number;
  createdAt: string;
  updatedAt: string;
  product: {
    id: number;
    name: string;
    slug: string;
    featuredImage?: string | null;
  };
}

export interface ProductBlogCreateApiRequest {
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  featuredImage?: string | null;
  status: "draft" | "published" | "archived";
  publishedAt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags?: string[];
  productId: number;
}

export interface ProductBlogUpdateApiRequest {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content?: string;
  featuredImage?: string | null;
  status?: "draft" | "published" | "archived";
  publishedAt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags?: string[];
  productId?: number;
}

export interface ProductBlogDeleteApiResponse {
  success: boolean;
  message?: string;
}

export interface ProductBlogErrorApiResponse {
  error: string;
  details?: any;
}

// Filter and search types
export interface ProductBlogFilters {
  status?: 'all' | 'draft' | 'published' | 'archived';
  search?: string;
  productId?: number;
}

// Table display types
export interface ProductBlogTableData extends ProductBlogWithProduct {
  selected?: boolean;
}

// SEO and meta types
export interface ProductBlogSEO {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
}

// Content management types
export interface ProductBlogContent {
  html: string;
  text: string;
  wordCount: number;
  readingTime: number;
}

// Publishing and workflow types
export interface ProductBlogPublishing {
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  scheduledAt?: string;
  author?: string;
}

// Analytics and metrics types
export interface ProductBlogMetrics {
  viewCount: number;
  shareCount?: number;
  engagementRate?: number;
  avgTimeOnPage?: number;
}

// Validation and error types
export interface ProductBlogValidation {
  isValid: boolean;
  errors: {
    field: string;
    message: string;
  }[];
}

export interface ProductBlogError {
  code: string;
  message: string;
  field?: string;
}

// Event and action types
export type ProductBlogAction = 
  | 'create'
  | 'update' 
  | 'delete'
  | 'publish'
  | 'unpublish'
  | 'archive'
  | 'view';

export interface ProductBlogEvent {
  action: ProductBlogAction;
  blogId: number;
  userId?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

// Sort and order types
export type ProductBlogSortField = 
  | 'createdAt'
  | 'updatedAt'
  | 'publishedAt'
  | 'title'
  | 'viewCount'
  | 'status';

export type SortOrder = 'asc' | 'desc';

export interface ProductBlogSort {
  field: ProductBlogSortField;
  order: SortOrder;
}

// Pagination types
export interface ProductBlogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Complete query parameters for API endpoints
export interface ProductBlogQuery {
  filters?: ProductBlogFilters;
  sort?: ProductBlogSort;
  pagination?: Omit<ProductBlogPagination, 'total' | 'totalPages'>;
}