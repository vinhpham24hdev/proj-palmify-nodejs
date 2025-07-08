# PostgreSQL Payment Timeout System

## Direct PostgreSQL Implementation (No Supabase Required)

This system provides enterprise-grade payment timeout management using standard PostgreSQL features that work with any PostgreSQL 12+ database.

## Quick Setup

### 1. Install Functions
Run this command to install all required functions:
```bash
psql $DATABASE_URL < database/postgresql_setup.sql
```

### 2. Set Environment Variable
```bash
# Point to your PostgreSQL database
DATABASE_URL=postgresql://username:password@host:port/database
```

### 3. Restart Your Application
The timeout service will automatically initialize and connect to your database.

## Database Functions

### Main Functions Created:

1. **`handle_payment_timeout_cleanup()`** - Main cleanup function
   - Finds orders pending >15 minutes with payment_intent_id
   - Restores inventory for all order items
   - Marks orders as payment_failed
   - Comprehensive logging with statistics

2. **`get_pending_payment_timeouts()`** - Monitoring function
   - Returns orders still within 15-minute window
   - Shows time remaining, order details, totals
   - Used by admin API endpoints

3. **`get_timeout_statistics()`** - Statistics function
   - Pending order counts and values
   - Average time remaining
   - Orders due soon (< 5 minutes)

### Automatic Scheduling (Optional)

The setup automatically enables pg_cron for 5-minute cleanup intervals:
```sql
-- Runs every 5 minutes automatically
SELECT cron.schedule('payment-timeout-cleanup', '*/5 * * * *', 'SELECT handle_payment_timeout_cleanup();');
```

## API Endpoints

All endpoints require admin authentication:

- **GET** `/api/admin/payment-timeouts` - Monitor pending payments
- **POST** `/api/admin/payment-timeouts/cleanup` - Force cleanup
- **GET** `/api/admin/payment-timeouts/stats` - Get statistics

## Manual Testing

```sql
-- Force cleanup
SELECT handle_payment_timeout_cleanup();

-- Check pending orders
SELECT * FROM get_pending_payment_timeouts();

-- View statistics
SELECT * FROM get_timeout_statistics();

-- Check scheduled jobs
SELECT * FROM cron.job;
```

## Benefits

✅ **No External Dependencies** - Pure PostgreSQL, no Supabase required  
✅ **Enterprise Reliability** - Database-level scheduling survives restarts  
✅ **High Performance** - Direct database operations, no API overhead  
✅ **Universal Compatibility** - Works with any PostgreSQL 12+ instance  
✅ **Automatic Scaling** - Handles multiple server instances seamlessly  
✅ **Built-in Monitoring** - PostgreSQL logging and statistics  
✅ **Easy Configuration** - Single DATABASE_URL environment variable  

## Troubleshooting

### Functions Not Found
```bash
# Re-run the setup
psql $DATABASE_URL < database/postgresql_setup.sql
```

### pg_cron Not Available
If automatic scheduling fails (requires superuser), use manual API calls:
```bash
# Set up external cron job to call cleanup API every 5 minutes
*/5 * * * * curl -X POST https://your-app.com/api/admin/payment-timeouts/cleanup -H "Authorization: Bearer YOUR_TOKEN"
```

### Connection Issues
- Verify DATABASE_URL format: `postgresql://user:pass@host:port/db`
- Check network connectivity to PostgreSQL
- Ensure application user has EXECUTE permissions on functions