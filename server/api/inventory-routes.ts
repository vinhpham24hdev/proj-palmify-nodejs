import type { Express } from "express";
import { adminAuth, requireAuth } from "../middleware/auth";
import { 
  getInventoryHistory, 
  getInventorySummary, 
  adjustInventory,
  reserveInventory,
  releaseInventory,
  finalizeInventory,
  getAllInventoryChanges
} from "./inventory";

export function registerInventoryRoutes(app: Express) {
  // Public endpoints for inventory data (no auth required)
  app.get("/api/inventory/summary", getInventorySummary);
  app.get("/api/inventory/history/:productId", getInventoryHistory);
  
  // Admin endpoints for inventory management
  app.get("/api/inventory-changes", adminAuth, getAllInventoryChanges);
  app.post("/api/inventory/adjust", adminAuth, adjustInventory);
  
  // Internal endpoints for order processing (auth required)
  app.post("/api/inventory/reserve", requireAuth, reserveInventory);
  app.post("/api/inventory/release", requireAuth, releaseInventory);
  app.post("/api/inventory/finalize", requireAuth, finalizeInventory);
}