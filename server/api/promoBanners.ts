import { Request, Response } from "express";
import { ZodError } from "zod";
import { promoBannersStorage } from "../storage/promoBanners";
import { activitiesStorage } from "../storage/activities";
import { insertPromoBannerSchema } from "../../shared/schema";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";
import {
  // Response Types
  GetPromoBannersResponse,
  GetPromoBannerResponse,
  CreatePromoBannerResponse,
  UpdatePromoBannerResponse,
  DeletePromoBannerResponse,
  // Express Parameter Types
  GetActivePromoBannersParams,
  GetActivePromoBannersRequestBody,
  GetActivePromoBannersQuery,
  GetPromoBannersParams,
  GetPromoBannersRequestBody,
  GetPromoBannersQuery,
  GetPromoBannerParams,
  GetPromoBannerRequestBody,
  GetPromoBannerQuery,
  CreatePromoBannerParams,
  CreatePromoBannerRequestBody,
  CreatePromoBannerQuery,
  UpdatePromoBannerParams,
  UpdatePromoBannerRequestBody,
  UpdatePromoBannerQuery,
  DeletePromoBannerParams,
  DeletePromoBannerRequestBody,
  DeletePromoBannerQuery
} from '../../types/promoBanners';

// handleZodError function (inline)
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
  app.get<GetActivePromoBannersParams, GetPromoBannersResponse, GetActivePromoBannersRequestBody, GetActivePromoBannersQuery>("/api/promo-banners/active", async (req: Request<GetActivePromoBannersParams, GetPromoBannersResponse, GetActivePromoBannersRequestBody, GetActivePromoBannersQuery>, res: Response<GetPromoBannersResponse>) => {
    try {
      const banners = await promoBannersStorage.getPromoBanners();
      const activeBanners = banners
        .filter(banner => banner.isActive)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      res.json(activeBanners as GetPromoBannersResponse);
    } catch (error) {
      console.error("Error fetching active promo banners:", error);
      res.status(500).json({ message: "Failed to fetch active promo banners" } as GetPromoBannersResponse);
    }
  });

  // GET /api/promo-banners - Get all promo banners
  app.get<GetPromoBannersParams, GetPromoBannersResponse, GetPromoBannersRequestBody, GetPromoBannersQuery>("/api/promo-banners", async (req: Request<GetPromoBannersParams, GetPromoBannersResponse, GetPromoBannersRequestBody, GetPromoBannersQuery>, res: Response<GetPromoBannersResponse>) => {
    try {
      const banners = await promoBannersStorage.getPromoBanners();
      res.json(banners as GetPromoBannersResponse);
    } catch (error) {
      console.error("Error fetching promo banners:", error);
      res.status(500).json({ message: "Failed to fetch promo banners" } as GetPromoBannersResponse);
    }
  });

  // GET /api/promo-banners/:id - Get specific promo banner
  app.get<GetPromoBannerParams, GetPromoBannerResponse, GetPromoBannerRequestBody, GetPromoBannerQuery>("/api/promo-banners/:id", async (req: Request<GetPromoBannerParams, GetPromoBannerResponse, GetPromoBannerRequestBody, GetPromoBannerQuery>, res: Response<GetPromoBannerResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const banner = await promoBannersStorage.getPromoBanner(id);
      
      if (!banner) {
        return res.status(404).json({ message: "Promo banner not found" } as GetPromoBannerResponse);
      }
      
      res.json(banner as GetPromoBannerResponse);
    } catch (error) {
      console.error("Error fetching promo banner:", error);
      res.status(500).json({ message: "Failed to fetch promo banner" } as GetPromoBannerResponse);
    }
  });

  // POST /api/promo-banners - Create new promo banner
  app.post<CreatePromoBannerParams, CreatePromoBannerResponse, CreatePromoBannerRequestBody, CreatePromoBannerQuery>("/api/promo-banners", requireAuth, async (req: AuthenticatedRequest<CreatePromoBannerParams, CreatePromoBannerResponse, CreatePromoBannerRequestBody, CreatePromoBannerQuery>, res: Response<CreatePromoBannerResponse>) => {
    try {
      const bannerData = insertPromoBannerSchema.parse(req.body) as unknown as CreatePromoBannerRequestBody;
      const banner = await promoBannersStorage.createPromoBanner(bannerData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "promo_banner_created",
        description: `Created promo banner: ${bannerData.title}`,
        entityId: banner.id.toString(),
        entityType: "promo_banner"
      });
      
      res.status(201).json(banner as CreatePromoBannerResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating promo banner:", error);
      res.status(500).json({ message: "Failed to create promo banner" } as CreatePromoBannerResponse);
    }
  });

  // PUT /api/promo-banners/:id - Update promo banner
  app.put<UpdatePromoBannerParams, UpdatePromoBannerResponse, UpdatePromoBannerRequestBody, UpdatePromoBannerQuery>("/api/promo-banners/:id", requireAuth, async (req: AuthenticatedRequest<UpdatePromoBannerParams, UpdatePromoBannerResponse, UpdatePromoBannerRequestBody, UpdatePromoBannerQuery>, res: Response<UpdatePromoBannerResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const bannerData = insertPromoBannerSchema.partial().parse(req.body) as unknown as UpdatePromoBannerRequestBody;
      
      const banner = await promoBannersStorage.updatePromoBanner(id, bannerData);
      
      if (!banner) {
        return res.status(404).json({ message: "Promo banner not found" } as UpdatePromoBannerResponse);
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "promo_banner_updated",
        description: `Updated promo banner: ${banner.title}`,
        entityId: banner.id.toString(),
        entityType: "promo_banner"
      });
      
      res.json(banner as UpdatePromoBannerResponse);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating promo banner:", error);
      res.status(500).json({ message: "Failed to update promo banner" } as UpdatePromoBannerResponse);
    }
  });

  // DELETE /api/promo-banners/:id - Delete promo banner
  app.delete<DeletePromoBannerParams, DeletePromoBannerResponse, DeletePromoBannerRequestBody, DeletePromoBannerQuery>("/api/promo-banners/:id", requireAuth, async (req: AuthenticatedRequest<DeletePromoBannerParams, DeletePromoBannerResponse, DeletePromoBannerRequestBody, DeletePromoBannerQuery>, res: Response<DeletePromoBannerResponse>) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get banner details before deletion for activity log
      const banner = await promoBannersStorage.getPromoBanner(id);
      
      const deleted = await promoBannersStorage.deletePromoBanner(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Promo banner not found" } as DeletePromoBannerResponse);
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
      
      res.json({ message: "Promo banner deleted successfully" } as DeletePromoBannerResponse);
    } catch (error) {
      console.error("Error deleting promo banner:", error);
      res.status(500).json({ message: "Failed to delete promo banner" } as DeletePromoBannerResponse);
    }
  });
}