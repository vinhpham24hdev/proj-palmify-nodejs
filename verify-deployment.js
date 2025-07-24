#!/usr/bin/env node

/**
 * Comprehensive deployment verification script
 * Tests all critical components for production readiness
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';
const TEST_EMAIL = `deploy-test-${Date.now()}@example.com`;
const TEST_PASSWORD = 'DeployTest123!';

async function testApiEndpoint(method, endpoint, data = null, headers = {}) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    if (data) {
      options.body = JSON.stringify(data);
    }
    
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const result = await response.json();
    
    return {
      success: response.ok,
      status: response.status,
      data: result
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function verifyDeployment() {
  console.log('🔍 COMPREHENSIVE DEPLOYMENT VERIFICATION');
  console.log('=' * 50);
  
  let allTestsPassed = true;
  
  // Test 1: Health Check
  console.log('\n1. Testing Application Health...');
  const healthCheck = await testApiEndpoint('GET', '/api/config/supabase');
  if (healthCheck.success) {
    console.log('✅ Application is running and accessible');
    console.log(`   Supabase URL configured: ${healthCheck.data.url ? 'Yes' : 'No'}`);
  } else {
    console.log('❌ Application health check failed');
    allTestsPassed = false;
  }
  
  // Test 2: Database Connection (via dashboard stats)
  console.log('\n2. Testing Database Connection...');
  const dbTest = await testApiEndpoint('GET', '/api/dashboard/stats');
  if (dbTest.success && dbTest.data.totalSales) {
    console.log('✅ Database connection working');
    console.log(`   Total Sales: $${dbTest.data.totalSales}`);
    console.log(`   Orders: ${dbTest.data.ordersCount}`);
    console.log(`   Customers: ${dbTest.data.customersCount}`);
    console.log(`   Products: ${dbTest.data.productsCount}`);
  } else {
    console.log('❌ Database connection test failed');
    console.log('   Status:', dbTest.status);
    allTestsPassed = false;
  }
  
  // Test 3: Categories API (Public endpoint)
  console.log('\n3. Testing Public API Endpoints...');
  const categoriesTest = await testApiEndpoint('GET', '/api/categories');
  if (categoriesTest.success && Array.isArray(categoriesTest.data)) {
    console.log('✅ Public API endpoints working');
    console.log(`   Categories available: ${categoriesTest.data.length}`);
  } else {
    console.log('❌ Public API endpoints failed');
    allTestsPassed = false;
  }
  
  // Test 4: Products API with pagination
  console.log('\n4. Testing Products API...');
  const productsTest = await testApiEndpoint('GET', '/api/products?page=1&limit=5');
  if (productsTest.success && productsTest.data.products) {
    console.log('✅ Products API working with pagination');
    console.log(`   Products returned: ${productsTest.data.products.length}`);
    console.log(`   Total products: ${productsTest.data.totalProducts || 'Unknown'}`);
  } else {
    console.log('❌ Products API failed');
    allTestsPassed = false;
  }
  
  // Test 5: Authentication System (without creating users)
  console.log('\n5. Testing Authentication System...');
  const authTest = await testApiEndpoint('GET', '/api/users');
  if (authTest.status === 401) {
    console.log('✅ Authentication system working (correctly blocks unauthorized access)');
  } else {
    console.log('❌ Authentication system not properly protecting endpoints');
    allTestsPassed = false;
  }
  
  // Test 6: Shop API (Cart functionality)
  console.log('\n6. Testing Shop API...');
  const shopTest = await testApiEndpoint('POST', '/api/shop/test');
  if (shopTest.success) {
    console.log('✅ Shop API accessible');
    console.log(`   Response: ${shopTest.data.message || 'Working'}`);
  } else {
    console.log('❌ Shop API failed');
    allTestsPassed = false;
  }
  
  // Test 7: Payment Processing Setup
  console.log('\n7. Testing Payment System Configuration...');
  const paymentTest = await testApiEndpoint('GET', '/api/payment-methods');
  if (paymentTest.success && Array.isArray(paymentTest.data)) {
    console.log('✅ Payment system configured');
    console.log(`   Payment methods available: ${paymentTest.data.length}`);
    const stripeEnabled = paymentTest.data.some(pm => pm.type === 'integration' && pm.isEnabled);
    console.log(`   Stripe integration: ${stripeEnabled ? 'Enabled' : 'Not enabled'}`);
  } else {
    console.log('❌ Payment system configuration failed');
    allTestsPassed = false;
  }
  
  // Test 8: Inventory System
  console.log('\n8. Testing Inventory Management...');
  const inventoryTest = await testApiEndpoint('GET', '/api/inventory?page=1&limit=5');
  if (inventoryTest.success && inventoryTest.data.inventory) {
    console.log('✅ Inventory system working');
    console.log(`   Products with inventory: ${inventoryTest.data.inventory.length}`);
  } else {
    console.log('❌ Inventory system failed');
    allTestsPassed = false;
  }
  
  // Test 9: File Upload System
  console.log('\n9. Testing File Upload Configuration...');
  const uploadTest = await testApiEndpoint('GET', '/api/uploads/buckets');
  if (uploadTest.success) {
    console.log('✅ File upload system configured');
    console.log('   Supabase Storage buckets initialized');
  } else {
    console.log('❌ File upload system failed');
    allTestsPassed = false;
  }
  
  console.log('\n' + '=' * 50);
  console.log('🎯 DEPLOYMENT VERIFICATION SUMMARY');
  console.log('=' * 50);
  
  if (allTestsPassed) {
    console.log('✅ ALL TESTS PASSED - SYSTEM READY FOR DEPLOYMENT');
    console.log('\n📋 Deployment Requirements Met:');
    console.log('   ✓ Application server running');
    console.log('   ✓ Database connectivity verified');
    console.log('   ✓ Authentication system active');
    console.log('   ✓ Public APIs functional');
    console.log('   ✓ Admin APIs protected');
    console.log('   ✓ E-commerce features working');
    console.log('   ✓ Payment system configured');
    console.log('   ✓ Inventory management active');
    console.log('   ✓ File upload system ready');
    
    console.log('\n🚀 READY TO DEPLOY TO PRODUCTION SERVER');
    return true;
  } else {
    console.log('❌ SOME TESTS FAILED - ADDRESS ISSUES BEFORE DEPLOYMENT');
    console.log('\n⚠️  Review failed tests above and ensure:');
    console.log('   - All environment variables are set');
    console.log('   - Database is accessible');
    console.log('   - Supabase configuration is correct');
    console.log('   - All dependencies are installed');
    return false;
  }
}

async function main() {
  try {
    const success = await verifyDeployment();
    process.exit(success ? 0 : 1);
  } catch (error) {
    console.error('Fatal verification error:', error.message);
    process.exit(1);
  }
}

main();