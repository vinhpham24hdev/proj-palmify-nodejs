import { supabaseAdmin } from './supabase';

/**
 * Set up storage policies for Supabase Storage buckets
 * This needs to be run once to configure proper access permissions
 */
export async function setupStoragePolicies(): Promise<void> {
  if (!supabaseAdmin) {
    console.log('Supabase admin client not configured - skipping storage policy setup');
    return;
  }

  try {
    // Create policies for public read access
    const { error: readPolicyError } = await supabaseAdmin.rpc('create_storage_policy', {
      policy_name: 'Public read access',
      bucket_name: null, // Apply to all buckets
      operation: 'SELECT',
      definition: 'true'
    });

    if (readPolicyError && !readPolicyError.message.includes('already exists')) {
      console.warn('Could not create read policy:', readPolicyError.message);
    }

    // Create policies for public upload access
    const buckets = ['product-images', 'category-images', 'brand-logos', 'banner-images', 'user-avatars'];
    
    for (const bucket of buckets) {
      const { error: insertPolicyError } = await supabaseAdmin.rpc('create_storage_policy', {
        policy_name: `Public upload access for ${bucket}`,
        bucket_name: bucket,
        operation: 'INSERT',
        definition: `bucket_id = '${bucket}'`
      });

      if (insertPolicyError && !insertPolicyError.message.includes('already exists')) {
        console.warn(`Could not create insert policy for ${bucket}:`, insertPolicyError.message);
      }

      const { error: updatePolicyError } = await supabaseAdmin.rpc('create_storage_policy', {
        policy_name: `Public update access for ${bucket}`,
        bucket_name: bucket,
        operation: 'UPDATE', 
        definition: `bucket_id = '${bucket}'`
      });

      if (updatePolicyError && !updatePolicyError.message.includes('already exists')) {
        console.warn(`Could not create update policy for ${bucket}:`, updatePolicyError.message);
      }

      const { error: deletePolicyError } = await supabaseAdmin.rpc('create_storage_policy', {
        policy_name: `Public delete access for ${bucket}`,
        bucket_name: bucket,
        operation: 'DELETE',
        definition: `bucket_id = '${bucket}'`
      });

      if (deletePolicyError && !deletePolicyError.message.includes('already exists')) {
        console.warn(`Could not create delete policy for ${bucket}:`, deletePolicyError.message);
      }
    }

    console.log('Storage policies configured successfully');
  } catch (error: any) {
    console.warn('Warning: Could not set up storage policies:', error.message);
  }
}