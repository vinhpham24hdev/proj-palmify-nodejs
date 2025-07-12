import type { Express, Request, Response } from "express";
import { marketsStorage } from '../storage/markets';
import { adminAuth } from '../middleware/auth';
import { getCountriesWithNames } from '../utils/countries';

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
}