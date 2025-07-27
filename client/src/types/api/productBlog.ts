// CLIENT-SIDE PRODUCT BLOG API TYPES
// These types define the exact API contract for frontend consumption

// API Response interfaces - STRICT CONTRACT FOR MOBILE COMPATIBILITY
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

// API Request interfaces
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