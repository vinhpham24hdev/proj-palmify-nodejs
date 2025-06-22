import { createClient } from '@supabase/supabase-js';

// Check if Supabase Storage is configured
const isSupabaseStorageEnabled = process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY;

export const supabase = isSupabaseStorageEnabled 
  ? createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)
  : null;

// Storage bucket names
export const STORAGE_BUCKETS = {
  PRODUCTS: 'product-images',
  CATEGORIES: 'category-images', 
  BRANDS: 'brand-logos',
  BANNERS: 'banner-images',
  AVATARS: 'user-avatars'
} as const;

export type StorageBucket = typeof STORAGE_BUCKETS[keyof typeof STORAGE_BUCKETS];

/**
 * Upload file to Supabase Storage
 */
export async function uploadFile(
  bucket: StorageBucket,
  file: any,
  folder?: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.');
  }

  const fileExt = file.originalname.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
  const filePath = folder ? `${folder}/${fileName}` : fileName;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) {
    throw new Error(`Failed to upload file: ${error.message}`);
  }

  return data.path;
}

/**
 * Get public URL for uploaded file
 */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured');
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);

  return data.publicUrl;
}

/**
 * Delete file from Supabase Storage
 */
export async function deleteFile(bucket: StorageBucket, path: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured');
  }

  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);

  if (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Initialize storage buckets (run once during setup)
 */
export async function initializeStorageBuckets(): Promise<void> {
  if (!supabase) {
    console.log('Supabase Storage not configured - skipping bucket initialization');
    return;
  }

  const buckets = Object.values(STORAGE_BUCKETS);
  
  for (const bucketName of buckets) {
    const { error } = await supabase.storage.createBucket(bucketName, {
      public: true,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      fileSizeLimit: 5 * 1024 * 1024 // 5MB limit
    });

    // Ignore error if bucket already exists
    if (error && !error.message.includes('already exists')) {
      console.warn(`Warning: Could not create bucket ${bucketName}:`, error.message);
    }
  }
}