import type { Express, Request, Response } from "express";
import { marketsStorage } from '../storage/markets';
import { adminAuth } from '../middleware/auth';
import { getCountriesWithNames } from '../utils/countries';
import { insertMarketShippingMethodSchema } from '@shared/schema';
import { ZodError } from 'zod';

// Helper function for Zod error handling
function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
  
  return res.status(400).json({
    message: "Validation failed",
    errors: errorMessages
  });
}

// Register markets API routes
export function registerMarketsRoutes(app: Express) {
  
  // GET /api/markets - Get all markets with enhanced country information
  app.get("/api/markets", async (req: Request, res: Response) => {
    try {
      const markets = await marketsStorage.getMarkets();
      
      // Enhance markets with country names
      const enhancedMarkets = markets.map(market => ({
        ...market,
        countriesWithNames: getCountriesWithNames(market.countries || []),
        // Keep the original countries array for backward compatibility
        countries: market.countries || []
      }));
      
      res.json(enhancedMarkets);
    } catch (error) {
      console.error("Error fetching markets:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  // GET /api/markets/:id - Get single market
  app.get("/api/markets/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const market = await marketsStorage.getMarket(id);
      if (!market) {
        return res.status(404).json({ message: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error fetching market:", error);
      res.status(500).json({ message: "Failed to get market" });
    }
  });

  // POST /api/markets - Create new market
  app.post("/api/markets", adminAuth, async (req: Request, res: Response) => {
    try {
      const marketData = req.body;
      const market = await marketsStorage.createMarket(marketData);
      res.status(201).json(market);
    } catch (error) {
      console.error("Error creating market:", error);
      res.status(500).json({ error: "Failed to create market" });
    }
  });

  // PATCH /api/markets/:id - Update market
  app.patch("/api/markets/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;
      const market = await marketsStorage.updateMarket(id, updateData);
      if (!market) {
        return res.status(404).json({ message: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error updating market:", error);
      res.status(500).json({ message: "Failed to update market" });
    }
  });

  // PUT /api/markets/:id - Update market (alternative endpoint)
  app.put("/api/markets/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const marketData = req.body;
      const market = await marketsStorage.updateMarket(id, marketData);
      res.json(market);
    } catch (error) {
      console.error("Error updating market:", error);
      res.status(500).json({ error: "Failed to update market" });
    }
  });

  // DELETE /api/markets/:id - Delete market
  app.delete("/api/markets/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await marketsStorage.deleteMarket(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market:", error);
      res.status(500).json({ error: "Failed to delete market" });
    }
  });

  // Market Shipping Methods endpoints
  
  // GET /api/market-shipping-methods - Get all market shipping methods with optional market filter
  app.get("/api/market-shipping-methods", async (req: Request, res: Response) => {
    try {
      const marketId = req.query.marketId ? parseInt(req.query.marketId as string) : undefined;
      const methods = await marketsStorage.getMarketShippingMethods(marketId);
      res.json(methods);
    } catch (error) {
      console.error("Error fetching market shipping methods:", error);
      res.status(500).json({ message: "Failed to fetch shipping methods" });
    }
  });

  // POST /api/market-shipping-methods - Create new market shipping method
  app.post("/api/market-shipping-methods", adminAuth, async (req: Request, res: Response) => {
    try {
      const methodData = insertMarketShippingMethodSchema.parse(req.body);
      const method = await marketsStorage.createMarketShippingMethod(methodData);
      res.status(201).json(method);
    } catch (error) {
      console.error("Error creating market shipping method:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create shipping method" });
    }
  });

  // PATCH /api/market-shipping-methods/:id - Update market shipping method
  app.patch("/api/market-shipping-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const methodData = insertMarketShippingMethodSchema.partial().parse(req.body);
      const method = await marketsStorage.updateMarketShippingMethod(id, methodData);
      if (!method) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(method);
    } catch (error) {
      console.error("Error updating market shipping method:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  // DELETE /api/market-shipping-methods/:id - Delete market shipping method
  app.delete("/api/market-shipping-methods/:id", adminAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await marketsStorage.deleteMarketShippingMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting market shipping method:", error);
      res.status(500).json({ message: "Failed to delete shipping method" });
    }
  });
}