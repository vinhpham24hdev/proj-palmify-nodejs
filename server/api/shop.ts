import type { Express } from "express";
import { registerShopRoutes as registerModularShopRoutes } from './shop/index';

// Legacy shop API registration function - now uses modular structure
export function registerShopRoutes(app: Express): void {
  registerModularShopRoutes(app);
}