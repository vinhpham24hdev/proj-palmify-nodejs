// SERVER-SIDE PRODUCT BLOG TYPES
// These types are used by the backend API and storage layers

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
  createdAt: Date | null;
  updatedAt: Date | null;
}

// Product info for joins
export interface ProductInfo {
  name: string;
  slug: string;
  featuredImageUrl: string | null;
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

// Utility types for transformations
export type ProductBlogTransformer = {
  toApiResponse: (blog: ProductBlogWithProduct) => ProductBlogApiResponse;
  fromApiRequest: (request: ProductBlogCreateApiRequest) => CreateProductBlogRequest;
};