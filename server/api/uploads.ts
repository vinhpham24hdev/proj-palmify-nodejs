import type { Express, Request, Response } from "express";
import multer from "multer";
import { uploadFile, getPublicUrl, deleteFile, extractFilePathFromUrl, STORAGE_BUCKETS } from "../supabase";
import { adminAuth } from "../middleware/auth";

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  }
});

/**
 * Register all upload-related API routes
 */
export function registerUploadRoutes(app: Express): void {
  // Single product image upload
  app.post("/api/upload/product-image", adminAuth, upload.single("image"), async (req: Request, res: Response) => {
    try {
      console.log('Product image upload request received');
      console.log('File received:', req.file ? 'Yes' : 'No');
      console.log('User: Authenticated via adminAuth middleware');
      
      if (!req.file) {
        console.log('No file provided in request');
        return res.status(400).json({ message: "No image file provided" });
      }

      console.log('File details:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });

      const filePath = await uploadFile(STORAGE_BUCKETS.PRODUCTS, req.file, 'products');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.PRODUCTS, filePath);

      console.log('Upload successful:', { filePath, publicUrl });

      res.json({
        message: "Product image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Product image upload error:', error);
      res.status(500).json({ message: `Failed to upload product image: ${error.message}` });
    }
  });

  // Multiple product images upload
  app.post("/api/upload/products", adminAuth, upload.array("images", 10), async (req: Request, res: Response) => {
    try {
      console.log('Multiple product images upload request received');
      console.log('Files received:', req.files ? req.files.length : 0);
      console.log('User: Authenticated via adminAuth middleware');
      
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        console.log('No files provided in request');
        return res.status(400).json({ message: "No image files provided" });
      }

      console.log('Processing', req.files.length, 'files');
      const uploadedUrls: string[] = [];

      for (const file of req.files) {
        console.log('Processing file:', {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size
        });

        const filePath = await uploadFile(STORAGE_BUCKETS.PRODUCTS, file, 'products');
        const publicUrl = getPublicUrl(STORAGE_BUCKETS.PRODUCTS, filePath);
        uploadedUrls.push(publicUrl);
      }

      console.log('All uploads successful:', uploadedUrls.length, 'files');

      res.json({
        message: `${uploadedUrls.length} product images uploaded successfully`,
        imageUrls: uploadedUrls
      });
    } catch (error: any) {
      console.error('Multiple product images upload error:', error);
      res.status(500).json({ message: `Failed to upload product images: ${error.message}` });
    }
  });

  // Category image upload
  app.post("/api/upload/category-image", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.CATEGORIES, req.file, 'categories');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.CATEGORIES, filePath);

      res.json({
        message: "Category image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload category image: ${error.message}` });
    }
  });

  // Brand logo upload
  app.post("/api/upload/brand-logo", upload.single("image"), async (req: Request, res: Response) => {
    try {
      console.log('Brand logo upload request received');
      console.log('File received:', req.file ? 'Yes' : 'No');
      
      if (!req.file) {
        console.log('No file in request');
        return res.status(400).json({ message: "No logo file provided" });
      }

      console.log('File details:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });

      const filePath = await uploadFile(STORAGE_BUCKETS.BRANDS, req.file, 'brands');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.BRANDS, filePath);

      console.log('Brand logo upload successful:', { filePath, publicUrl });

      res.json({
        message: "Brand logo uploaded successfully",
        logoUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Brand logo upload error:', error);
      res.status(500).json({ message: `Failed to upload brand logo: ${error.message}` });
    }
  });

  // Banner image upload
  app.post("/api/upload/banner-image", adminAuth, upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.BANNERS, req.file, 'banners');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.BANNERS, filePath);

      res.json({
        message: "Banner image uploaded successfully",
        imageUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload banner image: ${error.message}` });
    }
  });

  // Promo banner image upload
  app.post("/api/uploads/promo-banners", adminAuth, upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
      }

      // Upload to banner-images bucket with promo-banners folder
      const filePath = await uploadFile(STORAGE_BUCKETS.BANNERS, req.file, "promo-banners");
      const url = getPublicUrl(STORAGE_BUCKETS.BANNERS, filePath);

      res.json({ url });
    } catch (error: any) {
      console.error("Promo banner image upload error:", error);
      res.status(500).json({ error: "Failed to upload promo banner image" });
    }
  });

  // User avatar upload
  app.post("/api/upload/avatar", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const filePath = await uploadFile(STORAGE_BUCKETS.AVATARS, req.file, 'avatars');
      const publicUrl = getPublicUrl(STORAGE_BUCKETS.AVATARS, filePath);

      res.json({
        message: "Avatar uploaded successfully",
        avatarUrl: publicUrl,
        filePath
      });
    } catch (error: any) {
      res.status(500).json({ message: `Failed to upload avatar: ${error.message}` });
    }
  });

  // General upload endpoint for any bucket
  app.post("/api/upload", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      const { bucket } = req.body;
      
      if (!bucket || !Object.values(STORAGE_BUCKETS).includes(bucket as any)) {
        return res.status(400).json({ message: "Invalid or missing bucket parameter" });
      }

      const filePath = await uploadFile(bucket as any, req.file, 'uploads');
      const publicUrl = getPublicUrl(bucket as any, filePath);

      res.json({
        message: "File uploaded successfully",
        url: publicUrl,
        filePath
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      res.status(500).json({ message: `Failed to upload file: ${error.message}` });
    }
  });

  // Delete file endpoint
  app.delete("/api/upload", async (req: Request, res: Response) => {
    try {
      const { url, bucket } = req.body;
      
      if (!url || !bucket) {
        return res.status(400).json({ message: "URL and bucket are required" });
      }

      if (!Object.values(STORAGE_BUCKETS).includes(bucket as any)) {
        return res.status(400).json({ message: "Invalid bucket parameter" });
      }

      const filePath = extractFilePathFromUrl(url, bucket);
      if (!filePath) {
        return res.status(400).json({ message: "Invalid file URL" });
      }

      await deleteFile(bucket, filePath);
      res.json({ message: "File deleted successfully" });
    } catch (error: any) {
      console.error('Delete file error:', error);
      res.status(500).json({ message: `Failed to delete file: ${error.message}` });
    }
  });
}