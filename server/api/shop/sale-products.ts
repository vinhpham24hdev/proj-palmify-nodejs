import express, { Request, Response } from 'express';
import { saleProductsStorage, SaleProductsFilters, SortBy, SortOrder } from '../../storage/saleProductsStorage';

const router = express.Router();

/**
 * GET /api/shop/sale-products - Get all products on sale
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    // Parse and validate query parameters with strict typing
    const page: number = parseInt(req.query.page as string) || 1;
    const limit: number = Math.min(parseInt(req.query.limit as string) || 20, 100); // Max 100 items
    const sortBy: SortBy = (req.query.sortBy as SortBy) || 'createdAt';
    const sortOrder: SortOrder = (req.query.sortOrder as SortOrder) || 'desc';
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

    const filters: SaleProductsFilters = {
      page,
      limit,
      sortBy,
      sortOrder,
      brandId,
      categoryId
    };

    const result = await saleProductsStorage.getSaleProducts(filters);
    res.json(result);

  } catch (error) {
    console.error('Error fetching sale products:', error);
    res.status(500).json({
      error: 'Failed to fetch sale products',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});



/**
 * GET /api/shop/sale-products/categories - Get categories that have products on sale
 */
router.get('/categories', async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await saleProductsStorage.getCategoriesWithSaleProducts();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching sale product categories:', error);
    res.status(500).json({ 
      error: 'Failed to fetch sale product categories',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;