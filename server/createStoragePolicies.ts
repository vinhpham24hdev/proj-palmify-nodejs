import { supabaseAdmin } from './supabase';

/**
 * Create storage policies for Supabase Storage using the REST API
 */
export async function createStoragePolicies(): Promise<void> {
  if (!supabaseAdmin) {
    console.log('Supabase admin client not available');
    return;
  }

  try {
    // First, enable RLS on storage.objects table
    const { error: rlsError } = await supabaseAdmin
      .from('pg_tables')
      .select('*')
      .limit(1);

    if (rlsError) {
      console.warn('Could not verify database connection:', rlsError.message);
      return;
    }

    // Create storage policies using the Supabase Auth API
    const policies = [
      {
        table: 'objects',
        name: 'Give users access to own folder',
        definition: 'bucket_id = \'brand-logos\' OR bucket_id = \'product-images\' OR bucket_id = \'category-images\' OR bucket_id = \'banner-images\' OR bucket_id = \'user-avatars\'',
        command: 'ALL'
      }
    ];

    // Enable RLS first
    const { error: enableRlsError } = await supabaseAdmin.rpc('enable_rls', {
      table_name: 'storage.objects'
    });

    if (enableRlsError && !enableRlsError.message.includes('already')) {
      console.warn('Could not enable RLS:', enableRlsError.message);
    }

    // Create the policy
    const { error: policyError } = await supabaseAdmin.rpc('create_policy', {
      table_name: 'storage.objects',
      policy_name: 'Public Storage Access',
      definition: 'true',
      command: 'ALL'
    });

    if (policyError && !policyError.message.includes('already exists')) {
      console.warn('Could not create storage policy:', policyError.message);
    } else {
      console.log('Storage policies created successfully');
    }

  } catch (error: any) {
    console.warn('Warning: Could not create storage policies:', error.message);
  }
}