import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';

export function registerProductRoutes(app: Express): void {
  
  // Get Categories
  app.get("/api/shop/categories", async (req: Request, res: Response) => {
    try {
      const categories = await shopStorage.getShopCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Get Products with pagination and filtering
  app.get("/api/shop/products", async (req: Request, res: Response) => {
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

      const products = await shopStorage.getProducts(queryOptions);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Get Single Product
  app.get("/api/shop/products/:id", async (req: Request, res: Response) => {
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

  // Get Payment Methods
  app.get("/api/shop/payment-methods", async (req, res) => {
    try {
      const paymentMethods = await shopStorage.getActivePaymentMethods();
      res.json(paymentMethods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // Get Available Automatic Discounts
  app.get("/api/shop/automatic-discounts", async (req: Request, res: Response) => {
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

  // Test validation endpoint (for debugging)
  app.get("/api/shop/test-validation", async (req: Request, res: Response) => {
    try {
      res.json({
        message: "Enhanced discount validation test endpoint",
        status: "operational",
        timestamp: new Date().toISOString(),
        availableDiscounts: await shopStorage.getActiveDiscounts()
      });
    } catch (error) {
      console.error("Error testing validation:", error);
      res.status(500).json({ message: "Failed to test validation" });
    }
  });

  // Available discounts endpoint (authenticated)
  app.post("/api/shop/available-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { cartItems, cartTotal } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Get all active automatic discounts
      const allDiscounts = await shopStorage.getActiveDiscounts();
      const automaticDiscounts = allDiscounts.filter(d => 
        d.isAutomatic && 
        (!d.minimumAmount || cartTotal >= d.minimumAmount)
      );
      
      // Format for response
      const availableDiscounts = automaticDiscounts.map(discount => ({
        id: discount.id,
        name: discount.name,
        description: discount.description,
        type: discount.type,
        value: discount.value,
        minimumAmount: discount.minimumAmount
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
  app.post("/api/shop/apply-discounts", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { cartItems, discountIds, promoCodes } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Calculate order total with applied discounts
      const { calculateOrderTotal } = await import('../../services/priceCalculation');
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes || [],
        null, // No shipping method for discount calculation
        null, // No market ID for discount calculation
        '' // No customer email for unauthenticated calculation
      );
      
      res.json({
        originalTotal: calculation.subtotal,
        discountAmount: calculation.productDiscount + calculation.promoDiscount,
        finalTotal: calculation.finalTotal,
        validatedDiscounts: calculation.validatedDiscounts
      });
    } catch (error) {
      console.error("Error applying discounts:", error);
      res.status(500).json({ message: "Failed to apply discounts" });
    }
  });

  // Calculate order total endpoint
  app.post("/api/shop/calculate-order-total", async (req: Request, res: Response) => {
    try {
      const { cartItems, promoCodes, shippingMethod } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems)) {
        return res.status(400).json({ message: "Valid cart items are required" });
      }
      
      // Calculate total
      const { calculateOrderTotal } = await import('../../services/priceCalculation');
      const calculation = await calculateOrderTotal(
        cartItems,
        promoCodes,
        shippingMethod,
        null, // No market ID for simple calculation
        '' // No customer email for unauthenticated calculation
      );
      
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating order total:", error);
      res.status(500).json({ message: "Failed to calculate order total" });
    }
  });

  // Registration options (for mobile app dropdowns)
  app.get("/api/shop/registration-options", async (req: Request, res: Response) => {
    try {
      res.json({
        ageGroups: [
          { value: "under-18", label: "Under 18" },
          { value: "18-24", label: "18-24" },
          { value: "25-34", label: "25-34" },
          { value: "35-44", label: "35-44" },
          { value: "45-54", label: "45-54" },
          { value: "55-64", label: "55-64" },
          { value: "65-plus", label: "65+" }
        ],
        languages: [
          { value: "en", label: "English" },
          { value: "es", label: "Spanish" },
          { value: "fr", label: "French" },
          { value: "de", label: "German" },
          { value: "it", label: "Italian" },
          { value: "pt", label: "Portuguese" },
          { value: "ja", label: "Japanese" },
          { value: "ko", label: "Korean" },
          { value: "zh", label: "Chinese" }
        ],
        genders: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
          { value: "non-binary", label: "Non-binary" },
          { value: "prefer-not-to-say", label: "Prefer not to say" }
        ],
        months: [
          { value: "01", label: "January" },
          { value: "02", label: "February" },
          { value: "03", label: "March" },
          { value: "04", label: "April" },
          { value: "05", label: "May" },
          { value: "06", label: "June" },
          { value: "07", label: "July" },
          { value: "08", label: "August" },
          { value: "09", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" }
        ]
      });
    } catch (error) {
      console.error("Registration options error:", error);
      res.status(500).json({ message: "Failed to get registration options" });
    }
  });
}