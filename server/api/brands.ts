import type { Request, Response, Application } from "express";
import * as express from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { insertBrandSchema } from "../../shared/schema";
import { ZodError } from "zod";
import { deleteFile, extractFilePathFromUrl, STORAGE_BUCKETS } from "../supabase";
import { brandsStorage, BrandProductsSortBy, BrandProductsSortOrder } from '../storage/brands';
import {
  // Get all brands
  GetBrandsParams, GetBrandsResponse, GetBrandsRequestBody, GetBrandsQuery,
  // Get single brand
  GetBrandByIdParams, GetBrandByIdResponse, GetBrandByIdRequestBody, GetBrandByIdQuery,
  // Create new brand
  PostBrandsParams, PostBrandsResponse, PostBrandsRequestBody, PostBrandsQuery,
  // Update brand
  PatchBrandParams, PatchBrandResponse, PatchBrandRequestBody, PatchBrandQuery,
  // Delete brand
  DeleteBrandParams, DeleteBrandResponse, DeleteBrandRequestBody, DeleteBrandQuery,
  // Get products by brand
  GetBrandProductsParams, GetBrandProductsResponse, GetBrandProductsRequestBody, GetBrandProductsQuery,
  // Get categories for brand
  GetBrandCategoriesParams, GetBrandCategoriesResponse, GetBrandCategoriesRequestBody, GetBrandCategoriesQuery
} from '../../types/brands';

const router = express.Router();

// Helper function for Zod error handling
function handleZodError(error: ZodError, res: Response) {
  console.error("Validation error:", error);
  res.status(400).json({ 
    message: "Validation error",
    details: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
  });
}

// GET /api/brands - Get all brands
router.get<GetBrandsParams, GetBrandsResponse, GetBrandsRequestBody, GetBrandsQuery>("/", async (req: Request<GetBrandsParams, GetBrandsResponse, GetBrandsRequestBody, GetBrandsQuery>, res: Response<GetBrandsResponse>) => {
  try {
    const brands = await brandsStorage.getBrands();
    res.json(brands as GetBrandsResponse);
  } catch (error) {
    console.error("Error fetching brands:", error);
    res.status(500).json({ message: "Failed to fetch brands" });
  }
});

// GET /api/brands/:id - Get single brand
router.get<GetBrandByIdParams, GetBrandByIdResponse, GetBrandByIdRequestBody, GetBrandByIdQuery>("/:id", async (req: Request<GetBrandByIdParams, GetBrandByIdResponse, GetBrandByIdRequestBody, GetBrandByIdQuery>, res: Response<GetBrandByIdResponse>) => {
  try {
    const id = parseInt(req.params.id);
    const brand = await brandsStorage.getBrand(id);
    
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }
    
    res.json(brand as GetBrandByIdResponse);
  } catch (error) {
    console.error("Error fetching brand:", error);
    res.status(500).json({ message: "Failed to fetch brand" });
  }
});

// POST /api/brands - Create new brand
router.post<PostBrandsParams, PostBrandsResponse, PostBrandsRequestBody, PostBrandsQuery>("/", async (req: Request<PostBrandsParams, PostBrandsResponse, PostBrandsRequestBody, PostBrandsQuery>, res: Response<PostBrandsResponse>) => {
  try {
    console.log("Brand creation request body:", req.body);
    const validatedData = insertBrandSchema.parse(req.body);
    console.log("Validated data:", validatedData);
    const brand = await brandsStorage.createBrand(validatedData);
    
    res.status(201).json(brand as PostBrandsResponse);
  } catch (error) {
    console.error("Brand creation error:", error);
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    res.status(500).json({ message: "Failed to create brand" });
  }
});

// PATCH /api/brands/:id - Update brand
router.patch<PatchBrandParams, PatchBrandResponse, PatchBrandRequestBody, PatchBrandQuery>("/:id", async (req: Request<PatchBrandParams, PatchBrandResponse, PatchBrandRequestBody, PatchBrandQuery>, res: Response<PatchBrandResponse>) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertBrandSchema.partial().parse(req.body);
    
    // Get current brand to check for existing image
    const currentBrand = await brandsStorage.getBrand(id);
    if (!currentBrand) {
      return res.status(404).json({ message: "Brand not found" });
    }
    
    // If updating image URL and there's an old image, delete it from storage
    if ((validatedData as any).imageUrl && currentBrand.imageUrl && 
        (validatedData as any).imageUrl !== currentBrand.imageUrl) {
      try {
        const oldImagePath = extractFilePathFromUrl(currentBrand.imageUrl, STORAGE_BUCKETS.BRANDS);
        if (oldImagePath) {
          await deleteFile(STORAGE_BUCKETS.BRANDS, oldImagePath);
          console.log('Deleted old brand image:', oldImagePath);
        }
      } catch (deleteError) {
        console.warn('Failed to delete old brand image:', deleteError);
        // Continue with update even if deletion fails
      }
    }
    
    const brand = await brandsStorage.updateBrand(id, validatedData);
    res.json(brand as PatchBrandResponse);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleZodError(error, res);
    }
    console.error("Error updating brand:", error);
    res.status(500).json({ message: "Failed to update brand" });
  }
});

