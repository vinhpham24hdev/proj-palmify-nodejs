import express, { Request, Response } from 'express';
import { newProductsStorage, NewProductsFilters, NewProductsSortBy, NewProductsSortOrder } from '../../storage/newProductsStorage';

const router = express.Router();

/**
 * GET /api/shop/new-products/categories - Get categories with new products
 */
router.get('/categories', async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await newProductsStorage.getNewProductsCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching new products categories:', error);
    res.status(500).json({
      error: 'Failed to fetch new products categories',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/shop/new-products - Get products uploaded within the last month
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    // Parse and validate query parameters with strict typing
    const page: number = parseInt(req.query.page as string) || 1;
    const limit: number = Math.min(parseInt(req.query.limit as string) || 20, 100); // Max 100 items
    const sortBy: NewProductsSortBy = (req.query.sortBy as NewProductsSortBy) || 'newest';
    const sortOrder: NewProductsSortOrder = (req.query.sortOrder as NewProductsSortOrder) || 'desc';
    const brandId: number | undefined = req.query.brandId ? parseInt(req.query.brandId as string) : undefined;
    const categoryId: number | undefined = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;

    // Validate page and limit
    if (page < 1) {
      res.status(400).json({
        error: 'Invalid pagination',
        message: 'Page must be greater than 0'
      });
      return;
    }

    if (limit < 1) {
      res.status(400).json({
        error: 'Invalid pagination', 
        message: 'Limit must be greater than 0'
      });
      return;
    }

    const filters: NewProductsFilters = {
      page,
      limit,
      sortBy,
      sortOrder,
      brandId,
      categoryId
    };

    const result = await newProductsStorage.getNewProducts(filters);
    res.json(result);

  } catch (error) {
    console.error('Error fetching new products:', error);
    res.status(500).json({
      error: 'Failed to fetch new products',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;