import { createClient } from '@supabase/supabase-js';

// Check if Supabase Storage is configured
const isSupabaseStorageEnabled = process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY;

export const supabase = isSupabaseStorageEnabled 
  ? createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)
  : null;

// Admin client for bucket creation (uses service role key)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log("Supabase Admin Client Configuration:");
console.log("SUPABASE_URL exists:", !!supabaseUrl);
console.log("SUPABASE_SERVICE_ROLE_KEY exists:", !!supabaseServiceKey);
console.log("Environment:", process.env.NODE_ENV || 'development');

// Create admin client with better error handling and token refresh
import type { SupabaseClient } from '@supabase/supabase-js';

let supabaseAdminClient: SupabaseClient | null = null;

function createSupabaseAdminClient(): SupabaseClient | null {
  try {
    if (supabaseUrl && supabaseServiceKey) {
      return createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
          autoRefreshToken: false, // Service role keys don't need refresh
          persistSession: false,
          detectSessionInUrl: false
        },
        global: {
          headers: {
            'apikey': supabaseServiceKey
          }
        }
      });
    } else {
      console.error("Missing Supabase credentials:");
      console.error("- SUPABASE_URL:", supabaseUrl ? "configured" : "MISSING");
      console.error("- SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "configured" : "MISSING");
      return null;
    }
  } catch (error) {
    console.error("Failed to create Supabase admin client:", error);
    return null;
  }
}

// Initialize admin client
supabaseAdminClient = createSupabaseAdminClient();

if (supabaseAdminClient) {
  console.log("Supabase Admin Client created successfully");
}

// Function to get admin client (recreates if needed for long-running deployments)
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!supabaseAdminClient && supabaseUrl && supabaseServiceKey) {
    console.log("Recreating Supabase admin client for long-running deployment");
    supabaseAdminClient = createSupabaseAdminClient();
  }
  return supabaseAdminClient;
}

export const supabaseAdmin = supabaseAdminClient;

// Storage bucket names
export const STORAGE_BUCKETS = {
  PRODUCTS: 'product-images',
  CATEGORIES: 'category-images', 
  BRANDS: 'brand-logos',
  BANNERS: 'banner-images',
  AVATARS: 'user-avatars',
  BLOG_IMAGES: 'blog-images'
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
  // Use admin client for uploads to bypass RLS policies
  const uploadClient = supabaseAdmin || supabase;
  
  if (!uploadClient) {
    throw new Error('Supabase Storage is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.');
  }

  const fileExt = file.originalname.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
  const filePath = folder ? `${folder}/${fileName}` : fileName;

  const { data, error } = await uploadClient.storage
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
  // Use admin client for deletion to bypass RLS policies
  const deleteClient = supabaseAdmin || supabase;
  
  if (!deleteClient) {
    throw new Error('Supabase Storage is not configured');
  }

  const { error } = await deleteClient.storage
    .from(bucket)
    .remove([path]);

  if (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Extract file path from Supabase Storage URL
 */
export function extractFilePathFromUrl(url: string, bucket: StorageBucket): string | null {
  if (!url) return null;
  
  // Extract path from Supabase Storage URL
  // Format: https://project.supabase.co/storage/v1/object/public/bucket-name/path
  const match = url.match(`/storage/v1/object/public/${bucket}/(.+)$`);
  return match ? match[1] : null;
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

  console.log('Supabase Storage buckets initialized successfully');
}