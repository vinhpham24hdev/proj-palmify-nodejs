import { Request, Response } from "express";
import { ZodError } from "zod";
import { promoBannersStorage } from "../storage/promoBanners";
import { activitiesStorage } from "../storage/activities";
import { insertPromoBannerSchema } from "@shared/schema";
import { requireAuth } from "../middleware/auth";

// Error handling utility
const handleZodError = (error: ZodError, res: Response) => {
  return res.status(400).json({ 
    message: "Validation error", 
    errors: error.errors 
  });
};
import type { Application } from "express";

export function registerPromoBannersRoutes(app: Application) {
  // GET /api/promo-banners/active - Get only active promo banners (for mobile/public use)
  // IMPORTANT: This must come BEFORE the /:id route to avoid route conflicts
  app.get("/api/promo-banners/active", async (req: Request, res: Response) => {
    try {
      const banners = await promoBannersStorage.getPromoBanners();
      const activeBanners = banners
        .filter(banner => banner.isActive)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      res.json(activeBanners);
    } catch (error) {
      console.error("Error fetching active promo banners:", error);
      res.status(500).json({ message: "Failed to fetch active promo banners" });
    }
  });

  // GET /api/promo-banners - Get all promo banners
  app.get("/api/promo-banners", async (req: Request, res: Response) => {
    try {
      const banners = await promoBannersStorage.getPromoBanners();
      res.json(banners);
    } catch (error) {
      console.error("Error fetching promo banners:", error);
      res.status(500).json({ message: "Failed to fetch promo banners" });
    }
  });

  // GET /api/promo-banners/:id - Get specific promo banner
  app.get("/api/promo-banners/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const banner = await promoBannersStorage.getPromoBanner(id);
      
      if (!banner) {
        return res.status(404).json({ message: "Promo banner not found" });
      }
      
      res.json(banner);
    } catch (error) {
      console.error("Error fetching promo banner:", error);
      res.status(500).json({ message: "Failed to fetch promo banner" });
    }
  });

  // POST /api/promo-banners - Create new promo banner
  app.post("/api/promo-banners", requireAuth, async (req: Request, res: Response) => {
    try {
      const bannerData = insertPromoBannerSchema.parse(req.body);
      const banner = await promoBannersStorage.createPromoBanner(bannerData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "promo_banner_created",
        description: `Created promo banner: ${bannerData.title}`,
        entityId: banner.id.toString(),
        entityType: "promo_banner"
      });
      
      res.status(201).json(banner);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating promo banner:", error);
      res.status(500).json({ message: "Failed to create promo banner" });
    }
  });

  // PUT /api/promo-banners/:id - Update promo banner
  app.put("/api/promo-banners/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const bannerData = insertPromoBannerSchema.partial().parse(req.body);
      
      const banner = await promoBannersStorage.updatePromoBanner(id, bannerData);
      
      if (!banner) {
        return res.status(404).json({ message: "Promo banner not found" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "promo_banner_updated",
        description: `Updated promo banner: ${banner.title}`,
        entityId: banner.id.toString(),
        entityType: "promo_banner"
      });
      
      res.json(banner);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating promo banner:", error);
      res.status(500).json({ message: "Failed to update promo banner" });
    }
  });

  // DELETE /api/promo-banners/:id - Delete promo banner
  app.delete("/api/promo-banners/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get banner details before deletion for activity log
      const banner = await promoBannersStorage.getPromoBanner(id);
      
      const deleted = await promoBannersStorage.deletePromoBanner(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Promo banner not found" });
      }
      
      // Log activity
      if (banner) {
        await activitiesStorage.createActivity({
          type: "promo_banner_deleted",
          description: `Deleted promo banner: ${banner.title}`,
          entityId: id.toString(),
          entityType: "promo_banner"
        });
      }
      
      res.json({ message: "Promo banner deleted successfully" });
    } catch (error) {
      console.error("Error deleting promo banner:", error);
      res.status(500).json({ message: "Failed to delete promo banner" });
    }
  });
}