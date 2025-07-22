# PostgreSQL Payment Timeout System - Drizzle ORM Implementation

## Overview

This document explains how to implement the PostgreSQL Payment Timeout System using Drizzle ORM instead of raw SQL functions. The Drizzle approach provides better type safety, error handling, and maintainability while achieving the same functionality.

## Architecture Comparison

### Original Approach (SQL Functions)
- Uses PostgreSQL stored procedures (`handle_payment_timeout_cleanup()`, `get_pending_payment_timeouts()`)
- Database-centric scheduling with `pg_cron` extension
- Raw SQL with manual error handling
- Direct database execution

### Drizzle Approach (TypeScript/ORM)
- Uses TypeScript classes with Drizzle ORM queries
- Application-level scheduling (node-cron, bull-queue, etc.)
- Type-safe queries with automatic validation
- Better integration with existing codebase

## Implementation

### 1. Drizzle Timeout Service

**File:** `server/services/drizzleTimeoutService.ts`

```typescript
import { db } from '../db';
import { orders, orderItems, products } from '@shared/schema';
import { eq, and, isNotNull, sql, count, sum } from 'drizzle-orm';

export class DrizzleTimeoutService {
  // Execute payment timeout cleanup
  async executeTimeoutCleanup(): Promise<{
    ordersProcessed: number;
    totalInventoryRestored: number;
  }>

  // Get pending timeouts
  async getPendingTimeouts(): Promise<Array<PendingTimeout>>

  // Get timeout statistics
  async getTimeoutStatistics(): Promise<TimeoutStatistics>
}
```

### 2. Database Integration

**File:** `server/lib/drizzleDatabase.ts`

```typescript
import { createDrizzleTimeoutService } from '../services/drizzleTimeoutService';

// Initialize service
export async function initializeDrizzleTimeoutService(): Promise<DrizzleTimeoutService | null>

// Execute cleanup
export async function executeDrizzleTimeoutCleanup(): Promise<CleanupResult>

// Get pending timeouts
export async function getDrizzlePendingTimeouts(): Promise<PendingTimeout[]>
```

### 3. API Endpoints

**File:** `server/api/timeout-drizzle.ts`

```typescript
// POST /api/timeout/drizzle/cleanup - Execute timeout cleanup
// GET /api/timeout/drizzle/pending - Get pending timeouts
// GET /api/timeout/drizzle/stats - Get timeout statistics
// GET /api/timeout/compare - Compare SQL vs Drizzle approaches
```

## Key Features

### Type Safety
- All database queries are type-checked at compile time
- Automatic validation of field types and relationships
- IDE autocomplete and error detection

### Error Handling
- Comprehensive try/catch blocks with detailed error messages
- Proper logging for debugging and monitoring
- Graceful handling of database connection issues

### Maintainability
- Clear separation of concerns between service, database, and API layers
- Easy to test individual components
- Better integration with existing TypeScript codebase

### Performance Considerations
- Uses connection pooling from main database connection
- Batch operations for inventory restoration
- Efficient queries with proper indexing

## Usage Examples

### Execute Cleanup
```typescript
import { executeDrizzleTimeoutCleanup } from './lib/drizzleDatabase';

const result = await executeDrizzleTimeoutCleanup();
console.log(`Processed ${result.ordersProcessed} orders`);
console.log(`Restored ${result.totalInventoryRestored} inventory units`);
```

### Get Pending Orders
```typescript
import { getDrizzlePendingTimeouts } from './lib/drizzleDatabase';

const pending = await getDrizzlePendingTimeouts();
pending.forEach(order => {
  console.log(`Order ${order.orderNumber}: ${order.minutesRemaining} minutes remaining`);
});
```

### Get Statistics
```typescript
import { getDrizzleTimeoutStatistics } from './lib/drizzleDatabase';

const stats = await getDrizzleTimeoutStatistics();
console.log(`${stats.pendingOrders} pending orders worth $${stats.totalPendingValue}`);
console.log(`${stats.ordersDueSoon} orders due soon`);
```

## API Testing

### Get Statistics
```bash
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:5000/api/timeout/drizzle/stats
```

### Execute Cleanup
```bash
curl -X POST -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:5000/api/timeout/drizzle/cleanup
```

### Compare Approaches
```bash
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:5000/api/timeout/compare
```

## Scheduling Options

### Option 1: Node-cron
```typescript
import cron from 'node-cron';
import { executeDrizzleTimeoutCleanup } from './lib/drizzleDatabase';

// Run cleanup every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  try {
    await executeDrizzleTimeoutCleanup();
  } catch (error) {
    console.error('Scheduled cleanup failed:', error);
  }
});
```

### Option 2: Bull Queue
```typescript
import Queue from 'bull';
import { executeDrizzleTimeoutCleanup } from './lib/drizzleDatabase';

const timeoutQueue = new Queue('timeout cleanup', process.env.REDIS_URL);

// Add recurring job
timeoutQueue.add('cleanup', {}, {
  repeat: { cron: '*/5 * * * *' }
});

// Process job
timeoutQueue.process('cleanup', async (job) => {
  await executeDrizzleTimeoutCleanup();
});
```

### Option 3: External Scheduler (cron, GitHub Actions, etc.)
```bash
# Crontab entry
*/5 * * * * curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://your-app.com/api/timeout/drizzle/cleanup
```

## Migration from SQL Functions

### Step 1: Keep Both Systems Running
- Original SQL functions continue working
- Drizzle system runs in parallel
- Compare results for validation

### Step 2: Test Thoroughly
- Verify identical results between approaches
- Test error handling and edge cases
- Monitor performance differences

### Step 3: Switch Over
- Update scheduling to use Drizzle endpoints
- Remove SQL function dependencies
- Clean up database functions (optional)

## Benefits of Drizzle Approach

1. **Type Safety**: Compile-time validation of all queries
2. **Better Testing**: Easy to mock and unit test
3. **Error Handling**: Comprehensive error reporting
4. **Integration**: Seamless with existing TypeScript codebase
5. **Flexibility**: Easy to extend with additional features
6. **Debugging**: Better stack traces and logging
7. **Maintainability**: Clear separation of concerns

## Considerations

1. **Scheduling**: Requires external scheduler (no built-in pg_cron)
2. **Performance**: Slightly higher overhead than raw SQL
3. **Complexity**: More application code vs database-centric approach
4. **Deployment**: Need to ensure scheduler runs with application

## Production Recommendations

1. Use a robust scheduling solution (Bull Queue with Redis)
2. Implement proper monitoring and alerting
3. Add metrics collection for cleanup operations
4. Consider circuit breaker patterns for database failures
5. Use environment-specific configurations for timeouts
6. Implement gradual rollout for large-scale systems

## Conclusion

The Drizzle ORM approach provides a more maintainable, type-safe, and testable solution for payment timeout handling while maintaining all the functionality of the original SQL-based system. Choose this approach when:

- Type safety is important
- You prefer application-level control
- Integration with existing TypeScript codebase is key
- You need better error handling and monitoring
- Your team is more comfortable with TypeScript than SQL functions

The original SQL function approach remains valid for teams that prefer database-centric solutions or need the absolute minimum overhead.