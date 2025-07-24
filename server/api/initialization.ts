import type { Express, Request, Response } from "express";
import { getInitializationStatus, initializeSystemDefaults, needsInitialization } from "../lib/systemInitializer";
import { adminAuth } from '../middleware/auth';

export function setupInitializationRoutes(app: Express): void {
  
  // Get initialization status (admin only)
  app.get("/api/initialization/status", adminAuth, async (req: Request, res: Response) => {
    try {
      const status = await getInitializationStatus();
      res.json(status);
    } catch (error) {
      console.error("Error getting initialization status:", error);
      res.status(500).json({ 
        message: "Failed to get initialization status",
        error: (error as Error).message 
      });
    }
  });
  
  // Check if initialization is needed (admin only)
  app.get("/api/initialization/needed", adminAuth, async (req: Request, res: Response) => {
    try {
      const needed = await needsInitialization();
      res.json({ needed });
    } catch (error) {
      console.error("Error checking initialization need:", error);
      res.status(500).json({ 
        message: "Failed to check initialization need",
        error: (error as Error).message 
      });
    }
  });
  
  // Force re-initialization (admin only) - USE WITH CAUTION
  app.post("/api/initialization/reinitialize", adminAuth, async (req: Request, res: Response) => {
    try {
      console.log('⚠️  Manual re-initialization requested by admin');
      await initializeSystemDefaults();
      res.json({ 
        message: "System re-initialization completed",
        warning: "This may have created duplicate data in some tables"
      });
    } catch (error) {
      console.error("Error during re-initialization:", error);
      res.status(500).json({ 
        message: "Failed to re-initialize system",
        error: (error as Error).message 
      });
    }
  });
}