import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import {
  // Express Parameter Types
  CategoriesParams, CategoriesResponse, CategoriesRequestBody, CategoriesQuery,
  ProductsParams, ProductsResponse, ProductsRequestBody, ProductsQuery,
  ProductParams, ProductResponse, ProductRequestBody, ProductQuery,
  PaymentMethodsParams, PaymentMethodsResponse, PaymentMethodsRequestBody, PaymentMethodsQuery,
  AutomaticDiscountsParams, AutomaticDiscountsResponse, AutomaticDiscountsRequestBody, AutomaticDiscountsQuery,
  TestValidationParams, TestValidationResponse, TestValidationRequestBody, TestValidationQuery,
  AvailableDiscountsParams, AvailableDiscountsResponse, AvailableDiscountsRequestBody, AvailableDiscountsQuery,
  ApplyDiscountsParams, ApplyDiscountsResponse, ApplyDiscountsRequestBody, ApplyDiscountsQuery,
  CalculateOrderTotalParams, CalculateOrderTotalResponse, CalculateOrderTotalRequestBody, CalculateOrderTotalQuery,
  // Data Models
  ShopDiscount
} from '../../../types/shopProducts';

export function registerProductRoutes(app: Express): void {
  
  // Get Categories (Public endpoint)
  app.get<CategoriesParams, CategoriesResponse, CategoriesRequestBody, CategoriesQuery>("/api/shop/categories", async (req: Request<CategoriesParams, CategoriesResponse, CategoriesRequestBody, CategoriesQuery>, res: Response<CategoriesResponse>) => {
    try {
      const categories = await shopStorage.getShopCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Get Products with pagination and filtering (Public endpoint)
  app.get<ProductsParams, ProductsResponse, ProductsRequestBody, ProductsQuery>("/api/shop/products", async (req: Request<ProductsParams, ProductsResponse, ProductsRequestBody, ProductsQuery>, res: Response<ProductsResponse>) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 12;
      const search = req.query.search as string || '';
      const category = req.query.category as string || '';
      const categoryId = req.query.categoryId as string || '';
      const brand = req.query.brand as string || '';
      const collection = req.query.collection as string || '';
      const sort = req.query.sort as string || 'name';

      const queryOptions = {
        page,
        limit,
        search,
        category: category || categoryId, // Support both category and categoryId
        brand,
        collection,
        sort
      };

      // Use shop products with pagination - transform parameters to match storage method
      const transformedOptions = {
        page,
        limit,
        search,
        category: category || categoryId || '', // Support both category and categoryId
        brand: brand || '',
        collection: collection || '',
        sortBy: sort === 'name' ? 'name' : sort === 'price' ? 'price' : 'createdAt',
        sortOrder: 'desc' as 'asc' | 'desc'
      };
      
      // Use products storage directly for pagination functionality
      const { productsStorage } = await import('../../storage/products');
      const products = await productsStorage.getProductsWithPagination(transformedOptions);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Get Single Product (Public endpoint)
  app.get<ProductParams, ProductResponse, ProductRequestBody, ProductQuery>("/api/shop/products/:id", async (req: Request<ProductParams, ProductResponse, ProductRequestBody, ProductQuery>, res: Response<ProductResponse>) => {
    try {
      const productId = parseInt(req.params.id);
      
      if (isNaN(productId)) {
        return res.status(400).json({ message: "Invalid product ID" });
      }

      const product = await shopStorage.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Get Payment Methods (Public endpoint)
  app.get<PaymentMethodsParams, PaymentMethodsResponse, PaymentMethodsRequestBody, PaymentMethodsQuery>("/api/shop/payment-methods", async (req: Request<PaymentMethodsParams, PaymentMethodsResponse, PaymentMethodsRequestBody, PaymentMethodsQuery>, res: Response<PaymentMethodsResponse>) => {
    try {
      const paymentMethods = await shopStorage.getActivePaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // Get Available Automatic Discounts (Public endpoint)
  app.get<AutomaticDiscountsParams, AutomaticDiscountsResponse, AutomaticDiscountsRequestBody, AutomaticDiscountsQuery>("/api/shop/automatic-discounts", async (req: Request<AutomaticDiscountsParams, AutomaticDiscountsResponse, AutomaticDiscountsRequestBody, AutomaticDiscountsQuery>, res: Response<AutomaticDiscountsResponse>) => {
    try {
      const automaticDiscounts = await shopStorage.getAutomaticDiscounts();
      
      // Return the discounts with their IDs for client use
      const discountsWithIds = automaticDiscounts.map(discount => ({
        id: discount.id,
        name: discount.name,
        type: discount.type,
        value: discount.value,
        category: discount.category,
        description: discount.description,
        minimumAmount: discount.minimumAmount,
        isActive: discount.isActive
      }));
      
      res.json(discountsWithIds);
    } catch (error) {
      console.error("Error fetching automatic discounts:", error);
      res.status(500).json({ error: "Failed to fetch automatic discounts" });
    }
  });

  // Test validation endpoint (Public endpoint for debugging)
  app.get<TestValidationParams, TestValidationResponse, TestValidationRequestBody, TestValidationQuery>("/api/shop/test-validation", async (req: Request<TestValidationParams, TestValidationResponse, TestValidationRequestBody, TestValidationQuery>, res: Response<TestValidationResponse>) => {
    try {
      res.json({
        message: "Enhanced discount validation test endpoint",
        status: "operational",
        timestamp: new Date().toISOString(),
        availableDiscounts: await shopStorage.getAutomaticDiscounts()
      });
    } catch (error) {
      console.error("Error testing validation:", error);
      res.status(500).json({ message: "Failed to test validation" });
    }
  });

  // Available discounts endpoint (authenticated)
  app.post<AvailableDiscountsParams, AvailableDiscountsResponse, AvailableDiscountsRequestBody, AvailableDiscountsQuery>("/api/shop/available-discounts", customerAuth, async (req: AuthenticatedRequest<AvailableDiscountsParams, AvailableDiscountsResponse, AvailableDiscountsRequestBody, AvailableDiscountsQuery>, res: Response<AvailableDiscountsResponse>) => {
    try {
      const { cartItems, cartTotal } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Get all active automatic discounts
      const allDiscounts = await shopStorage.getAutomaticDiscounts();
      const automaticDiscounts = allDiscounts.filter((d: ShopDiscount) => 
        d.isAutomatic && 
        (!d.minimumAmount || cartTotal >= d.minimumAmount)
      );
      
      // Format for response
      const availableDiscounts = automaticDiscounts.map((discount: ShopDiscount) => ({
        id: discount.id,
        name: discount.name,
        description: discount.description,
        type: discount.type,
        value: discount.value,
        minimumAmount: discount.minimumAmount,
        category: discount.category,
        isActive: discount.isActive,
        isAutomatic: discount.isAutomatic,
        productIds: discount.productIds,
        createdAt: discount.createdAt
      }));
      
      res.json({
        discounts: availableDiscounts,
        count: availableDiscounts.length
      });
    } catch (error) {
      console.error("Error fetching available discounts:", error);
      res.status(500).json({ message: "Failed to fetch available discounts" });
    }
  });

  // Apply discounts endpoint (authenticated)
  app.post<ApplyDiscountsParams, ApplyDiscountsResponse, ApplyDiscountsRequestBody, ApplyDiscountsQuery>("/api/shop/apply-discounts", customerAuth, async (req: AuthenticatedRequest<ApplyDiscountsParams, ApplyDiscountsResponse, ApplyDiscountsRequestBody, ApplyDiscountsQuery>, res: Response<ApplyDiscountsResponse>) => {
    try {
      const { cartItems, discountIds, promoCodes } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Calculate order total with applied discounts
      const { calculateOrderTotal } = await import('../../services/priceCalculation');
      
      // Transform cart items to include product data if missing
      const cartItemsWithProducts = cartItems.map((item: any) => ({
        ...item,
        product: item.product || {
          id: item.productId,
          name: item.name || `Product ${item.productId}`,
          price: item.price,
          comparePrice: item.comparePrice
        }
      }));
      
      const calculation = await calculateOrderTotal(
        cartItemsWithProducts,
        promoCodes || [],
        undefined, // No shipping method for discount calculation
        undefined, // No market ID for discount calculation
        '' // No customer email for unauthenticated calculation
      );
      
      res.json({
        originalTotal: calculation.subtotal,
        discountAmount: calculation.productDiscount + calculation.promoDiscount,
        finalTotal: calculation.finalTotal,
        validatedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || []
      });
    } catch (error) {
      console.error("Error applying discounts:", error);
      res.status(500).json({ message: "Failed to apply discounts" });
    }
  });

  // Calculate order total endpoint (Public endpoint)
  app.post<CalculateOrderTotalParams, CalculateOrderTotalResponse, CalculateOrderTotalRequestBody, CalculateOrderTotalQuery>("/api/shop/calculate-order-total", async (req: Request<CalculateOrderTotalParams, CalculateOrderTotalResponse, CalculateOrderTotalRequestBody, CalculateOrderTotalQuery>, res: Response<CalculateOrderTotalResponse>) => {
    try {
      const { cartItems, promoCodes, shippingMethod } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Calculate total
      const { calculateOrderTotal } = await import('../../services/priceCalculation');
      
      // Transform cart items to include product data if missing
      const cartItemsWithProducts = cartItems.map((item: any) => ({
        ...item,
        product: item.product || {
          id: item.productId,
          name: item.name || `Product ${item.productId}`,
          price: item.price,
          comparePrice: item.comparePrice
        }
      }));
      
      const calculation = await calculateOrderTotal(
        cartItemsWithProducts,
        promoCodes,
        shippingMethod,
        undefined, // No market ID for simple calculation
        '' // No customer email for unauthenticated calculation
      );
      
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating order total:", error);
      res.status(500).json({ message: "Failed to calculate order total" });
    }
  });


}