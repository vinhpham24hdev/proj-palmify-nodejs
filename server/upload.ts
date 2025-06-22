import multer from 'multer';
import type { Request } from 'express';

// Configure multer for memory storage (files stored in memory before upload to Supabase)
const storage = multer.memoryStorage();

// File filter for images only
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check if the file is an image
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'));
  }
};

// Configure multer with options
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1 // Single file upload
  }
});

// Middleware for different types of uploads
export const uploadMiddleware = {
  // Single image upload
  single: (fieldName: string) => upload.single(fieldName),
  
  // Multiple images upload (for galleries)
  multiple: (fieldName: string, maxCount: number = 5) => upload.array(fieldName, maxCount),
  
  // Product image upload
  productImage: upload.single('image'),
  
  // Category image upload
  categoryImage: upload.single('image'),
  
  // Brand logo upload
  brandLogo: upload.single('image'),
  
  // Banner image upload
  bannerImage: upload.single('image'),
  
  // User avatar upload
  userAvatar: upload.single('avatar')
};