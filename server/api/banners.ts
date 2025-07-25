import type { Express, Request, Response } from "express";
import { bannersStorage } from '../storage/banners';
import { insertBannerSlideSchema } from '@shared/schema';
import { ZodError } from 'zod';
import { requireAuth } from '../middleware/auth';
// Removed centralized storage import - using dedicated bannersStorage
import { extractFilePathFromUrl, deleteFile, STORAGE_BUCKETS } from '../supabase';
import { activitiesStorage } from '../storage/activities';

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

// Register banner slides API routes
export function registerBannersRoutes(app: Express) {
  
  // GET /api/banner-slides - Get all banner slides
  app.get("/api/banner-slides", async (req: Request, res: Response) => {
    try {
      const slides = await bannersStorage.getBannerSlides();
      res.json(slides);
    } catch (error) {
      console.error("Error fetching banner slides:", error);
      res.status(500).json({ message: "Failed to fetch banner slides" });
    }
  });

  // GET /api/banner-slides/:id - Get single banner slide
  app.get("/api/banner-slides/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slide = await bannersStorage.getBannerSlide(id);
      if (!slide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      res.json(slide);
    } catch (error) {
      console.error("Error fetching banner slide:", error);
      res.status(500).json({ message: "Failed to fetch banner slide" });
    }
  });

  // POST /api/banner-slides - Create new banner slide
  app.post("/api/banner-slides", requireAuth, async (req: Request, res: Response) => {
    try {
      const slideData = insertBannerSlideSchema.parse(req.body);
      const slide = await bannersStorage.createBannerSlide(slideData);
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "banner_slide_created",
        description: `Created banner slide: ${slideData.title}`,
        entityId: slide.id.toString(),
        entityType: "banner_slide"
      });
      
      res.status(201).json(slide);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error creating banner slide:", error);
      res.status(500).json({ message: "Failed to create banner slide" });
    }
  });

  // PATCH /api/banner-slides/:id - Update banner slide
  app.patch("/api/banner-slides/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slideData = insertBannerSlideSchema.partial().parse(req.body);
      
      // Get current banner slide to check for existing images
      const currentSlide = await bannersStorage.getBannerSlide(id);
      if (!currentSlide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      
      // If updating desktop image URL and there's an old image, delete it from storage
      if (slideData.desktopImageUrl && currentSlide.desktopImageUrl && 
          slideData.desktopImageUrl !== currentSlide.desktopImageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentSlide.desktopImageUrl, STORAGE_BUCKETS.BANNERS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, oldImagePath);
            console.log('Deleted old banner desktop image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old banner desktop image:', deleteError);
        }
      }
      
      // If updating mobile image URL and there's an old image, delete it from storage
      if (slideData.mobileImageUrl && currentSlide.mobileImageUrl && 
          slideData.mobileImageUrl !== currentSlide.mobileImageUrl) {
        try {
          const oldImagePath = extractFilePathFromUrl(currentSlide.mobileImageUrl, STORAGE_BUCKETS.BANNERS);
          if (oldImagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, oldImagePath);
            console.log('Deleted old banner mobile image:', oldImagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete old banner mobile image:', deleteError);
        }
      }
      
      const slide = await bannersStorage.updateBannerSlide(id, slideData);
      
      if (!slide) {
        return res.status(500).json({ message: "Failed to update banner slide" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "banner_slide_updated",
        description: `Updated banner slide: ${slide.title}`,
        entityId: slide.id.toString(),
        entityType: "banner_slide"
      });
      
      res.json(slide);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error("Error updating banner slide:", error);
      res.status(500).json({ message: "Failed to update banner slide" });
    }
  });

  // DELETE /api/banner-slides/:id - Delete banner slide
  app.delete("/api/banner-slides/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const slide = await bannersStorage.getBannerSlide(id);
      
      if (!slide) {
        return res.status(404).json({ message: "Banner slide not found" });
      }
      
      // Delete associated images from storage before deleting banner slide
      if (slide.desktopImageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(slide.desktopImageUrl, STORAGE_BUCKETS.BANNERS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, imagePath);
            console.log('Deleted banner desktop image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete banner desktop image:', deleteError);
        }
      }
      
      if (slide.mobileImageUrl) {
        try {
          const imagePath = extractFilePathFromUrl(slide.mobileImageUrl, STORAGE_BUCKETS.BANNERS);
          if (imagePath) {
            await deleteFile(STORAGE_BUCKETS.BANNERS, imagePath);
            console.log('Deleted banner mobile image:', imagePath);
          }
        } catch (deleteError) {
          console.warn('Failed to delete banner mobile image:', deleteError);
        }
      }
      
      const success = await bannersStorage.deleteBannerSlide(id);
      
      if (!success) {
        return res.status(500).json({ message: "Failed to delete banner slide" });
      }
      
      // Log activity
      await activitiesStorage.createActivity({
        type: "banner_slide_deleted",
        description: `Deleted banner slide: ${slide.title}`,
        entityId: id.toString(),
        entityType: "banner_slide"
      });
      
      res.json({ message: "Banner slide deleted successfully" });
    } catch (error) {
      console.error("Error deleting banner slide:", error);
      res.status(500).json({ message: "Failed to delete banner slide" });
    }
  });
}