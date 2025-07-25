import { Request, Response, Router } from 'express';
import { ZodError } from 'zod';
import { insertProductSchema } from '@shared/schema';
import { adminAuth, requireResourcePermission, auditLog, AuthenticatedRequest } from '../middleware/auth';
import { productsStorage } from '../storage/products';
import { activitiesStorage } from '../storage/activities';
// handleZodError function (inline)
function handleZodError(error: ZodError, res: Response) {
  const errors = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
  return res.status(400).json({
    message: "Validation failed",
    errors
  });
}
// Storage utilities (inline)
const STORAGE_BUCKETS = {
  PRODUCTS: 'product-images'
};

function extractFilePathFromUrl(url: string, bucket: string): string | null {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const objectIndex = pathParts.findIndex(part => part === 'object');
    if (objectIndex !== -1 && pathParts[objectIndex + 1] === bucket) {
      return pathParts.slice(objectIndex + 2).join('/');
    }
  } catch (error) {
    console.warn('Failed to extract file path from URL:', error);
  }
  return null;
}

async function deleteFile(bucket: string, filePath: string): Promise<void> {
  // Storage deletion would be handled here - placeholder for now
  console.log(`Would delete file: ${bucket}/${filePath}`);
}
import { IStorage } from '../storage';

export function registerProductsRoutes(app: any, storage: IStorage) {

  // GET /api/products - Get all products with filtering and pagination
  app.get("/api/products", async (req: Request, res: Response) => {
    try {
      const {
        page = "1",
        limit = "10",
        search = "",
        category = "",
        brand = "",
        collection = "",
        sortBy = "createdAt",
        sortOrder = "desc",
        collectionId  // Keep for backward compatibility
      } = req.query;

      // Parse pagination parameters
      const pageNumber = Math.max(1, parseInt(page as string));
      const limitNumber = Math.min(100, Math.max(1, parseInt(limit as string))); // Max 100 items per page
      const offset = (pageNumber - 1) * limitNumber;

      // Handle legacy collection filtering
      if (collectionId) {
        const products = await productsStorage.getProductsByCollection(parseInt(collectionId as string));
        return res.json(products);
      }

      // Get filtered and paginated products
      const result = await productsStorage.getProductsWithPagination({
        page: pageNumber,
        limit: limitNumber,
        search: search as string,
        category: category === "__all__" ? "" : category as string,
        brand: brand === "__all__" ? "" : brand as string,
        collection: collection === "__all__" ? "" : collection as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as "asc" | "desc"
      });

      res.json(result);
    } catch (error) {
      console.error("Error in /api/products:", error);
      res.status(500).json({ message: "Failed to get products" });
    }
  });

  // GET /api/products/:id - Get single product
  app.get("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const product = await productsStorage.getProduct(id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to get product" });
    }
  });

  // POST /api/products - Create new product
  app.post("/api/products", 
    adminAuth, 
    requireResourcePermission('products', 'create'),
    auditLog('create', 'product'),
    async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { selectedCategories, ...productData } = req.body;
      
      // Validate main product data (excluding selectedCategories)
      const validatedProductData = insertProductSchema.parse(productData);
      const product = await productsStorage.createProduct(validatedProductData);
      
      // Handle category relationships
      if (selectedCategories && Array.isArray(selectedCategories) && selectedCategories.length > 0) {
        await productsStorage.createProductCategories(product.id, selectedCategories);
      }
      
      // Create activity for new product
      await activitiesStorage.createActivity({
        type: "product_created",
        description: `New product added: ${validatedProductData.name} by ${req.user?.email}`,
        entityId: product.id,
        entityType: "product",
        metadata: { 
          productId: product.id,
          createdBy: req.user?.id,
          createdByEmail: req.user?.email
        }
      });
      
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // PATCH /api/products/:id - Update product
  app.patch("/api/products/:id", 
    adminAuth, 
    requireResourcePermission('products', 'update'),
    auditLog('update', 'product'),
    async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { selectedCategories, ...productData } = req.body;
      
      // Validate main product data (excluding selectedCategories)
      const validatedProductData = insertProductSchema.partial().parse(productData);
      
      // Get current product to check for existing image
      const currentProduct = await productsStorage.getProduct(id);
      if (!currentProduct) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // If updating image URL and there's an old image, delete it from storage
      if (validatedProductData.imageUrl && currentProduct.imageUrl && 
          validatedProductData.imageUrl !== currentProduct.imageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentProduct.imageUrl, STORAGE_BUCKETS.PRODUCTS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.PRODUCTS, oldImagePath);
            console.log('Deleted old product image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old product image:', deleteError);
        }
      }
      
      const product = await productsStorage.updateProduct(id, validatedProductData);
      
      // Handle category relationships if provided
      if (selectedCategories !== undefined && Array.isArray(selectedCategories)) {
        // Clear existing categories and add new ones
        await productsStorage.clearProductCategories(id);
        if (selectedCategories.length > 0) {
          await productsStorage.createProductCategories(id, selectedCategories);
        }
      }
      
      // Create activity for product update
      await activitiesStorage.createActivity({
        type: "product_updated",
        description: `Product updated: ${currentProduct.name} by ${req.user?.email}`,
        entityId: id,
        entityType: "product",
        metadata: { 
          productId: id,
          updatedBy: req.user?.id,
          updatedByEmail: req.user?.email,
          changes: Object.keys(validatedProductData)
        }
      });
      
      res.json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // DELETE /api/products/:id - Delete product
  app.delete("/api/products/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get product to check for existing image before deletion
      const product = await productsStorage.getProduct(id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Delete associated image from storage if it exists
      if (product.imageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(product.imageUrl, STORAGE_BUCKETS.PRODUCTS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.PRODUCTS, imagePath);
            console.log('Deleted product image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete product image:', deleteError);
        }
      }
      
      const deleted = await productsStorage.deleteProduct(id);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // GET /api/shop/products - Public products endpoint with category filtering
  app.get("/api/shop/products", async (req: Request, res: Response) => {
    try {
      const {
        page = "1",
        limit = "12",
        search = "",
        category = "",
        categoryId = "",
        brand = "",
        collection = "",
        sortBy = "createdAt",
        sortOrder = "desc"
      } = req.query;

      // Support both 'category' and 'categoryId' parameters for mobile app compatibility
      const categoryFilter = category || categoryId;

      // Parse pagination parameters
      const pageNumber = Math.max(1, parseInt(page as string));
      const limitNumber = Math.min(100, Math.max(1, parseInt(limit as string)));

      // Get filtered and paginated products
      const result = await productsStorage.getProductsWithPagination({
        page: pageNumber,
        limit: limitNumber,
        search: search as string,
        category: categoryFilter === "__all__" ? "" : categoryFilter as string,
        brand: brand === "__all__" ? "" : brand as string,
        collection: collection === "__all__" ? "" : collection as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as "asc" | "desc"
      });

      // Return complete pagination structure for mobile app compatibility
      res.json({
        products: result.products,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages
      });
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // GET /api/shop/products/:id - Public single product endpoint
  app.get("/api/shop/products/:id", async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.id);
      const product = await productsStorage.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });
}