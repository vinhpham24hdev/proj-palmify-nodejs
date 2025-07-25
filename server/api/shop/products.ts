import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';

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
}