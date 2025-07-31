// SHARED PRODUCT BLOG TYPES
// Used by both client and server for consistency

// Base product blog interface matching database schema
export interface ProductBlog {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImageUrl: string | null;
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  tags: string[] | null;
  viewCount: number;
  productId: number;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}

// Product info for joins
export interface ProductInfo {
  name: string;
  slug: string;
  featuredImageUrl?: string | null;
}

// Product blog with associated product information
export interface ProductBlogWithProduct extends ProductBlog {
  product: ProductInfo;
}

// Request types for API endpoints
export interface CreateProductBlogRequest {
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  featuredImageUrl?: string | null;
  status: "draft" | "published" | "archived";
  publishedAt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  tags?: string[];
  productId: number;
}

export interface UpdateProductBlogRequest extends Partial<CreateProductBlogRequest> {
  id?: number;
}

// API Response types for strict contract enforcement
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

// List response with pagination
export interface ProductBlogListApiResponse {
  data: ProductBlogApiResponse[];
  total?: number;
  page?: number;
  limit?: number;
}

// Storage interface types
export interface IProductBlogsStorage {
  getProductBlogs(): Promise<ProductBlogWithProduct[]>;
  getProductBlog(id: number): Promise<ProductBlogWithProduct | null>;
  getProductBlogBySlug(slug: string): Promise<ProductBlogWithProduct | null>;
  getProductBlogsByProduct(productId: number): Promise<ProductBlogWithProduct[]>;
  createProductBlog(data: CreateProductBlogRequest): Promise<ProductBlogWithProduct>;
  updateProductBlog(id: number, data: UpdateProductBlogRequest): Promise<ProductBlogWithProduct | null>;
  deleteProductBlog(id: number): Promise<boolean>;
  searchProductBlogs(query: string): Promise<ProductBlogWithProduct[]>;
  incrementViewCount(id: number): Promise<void>;
}

// Frontend form types
export interface ProductBlogFormData {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  productId: number | null;
  status: "draft" | "published" | "archived";
  featuredImageUrl?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  tags: string[];
}

// Frontend table types
export interface ProductBlogTableData extends ProductBlogApiResponse {
  selected?: boolean;
}

// Frontend filter types
export interface ProductBlogFilters {
  search?: string;
  status?: 'all' | 'draft' | 'published' | 'archived';
  productId?: number;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// Query types for frontend filters and pagination
export interface ProductBlogQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'draft' | 'published' | 'archived';
  productId?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'viewCount';
  sortOrder?: 'asc' | 'desc';
}

// API endpoint definitions
export interface ProductBlogApiEndpoints {
  list: () => Promise<ProductBlogApiResponse[]>;
  get: (id: number) => Promise<ProductBlogApiResponse>;
  create: (data: ProductBlogCreateApiRequest) => Promise<ProductBlogApiResponse>;
  update: (id: number, data: ProductBlogUpdateApiRequest) => Promise<ProductBlogApiResponse>;
  delete: (id: number) => Promise<ProductBlogDeleteApiResponse>;
  search: (query: string) => Promise<ProductBlogApiResponse[]>;
  incrementView: (id: number) => Promise<{ success: boolean }>;
}

// HTTP method types for API calls
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface ApiRequest<T = any> {
  method: ApiMethod;
  url: string;
  data?: T;
  params?: Record<string, string | number>;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
}

// Error handling types
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

// Utility types for transformations
export type ProductBlogTransformer = {
  toApiResponse: (blog: ProductBlogWithProduct) => ProductBlogApiResponse;
  fromApiRequest: (request: ProductBlogCreateApiRequest) => CreateProductBlogRequest;
};