// DELETE /api/brands/:id - Delete brand
router.delete<DeleteBrandParams, DeleteBrandResponse, DeleteBrandRequestBody, DeleteBrandQuery>("/:id", async (req: Request<DeleteBrandParams, DeleteBrandResponse, DeleteBrandRequestBody, DeleteBrandQuery>, res: Response<DeleteBrandResponse>) => {
  try {
    const id = parseInt(req.params.id);
    const brand = await brandsStorage.getBrand(id);
    
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }
    
    // Delete associated image from storage before deleting brand
    if (brand.imageUrl) {
      try {
        const imagePath = extractFilePathFromUrl(brand.imageUrl, STORAGE_BUCKETS.BRANDS);
        if (imagePath) {
          await deleteFile(STORAGE_BUCKETS.BRANDS, imagePath);
          console.log('Deleted brand image:', imagePath);
        }
      } catch (deleteError) {
        console.warn('Failed to delete brand image:', deleteError);
        // Continue with brand deletion even if image deletion fails
      }
    }
    
    await brandsStorage.deleteBrand(id);
    
    res.json({ message: "Brand deleted successfully" } as DeleteBrandResponse);
  } catch (error) {
    console.error("Error deleting brand:", error);
    res.status(500).json({ message: "Failed to delete brand" });
  }
});

// GET /api/brands/:brandId/products - Get products by brand with optional category filtering and pagination
router.get<GetBrandProductsParams, GetBrandProductsResponse, GetBrandProductsRequestBody, GetBrandProductsQuery>("/:brandId/products", async (req: Request<GetBrandProductsParams, GetBrandProductsResponse, GetBrandProductsRequestBody, GetBrandProductsQuery>, res: Response<GetBrandProductsResponse>) => {
  try {
    const brandId = parseInt(req.params.brandId);
    
    // Validate brand exists first
    const brand = await brandsStorage.getBrand(brandId);
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    // Parse query parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
    const sortBy = req.query.sortBy as string || 'name';
    const sortOrder = req.query.sortOrder as string || 'asc';

    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({ message: "Page must be greater than 0" });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({ message: "Limit must be between 1 and 100" });
    }

    // Get brand products with optional category filter, pagination, and sorting
    const result = await brandsStorage.getBrandProducts(brandId, {
      page,
      limit,
      categoryId,
      sortBy: sortBy as BrandProductsSortBy,
      sortOrder: sortOrder as BrandProductsSortOrder
    });

    res.json(result as GetBrandProductsResponse);
  } catch (error) {
    console.error("Error fetching brand products:", error);
    res.status(500).json({ message: "Failed to fetch brand products" });
  }
});

// GET /api/brands/:brandId/categories - Get categories for a specific brand (mobile API)
router.get<GetBrandCategoriesParams, GetBrandCategoriesResponse, GetBrandCategoriesRequestBody, GetBrandCategoriesQuery>("/:brandId/categories", async (req: Request<GetBrandCategoriesParams, GetBrandCategoriesResponse, GetBrandCategoriesRequestBody, GetBrandCategoriesQuery>, res: Response<GetBrandCategoriesResponse>) => {
  try {
    const brandId = parseInt(req.params.brandId);
    
    if (isNaN(brandId)) {
      return res.status(400).json({ message: "Invalid brand ID" });
    }

    // First check if brand exists
    const brand = await db.execute(sql`
      SELECT id FROM brands WHERE id = ${brandId}
    `);
    
    if (!brand.rows.length) {
      return res.status(404).json({ message: "Brand not found" });
    }
    
    // Get categories using direct SQL query for better performance
    const brandCategories = await db.execute(sql`
      SELECT DISTINCT c.id, c.name, c.description, c.image_url, c.is_active, c.created_at
      FROM categories c
      JOIN product_categories pc ON c.id = pc.category_id
      JOIN products p ON p.id = pc.product_id
      WHERE p.brand_id = ${brandId}
      ORDER BY c.name
    `);
    
    // Transform database field names to camelCase for mobile app compatibility
    const formattedCategories = brandCategories.rows.map((category: any) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      imageUrl: category.image_url,
      isActive: category.is_active,
      createdAt: category.created_at
    }));
    
    res.json(formattedCategories as GetBrandCategoriesResponse);
  } catch (error) {
    console.error("Error getting brand categories:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export function registerBrandsRoutes(app: Application) {
  app.use("/api/brands", router);
}