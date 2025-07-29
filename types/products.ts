// Types for Products API
import { ParamsDictionary } from 'express-serve-static-core';

// Database Models (from shared schema)
export interface ProductModel {
  id: number;
  name: string;
  description: string | null;
  price: number; // Using number to match database
  comparePrice: number | null;
  cost: number | null;
  sku: string | null;
  barcode: string | null;
  stockQuantity: number;
  lowStockThreshold: number | null;
  weight: number | null;
  weightUnit: string | null;
  dimensions: string | null;
  imageUrl: string | null;
  additionalImages: string[] | null;
  categoryId: number | null;
  brandId: number | null;
  collectionId: number | null;
  collections: string | null;
  tags: string[] | null;
  isActive: boolean;
  isFeatured: boolean;
  type: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  searchTerms: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  // Enhanced fields from storage
  brand?: string | null;
  categories?: Array<{ id: number; name: string }>;
}

// Paginated Products Response
export interface PaginatedProductsModel {
  products: ProductModel[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Shop Products Response (public endpoint format)
export interface ShopProductsModel {
  products: ProductModel[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Request/Response Body Types
export interface CreateProductRequestBody {
  name: string;
  description?: string;
  price: number;
  comparePrice?: number;
  cost?: number;
  sku?: string;
  barcode?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  weight?: number;
  weightUnit?: string;
  dimensions?: string;
  imageUrl?: string;
  additionalImages?: string[];
  categoryId?: number;
  brandId?: number;
  collectionId?: number;
  collections?: string;
  tags?: string[];
  type?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  searchTerms?: string;
  selectedCategories?: number[];
}

export interface UpdateProductRequestBody {
  name?: string;
  description?: string;
  price?: number;
  comparePrice?: number;
  cost?: number;
  sku?: string;
  barcode?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  weight?: number;
  weightUnit?: string;
  dimensions?: string;
  imageUrl?: string;
  additionalImages?: string[];
  categoryId?: number;
  brandId?: number;
  collectionId?: number;
  collections?: string;
  tags?: string[];
  type?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  searchTerms?: string;
  selectedCategories?: number[];
}

// Success Response Types
export interface ProductSuccessResponse {
  success: true;
  data: ProductModel;
}

export interface PaginatedProductsSuccessResponse {
  success: true;
  data: PaginatedProductsModel;
}

export interface ShopProductsSuccessResponse {
  success: true;
  data: ShopProductsModel;
}

export interface DeleteProductSuccessResponse {
  success: true;
  message: string;
}

// Error Response Types
export interface ProductErrorResponse {
  success: false;
  error: string;
  message?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// Union Response Types
export type GetProductsResponse = PaginatedProductsModel | ProductErrorResponse;
export type GetProductResponse = ProductModel | ProductErrorResponse;
export type CreateProductResponse = ProductModel | ProductErrorResponse;
export type UpdateProductResponse = ProductModel | ProductErrorResponse;
export type DeleteProductResponse = ProductErrorResponse | void;
export type GetShopProductsResponse = ShopProductsModel | ProductErrorResponse;

// Express Parameter Types
export interface ProductIdParams extends ParamsDictionary {
  id: string;
}

// GET /api/products
export interface GetProductsParams extends ParamsDictionary {}
export interface GetProductsRequestBody {}
export interface GetProductsQuery {
  page?: string;
  limit?: string;
  search?: string;
  category?: string;
  brand?: string;
  collection?: string;
  sortBy?: string;
  sortOrder?: string;
  collectionId?: string;
}

// GET /api/products/:id
export interface GetProductParams extends ProductIdParams {}
export interface GetProductRequestBody {}
export interface GetProductQuery {}

// POST /api/products
export interface CreateProductParams extends ParamsDictionary {}
export interface CreateProductQuery {}
export interface PostProductParams extends ParamsDictionary {}
export interface PostProductQuery {}

// PATCH /api/products/:id  
export interface UpdateProductParams extends ProductIdParams {}
export interface UpdateProductQuery {}
export interface PatchProductParams extends ProductIdParams {}
export interface PatchProductQuery {}

// DELETE /api/products/:id
export interface DeleteProductParams extends ProductIdParams {}
export interface DeleteProductRequestBody {}
export interface DeleteProductQuery {}

// GET /api/shop/products
export interface GetShopProductsParams extends ParamsDictionary {}
export interface GetShopProductsRequestBody {}
export interface GetShopProductsQuery {
  page?: string;
  limit?: string;
  search?: string;
  category?: string;
  categoryId?: string;
  brand?: string;
  collection?: string;
  sortBy?: string;
  sortOrder?: string;
}

// GET /api/shop/products/:id
export interface GetShopProductParams extends ProductIdParams {}
export interface GetShopProductRequestBody {}
export interface GetShopProductQuery {}

// Storage Interface Types
export interface ProductsStorageInterface {
  getProducts(): Promise<ProductModel[]>;
  getProduct(id: number): Promise<ProductModel | undefined>;
  createProduct(productData: CreateProductRequestBody): Promise<ProductModel>;
  updateProduct(id: number, productData: Partial<UpdateProductRequestBody>): Promise<ProductModel | undefined>;
  deleteProduct(id: number): Promise<boolean>;
  getProductsByCollection(collectionId: number): Promise<ProductModel[]>;
  getProductsWithPagination(params: {
    page: number;
    limit: number;
    search: string;
    category: string;
    brand: string;
    collection: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<PaginatedProductsModel>;
  createProductCategories(productId: number, categoryIds: number[]): Promise<void>;
  clearProductCategories(productId: number): Promise<void>;
}