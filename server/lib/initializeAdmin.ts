import { db } from "../db";
import { profiles } from "@shared/schema";
import { eq } from "drizzle-orm";
import { getSupabaseAdmin } from "./supabase";

/**
 * Initialize default admin account on application startup
 * Creates initial admin user if no admin accounts exist
 */
export async function initializeDefaultAdmin(): Promise<void> {
  try {
    console.log('🔍 Checking for existing admin accounts...');
    
    // Check if any admin accounts exist
    const existingAdmins = await db.select()
      .from(profiles)
      .where(eq(profiles.role, 'admin'))
      .limit(1);
    
    if (existingAdmins.length > 0) {
      console.log(`✅ Found ${existingAdmins.length} existing admin account(s) - no initialization needed`);
      console.log(`   Primary admin: ${existingAdmins[0].email}`);
      return;
    }
    
    console.log('📝 No admin accounts found - creating default admin...');
    
    // Default admin credentials
    const defaultAdmin = {
      email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@example.com',
      password: process.env.DEFAULT_ADMIN_PASSWORD || 'admin123',
      firstName: 'System',
      lastName: 'Administrator',
      role: 'admin' as const
    };
    
    // Validate Supabase Admin client
    if (!getSupabaseAdmin()) {
      throw new Error('Supabase Admin client not configured - cannot create default admin');
    }
    
    console.log(`👤 Creating default admin account: ${defaultAdmin.email}`);
    
    // Create user in Supabase Auth
    const { data: authUser, error: authError } = await getSupabaseAdmin().auth.admin.createUser({
      email: defaultAdmin.email,
      password: defaultAdmin.password,
      email_confirm: true,
      user_metadata: {
        firstName: defaultAdmin.firstName,
        lastName: defaultAdmin.lastName,
        role: defaultAdmin.role
      }
    });
    
    if (authError || !authUser.user) {
      throw new Error(`Failed to create admin in Supabase Auth: ${authError?.message}`);
    }
    
    console.log(`✅ Supabase Auth user created with ID: ${authUser.user.id}`);
    
    // Create profile in database
    const [profile] = await db.insert(profiles).values({
      id: authUser.user.id,
      email: defaultAdmin.email,
      firstName: defaultAdmin.firstName,
      lastName: defaultAdmin.lastName,
      role: defaultAdmin.role,
      phone: null
    }).returning();
    
    console.log('✅ Default admin profile created in database');
    console.log('🎯 DEFAULT ADMIN CREDENTIALS:');
    console.log(`   Email: ${defaultAdmin.email}`);
    console.log(`   Password: ${defaultAdmin.password}`);
    console.log('');
    console.log('⚠️  IMPORTANT: Change the default admin password after first login!');
    console.log('   You can set custom credentials using environment variables:');
    console.log('   - DEFAULT_ADMIN_EMAIL=your-admin@company.com');
    console.log('   - DEFAULT_ADMIN_PASSWORD=YourSecurePassword123');
    
  } catch (error) {
    console.error('❌ Failed to initialize default admin:', error.message);
    console.log('   Application will continue without default admin creation');
    console.log('   You may need to create admin accounts manually through the API');
  }
}

/**
 * Check if default admin should be created based on environment
 */
export function shouldCreateDefaultAdmin(): boolean {
  // Skip in test environments
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  
  // Allow disabling default admin creation
  if (process.env.DISABLE_DEFAULT_ADMIN === 'true') {
    return false;
  }
  
  return true;
}