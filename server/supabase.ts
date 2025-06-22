import { createClient } from '@supabase/supabase-js';

// Check if Supabase Storage is configured
const isSupabaseStorageEnabled = process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY;

export const supabase = isSupabaseStorageEnabled 
  ? createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)
  : null;

// Admin client for bucket creation (uses service role key)
export const supabaseAdmin = (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
  ? createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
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
 * Initialize storage buckets and policies (run once during setup)
 */
export async function initializeStorageBuckets(): Promise<void> {
  const adminClient = supabaseAdmin || supabase;
  
  if (!adminClient) {
    console.log('Supabase Storage not configured - skipping bucket initialization');
    return;
  }

  const buckets = Object.values(STORAGE_BUCKETS);
  
  for (const bucketName of buckets) {
    // First, check if bucket exists
    const { data: existingBuckets } = await adminClient.storage.listBuckets();
    const bucketExists = existingBuckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      const { error } = await adminClient.storage.createBucket(bucketName, {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
        fileSizeLimit: 5 * 1024 * 1024 // 5MB limit
      });

      if (error) {
        console.warn(`Warning: Could not create bucket ${bucketName}:`, error.message);
      } else {
        console.log(`Successfully created bucket: ${bucketName}`);
      }
    } else {
      console.log(`Bucket ${bucketName} already exists`);
    }
  }

  // Set up storage policies using SQL
  if (supabaseAdmin) {
    try {
      // Enable RLS and create policies for storage.objects
      await supabaseAdmin.rpc('sql', {
        query: `
          -- Enable RLS on storage.objects if not already enabled
          ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
          
          -- Create policy for public read access
          DROP POLICY IF EXISTS "Public read access" ON storage.objects;
          CREATE POLICY "Public read access" ON storage.objects FOR SELECT USING (true);
          
          -- Create policy for public upload access
          DROP POLICY IF EXISTS "Public upload access" ON storage.objects;
          CREATE POLICY "Public upload access" ON storage.objects FOR INSERT 
          WITH CHECK (bucket_id IN ('product-images', 'category-images', 'brand-logos', 'banner-images', 'user-avatars'));
          
          -- Create policy for public update access
          DROP POLICY IF EXISTS "Public update access" ON storage.objects;
          CREATE POLICY "Public update access" ON storage.objects FOR UPDATE 
          WITH CHECK (bucket_id IN ('product-images', 'category-images', 'brand-logos', 'banner-images', 'user-avatars'));
          
          -- Create policy for public delete access
          DROP POLICY IF EXISTS "Public delete access" ON storage.objects;
          CREATE POLICY "Public delete access" ON storage.objects FOR DELETE 
          USING (bucket_id IN ('product-images', 'category-images', 'brand-logos', 'banner-images', 'user-avatars'));
        `
      });
      console.log('Storage policies configured successfully');
    } catch (error: any) {
      console.warn('Warning: Could not set up storage policies via SQL:', error.message);
    }
  }
}