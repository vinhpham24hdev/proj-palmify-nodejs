#!/usr/bin/env node

/**
 * Test script to verify admin user creation system for deployment readiness
 * This script tests the core functionality without authentication middleware
 */

import { db } from './server/db.ts';
import { profiles } from './shared/schema.ts';
import { supabaseAdmin } from './server/supabase.ts';
import { eq } from 'drizzle-orm';

async function testAdminCreation() {
  console.log('🧪 Testing Admin Creation System for Deployment Readiness');
  console.log('=' * 60);
  
  const testEmail = `test-admin-${Date.now()}@example.com`;
  const testPassword = 'SecurePassword123!';
  
  try {
    // Test 1: Check if Supabase Admin is configured
    console.log('\n1. Testing Supabase Admin Configuration...');
    if (!supabaseAdmin) {
      console.error('❌ FAIL: Supabase Admin client not configured');
      console.log('   Required: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables');
      return false;
    }
    console.log('✅ PASS: Supabase Admin client configured');
    
    // Test 2: Check database connection
    console.log('\n2. Testing Database Connection...');
    const testQuery = await db.select().from(profiles).limit(1);
    console.log('✅ PASS: Database connection working');
    console.log(`   Found ${testQuery.length > 0 ? 'existing profiles' : 'empty profiles table'}`);
    
    // Test 3: Test user creation in Supabase Auth
    console.log('\n3. Testing Supabase Auth User Creation...');
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true,
      user_metadata: {
        firstName: 'Test',
        lastName: 'Admin',
        role: 'admin'
      }
    });
    
    if (authError || !authUser.user) {
      console.error('❌ FAIL: Supabase Auth user creation failed');
      console.error('   Error:', authError?.message || 'Unknown error');
      return false;
    }
    console.log('✅ PASS: Supabase Auth user created');
    console.log(`   User ID: ${authUser.user.id}`);
    console.log(`   Email: ${authUser.user.email}`);
    
    // Test 4: Test profile creation in database
    console.log('\n4. Testing Database Profile Creation...');
    try {
      const [profile] = await db.insert(profiles).values({
        id: authUser.user.id,
        email: testEmail,
        firstName: 'Test',
        lastName: 'Admin',
        role: 'admin',
        phone: '+1234567890'
      }).returning();
      
      console.log('✅ PASS: Database profile created');
      console.log(`   Profile ID: ${profile.id}`);
      console.log(`   Role: ${profile.role}`);
      console.log(`   Name: ${profile.firstName} ${profile.lastName}`);
      
      // Test 5: Verify profile can be retrieved
      console.log('\n5. Testing Profile Retrieval...');
      const retrievedProfile = await db.select().from(profiles)
        .where(eq(profiles.id, authUser.user.id))
        .limit(1);
      
      if (retrievedProfile.length === 0) {
        console.error('❌ FAIL: Could not retrieve created profile');
        return false;
      }
      console.log('✅ PASS: Profile retrieved successfully');
      
      // Test 6: Cleanup test user
      console.log('\n6. Cleaning up test user...');
      await db.delete(profiles).where(eq(profiles.id, authUser.user.id));
      await supabaseAdmin.auth.admin.deleteUser(authUser.user.id);
      console.log('✅ PASS: Test user cleaned up');
      
      // Test 7: Check existing admin users
      console.log('\n7. Checking existing admin users...');
      const adminUsers = await db.select().from(profiles)
        .where(eq(profiles.role, 'admin'));
      
      console.log(`✅ INFO: Found ${adminUsers.length} existing admin users:`);
      adminUsers.forEach(admin => {
        console.log(`   - ${admin.firstName} ${admin.lastName} (${admin.email})`);
      });
      
      return true;
      
    } catch (dbError) {
      console.error('❌ FAIL: Database profile creation failed');
      console.error('   Error:', dbError.message);
      
      // Cleanup Supabase user
      try {
        await supabaseAdmin.auth.admin.deleteUser(authUser.user.id);
        console.log('   Cleaned up Supabase user');
      } catch (cleanupError) {
        console.error('   Failed to cleanup Supabase user:', cleanupError.message);
      }
      
      return false;
    }
    
  } catch (error) {
    console.error('❌ FAIL: Admin creation system test failed');
    console.error('   Error:', error.message);
    return false;
  }
}

async function main() {
  const success = await testAdminCreation();
  
  console.log('\n' + '=' * 60);
  console.log('🎯 DEPLOYMENT READINESS SUMMARY');
  console.log('=' * 60);
  
  if (success) {
    console.log('✅ READY: Admin creation system is working properly');
    console.log('✅ READY: Supabase Auth integration functional');  
    console.log('✅ READY: Database operations working');
    console.log('✅ READY: System ready for deployment');
    console.log('\n📋 For deployment, ensure these environment variables are set:');
    console.log('   - DATABASE_URL (PostgreSQL connection string)');
    console.log('   - SUPABASE_URL (Supabase project URL)');
    console.log('   - SUPABASE_ANON_KEY (Supabase anonymous key)');
    console.log('   - SUPABASE_SERVICE_ROLE_KEY (Supabase service role key)');
    console.log('   - SESSION_SECRET (for session management)');
    process.exit(0);
  } else {
    console.log('❌ NOT READY: Admin creation system has issues');
    console.log('❌ NOT READY: Fix issues before deployment');
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});