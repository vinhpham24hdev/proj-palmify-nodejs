import { Request, Response, Application } from "express";
import multer from "multer";
import { supabase, supabaseAdmin } from "../supabase";
import { requireAuth } from "../middleware/auth";

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export function registerUploadsRoutes(app: Application) {
  // Blog image upload endpoint - for rich text editor
  app.post("/api/uploads/blog-images", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `blog-images/${fileName}`;

      console.log(`Uploading blog image: ${fileName}, size: ${file.size} bytes`);

      // Use admin client to bypass RLS policies
      const uploadClient = supabaseAdmin || supabase;
      if (!uploadClient) {
        return res.status(500).json({ message: "Storage not configured" });
      }

      const { data, error } = await uploadClient.storage
        .from('blog-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ message: "Failed to upload image", error: error.message });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      console.log(`Blog image uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Blog image upload error:', error);
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });

  // Featured image upload for blog posts
  app.post("/api/uploads/blog-featured", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `featured-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `blog-featured/${fileName}`;

      console.log(`Uploading blog featured image: ${fileName}, size: ${file.size} bytes`);

      // Use admin client to bypass RLS policies
      const uploadClient = supabaseAdmin || supabase;
      if (!uploadClient) {
        return res.status(500).json({ message: "Storage not configured" });
      }

      const { data, error } = await uploadClient.storage
        .from('blog-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ message: "Failed to upload featured image", error: error.message });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      console.log(`Blog featured image uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Blog featured image upload error:', error);
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });

  // Existing promo banner uploads (keep existing functionality)
  app.post("/api/uploads/promo-banners", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `promo-banners/${fileName}`;

      console.log(`Uploading promo banner: ${fileName}, size: ${file.size} bytes`);

      const { data, error } = await supabase.storage
        .from('banner-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ message: "Failed to upload image", error: error.message });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('banner-images')
        .getPublicUrl(filePath);

      console.log(`Promo banner uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Promo banner upload error:', error);
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });

  // Wallet logo upload endpoint
  app.post("/api/uploads/wallet-logos", requireAuth, upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `logo-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `wallet-logos/${fileName}`;

      console.log(`Uploading wallet logo: ${fileName}, size: ${file.size} bytes`);

      // Use admin client to bypass RLS policies
      const uploadClient = supabaseAdmin || supabase;
      if (!uploadClient) {
        return res.status(500).json({ message: "Storage not configured" });
      }

      const { data, error } = await uploadClient.storage
        .from('banner-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ message: "Failed to upload wallet logo", error: error.message });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('banner-images')
        .getPublicUrl(filePath);

      console.log(`Wallet logo uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Wallet logo upload error:', error);
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });

  // Wallet banner upload endpoint
  app.post("/api/uploads/wallet-banners", requireAuth, upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `banner-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `wallet-banners/${fileName}`;

      console.log(`Uploading wallet banner: ${fileName}, size: ${file.size} bytes`);

      // Use admin client to bypass RLS policies
      const uploadClient = supabaseAdmin || supabase;
      if (!uploadClient) {
        return res.status(500).json({ message: "Storage not configured" });
      }

      const { data, error } = await uploadClient.storage
        .from('banner-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ message: "Failed to upload wallet banner", error: error.message });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('banner-images')
        .getPublicUrl(filePath);

      console.log(`Wallet banner uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Wallet banner upload error:', error);
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });
}