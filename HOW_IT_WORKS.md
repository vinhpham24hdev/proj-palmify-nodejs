# How the PostgreSQL Payment Timeout System Works

## Overview

The system automatically protects your inventory and manages abandoned payments using pure PostgreSQL database functions. When customers start payment but don't complete it within 15 minutes, the system automatically restores inventory and marks orders as failed.

## Step-by-Step Flow

### 1. Customer Places Order
```
Customer adds items to cart → Creates order → Inventory is reserved
```
- Order status: `pending`
- Inventory: Reduced immediately 
- Payment timer: Starts counting

### 2. Payment Processing Window (15 minutes)
```
Customer enters payment details → Stripe processes payment
```
- System waits for payment completion
- Inventory stays reserved for the customer
- Other customers cannot buy the same items

### 3. Automatic Cleanup (Every 5 minutes)
```
Database function runs → Checks for abandoned orders → Restores inventory
```

**PostgreSQL function checks:**
- Orders older than 15 minutes
- Status still `pending` 
- Has `payment_intent_id` (payment was started)

**If timeout found:**
- Restores inventory quantities
- Marks order as `payment_failed`
- Logs detailed information

## Database Functions

### `handle_payment_timeout_cleanup()`
**What it does:**
- Finds abandoned orders (>15 minutes, still pending)
- Restores inventory for each product in the order
- Updates order status to `payment_failed`
- Logs everything with detailed notices

**Example log:**
```
NOTICE: Processing payment timeout for order 98 (ORD-123), created at 2025-07-08 04:15:00
NOTICE: Restored 2 units for product 8 (order 98)
NOTICE: Order 98 marked as payment_failed due to timeout
NOTICE: Payment timeout cleanup completed: 1 orders processed, 2 inventory units restored
```

### `get_pending_payment_timeouts()`
**Returns information about orders still within timeout window:**
- Order details and customer info
- Minutes remaining until timeout
- Total order value
- Number of items

### `get_timeout_statistics()`
**Provides analytics:**
- Total pending orders
- Combined value of pending orders
- Average time remaining
- Orders due to timeout soon (<5 minutes)

## Automatic Scheduling

### pg_cron Extension
**Runs every 5 minutes automatically:**
```sql
SELECT cron.schedule(
    'payment-timeout-cleanup',
    '*/5 * * * *',  -- Every 5 minutes
    'SELECT handle_payment_timeout_cleanup();'
);
```

**Benefits:**
- Runs independently of your application
- Continues working even if app restarts
- Database-level reliability
- No memory usage in your application

## Real Example

**Scenario:** Customer starts buying 3 units of Product #8

```
Time 00:00 - Order created, inventory: 100 → 97 units
Time 00:05 - Customer enters payment details
Time 00:10 - Customer gets distracted, leaves page
Time 00:15 - Timeout cleanup runs, inventory: 97 → 100 units
```

**Database logs:**
```
NOTICE: Processing payment timeout for order 97
NOTICE: Restored 3 units for product 8 (order 97)  
NOTICE: Order 97 marked as payment_failed due to timeout
```

## API Monitoring

### Check System Status
```bash
GET /api/admin/payment-timeouts
```
**Returns:**
- List of orders currently pending payment
- Time remaining for each order
- Total count and value

### Force Cleanup
```bash
POST /api/admin/payment-timeouts/cleanup
```
**Triggers immediate cleanup of all timeouts**

### View Statistics
```bash
GET /api/admin/payment-timeouts/stats
```
**Returns analytics about pending payments**

## Why This Approach Works

### Reliability
- **Database-level execution** - Functions run even if your app crashes
- **Scheduled automatically** - No manual intervention needed
- **Transaction safety** - All inventory changes are atomic

### Performance
- **Direct database operations** - No API calls or network overhead
- **Connection pooling** - Efficient resource management
- **Minimal memory usage** - Runs in PostgreSQL, not your application

### Scalability
- **Multi-instance ready** - Works with multiple app servers
- **No coordination needed** - Database handles all synchronization
- **Zero configuration** - Set DATABASE_URL and it works

## Technical Details

### Connection Management
```typescript
// Connection pool configuration
const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,                    // Max connections
  idleTimeoutMillis: 30000,   // Close idle connections
  connectionTimeoutMillis: 2000 // Connection timeout
});
```

### Error Handling
- Graceful degradation if pg_cron unavailable
- Manual API endpoints as backup
- Detailed error logging and reporting

### Security
- All functions use `SECURITY DEFINER`
- Admin authentication required for API endpoints
- Proper input validation and sanitization

This system provides enterprise-level payment timeout management with minimal overhead and maximum reliability.