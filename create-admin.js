import { createClient } from '@supabase/supabase-js';

async function createAdminAccount() {
  try {
    // Use environment variables from the running process
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing required environment variables');
      return;
    }

    console.log('Creating admin account in Supabase Auth...');
    
    // Create Supabase client with service role
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    
    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@example.com',
      password: 'admin123456',
      email_confirm: true,
      user_metadata: {
        first_name: 'System',
        last_name: 'Administrator'
      }
    });

    if (authError) {
      console.error('Supabase Auth error:', authError);
      return;
    }

    if (!authData.user) {
      console.error('Failed to create user in Supabase Auth');
      return;
    }

    console.log('✓ User created in Supabase Auth:', authData.user.id);
    
    console.log('\n🎉 Admin account successfully created!');
    console.log('Email: admin@example.com');
    console.log('Password: admin123456');
    console.log('User ID:', authData.user.id);
    console.log('\nThe profile will be automatically created when the user first logs in.');
    
  } catch (error) {
    console.error('Error creating admin account:', error);
  }
}

createAdminAccount();