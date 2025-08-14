import { Request, Response, Application } from "express";
import multer from "multer";
import { supabase, getSupabaseAdmin } from "../supabase";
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

// Helper function to ensure fresh admin client availability
function ensureAdminClient(uploadType: string) {
  const adminClient = getSupabaseAdmin();
  if (!adminClient) {
    console.error(`Supabase admin client not available for ${uploadType}`);
    throw new Error("Storage admin client not configured properly");
  }
  console.log(`Using fresh Supabase admin client for ${uploadType} upload`);
  return adminClient;
}

// Enhanced error handling for uploads
function handleUploadError(error: any, uploadType: string) {
  console.error(`Supabase upload error for ${uploadType}:`, error);
  console.error('Error details:', {
    message: error.message,
    name: error.name
  });
  
  // Handle RLS policy errors specifically
  if (error.message && error.message.includes('row-level security policy')) {
    return {
      message: "Storage security policy error - check RLS configuration", 
      error: error.message,
      debug: "Admin client should bypass RLS policies"
    };
  }
  
  return { 
    message: `Failed to upload ${uploadType}`, 
    error: error.message,
    debug: `Using admin client: ${!!getSupabaseAdmin()}`
  };
}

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

      const adminClient = ensureAdminClient('blog image');
      
      const { data, error } = await adminClient.storage
        .from('blog-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'blog image');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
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
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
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

      const adminClient = ensureAdminClient('blog featured image');

      const { data, error } = await adminClient.storage
        .from('blog-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'blog featured image');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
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
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Promo banner upload endpoint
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

      const adminClient = ensureAdminClient('promo banner');

      const { data, error } = await adminClient.storage
        .from('banner-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'promo banner');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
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
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Product image upload endpoint
  app.post("/api/upload/product-image", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `products/${fileName}`;

      console.log(`Uploading product image: ${fileName}, size: ${file.size} bytes`);

      const adminClient = ensureAdminClient('product image');
      
      const { data, error } = await adminClient.storage
        .from('product-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'product image');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
        .from('product-images')
        .getPublicUrl(filePath);

      console.log(`Product image uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Product image upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Category image upload endpoint
  app.post("/api/upload/category-image", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `categories/${fileName}`;

      console.log(`Uploading category image: ${fileName}, size: ${file.size} bytes`);

      const adminClient = ensureAdminClient('category image');

      const { data, error } = await adminClient.storage
        .from('category-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'category image');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
        .from('category-images')
        .getPublicUrl(filePath);

      console.log(`Category image uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Category image upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Brand logo upload endpoint
  app.post("/api/upload/brand-logo", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `brands/${fileName}`;

      console.log(`Uploading brand logo: ${fileName}, size: ${file.size} bytes`);

      const adminClient = ensureAdminClient('brand logo');

      const { data, error } = await adminClient.storage
        .from('brand-logos')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'brand logo');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
        .from('brand-logos')
        .getPublicUrl(filePath);

      console.log(`Brand logo uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Brand logo upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Banner image upload endpoint
  app.post("/api/upload/banner-image", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `banners/${fileName}`;

      console.log(`Uploading banner image: ${fileName}, size: ${file.size} bytes`);

      const adminClient = ensureAdminClient('banner image');

      const { data, error } = await adminClient.storage
        .from('banner-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'banner image');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
        .from('banner-images')
        .getPublicUrl(filePath);

      console.log(`Banner image uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Banner image upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Avatar upload endpoint
  app.post("/api/upload/avatar", requireAuth, upload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const file = req.file;
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `avatars/${fileName}`;

      console.log(`Uploading avatar: ${fileName}, size: ${file.size} bytes`);

      const adminClient = ensureAdminClient('avatar');

      const { data, error } = await adminClient.storage
        .from('user-avatars')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        const errorResponse = handleUploadError(error, 'avatar');
        return res.status(500).json(errorResponse);
      }

      const { data: { publicUrl } } = supabase!.storage
        .from('user-avatars')
        .getPublicUrl(filePath);

      console.log(`Avatar uploaded successfully: ${publicUrl}`);

      res.json({
        url: publicUrl,
        fileName: fileName,
        size: file.size
      });

    } catch (error) {
      console.error('Avatar upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Multiple product images upload endpoint
  app.post("/api/upload/products", requireAuth, upload.array('images', 10), async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No image files provided" });
      }

      console.log(`Uploading ${files.length} product images`);

      const adminClient = ensureAdminClient('multiple product images');
      const uploadResults = [];

      for (const file of files) {
        const fileExtension = file.originalname.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
        const filePath = `products/${fileName}`;

        const { data, error } = await adminClient.storage
          .from('product-images')
          .upload(filePath, file.buffer, {
            contentType: file.mimetype,
            upsert: false,
          });

        if (error) {
          console.error('Supabase upload error:', error);
          uploadResults.push({
            fileName: file.originalname,
            error: error.message,
            success: false
          });
          continue;
        }

        const { data: { publicUrl } } = supabase!.storage
          .from('product-images')
          .getPublicUrl(filePath);

        uploadResults.push({
          fileName: file.originalname,
          url: publicUrl,
          size: file.size,
          success: true
        });
      }

      console.log(`Product images upload completed: ${uploadResults.filter(r => r.success).length}/${files.length} successful`);

      res.json({
        results: uploadResults,
        totalUploaded: uploadResults.filter(r => r.success).length,
        totalFiles: files.length
      });

    } catch (error) {
      console.error('Multiple product images upload error:', error);
      if (error instanceof Error && error.message.includes('not configured')) {
        return res.status(500).json({ 
          message: "Storage admin client not configured properly",
          debug: "getSupabaseAdmin() is null"
        });
      }
      res.status(500).json({ message: "Upload failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // File listing endpoint
  app.get("/api/storage/images", requireAuth, async (req: Request, res: Response) => {
    try {
      const adminClient = getSupabaseAdmin();
      if (!adminClient) {
        return res.status(500).json({ message: "Storage not configured" });
      }

      const { data, error } = await adminClient.storage
        .from('product-images')
        .list('products', {
          limit: 100,
          offset: 0,
        });

      if (error) {
        console.error('Storage list error:', error);
        return res.status(500).json({ message: "Failed to list images", error: error.message });
      }

      const images = data?.map((file: any) => ({
        name: file.name,
        size: file.metadata?.size || 0,
        created: file.created_at,
        url: supabase!.storage.from('product-images').getPublicUrl(`products/${file.name}`).data.publicUrl
      })) || [];

      res.json(images);

    } catch (error) {
      console.error('Image listing error:', error);
      res.status(500).json({ message: "Failed to list images", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });
}