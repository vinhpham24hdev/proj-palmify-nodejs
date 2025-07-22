#!/usr/bin/env tsx

/**
 * Test script for Drizzle-based Payment Timeout System
 * Run with: npm run test-timeout or tsx server/test-drizzle-timeout.ts
 */

import { executeDrizzleTimeoutCleanup, getDrizzlePendingTimeouts, getDrizzleTimeoutStatistics } from './lib/drizzleDatabase';

async function testDrizzleTimeoutSystem() {
  console.log('🚀 Testing Drizzle-based Payment Timeout System');
  console.log('==============================================\n');

  try {
    // Test 1: Get Statistics
    console.log('1. 📊 Getting timeout statistics...');
    const stats = await getDrizzleTimeoutStatistics();
    console.log('   Results:');
    console.log(`   - Pending Orders: ${stats.pendingOrders}`);
    console.log(`   - Total Pending Value: $${stats.totalPendingValue} HKD`);
    console.log(`   - Average Minutes Remaining: ${stats.avgMinutesRemaining}`);
    console.log(`   - Orders Due Soon: ${stats.ordersDueSoon}`);
    console.log('   ✅ Statistics retrieved successfully\n');

    // Test 2: Get Pending Timeouts
    console.log('2. ⏰ Getting pending timeouts...');
    const pending = await getDrizzlePendingTimeouts();
    console.log(`   Found ${pending.length} pending orders:`);
    
    pending.slice(0, 3).forEach((order, index) => {
      console.log(`   ${index + 1}. Order ${order.orderNumber}:`);
      console.log(`      - Minutes Remaining: ${order.minutesRemaining}`);
      console.log(`      - Value: $${order.finalTotal} ${order.currency}`);
      console.log(`      - Items: ${order.itemCount}`);
    });

    if (pending.length > 3) {
      console.log(`   ... and ${pending.length - 3} more orders`);
    }
    console.log('   ✅ Pending orders retrieved successfully\n');

    // Test 3: Cleanup (only if there are expired orders)
    console.log('3. 🧹 Testing timeout cleanup...');
    const expiredCount = pending.filter(order => order.minutesRemaining <= 0).length;
    
    if (expiredCount > 0) {
      console.log(`   Found ${expiredCount} expired orders - executing cleanup...`);
      const cleanup = await executeDrizzleTimeoutCleanup();
      console.log('   Cleanup Results:');
      console.log(`   - Orders Processed: ${cleanup.ordersProcessed}`);
      console.log(`   - Inventory Restored: ${cleanup.totalInventoryRestored} units`);
      console.log('   ✅ Cleanup executed successfully');
    } else {
      console.log('   No expired orders found - cleanup not needed');
      console.log('   ✅ System ready and healthy');
    }

    console.log('\n🎉 All Drizzle timeout system tests completed successfully!');
    console.log('\n💡 Benefits of Drizzle approach:');
    console.log('   • Type safety with TypeScript');
    console.log('   • Better error handling and debugging');
    console.log('   • More maintainable and testable code');
    console.log('   • Direct integration with existing codebase');
    console.log('   • No need for raw SQL function management');

  } catch (error) {
    console.error('❌ Error testing Drizzle timeout system:', error);
    console.log('\n🔧 Troubleshooting:');
    console.log('   • Check DATABASE_URL is properly configured');
    console.log('   • Ensure PostgreSQL database is accessible');
    console.log('   • Verify Drizzle schema matches database structure');
    console.log('   • Check for any missing database migrations');
  }
}

// Run the test
testDrizzleTimeoutSystem().catch(console.error);