# Self-Hosted PostgreSQL Setup for Payment Timeout System

## Quick Setup

The payment timeout system works with **any PostgreSQL 12+ instance**, not just Supabase. Follow these steps:

### 1. Run the SQL Setup

Execute this in your PostgreSQL database:
```bash
psql your_database_url < database/self_hosted_setup.sql
```

Or run the SQL commands from `database/self_hosted_setup.sql` in your database admin tool.

### 2. Set Environment Variables

```bash
# For self-hosted PostgreSQL, use DATABASE_URL
DATABASE_URL=postgresql://username:password@host:port/database

# Don't set SUPABASE_URL if using self-hosted PostgreSQL
# SUPABASE_URL=  # Leave blank for self-hosted
```

### 3. Grant Permissions (if needed)

Replace `your_app_user` with your actual database user:
```sql
GRANT EXECUTE ON FUNCTION handle_payment_timeout_cleanup() TO your_app_user;
GRANT EXECUTE ON FUNCTION get_pending_payment_timeouts() TO your_app_user;
```

## What Gets Created

1. **`handle_payment_timeout_cleanup()`** - Main cleanup function that:
   - Finds orders pending >15 minutes with payment_intent_id
   - Restores inventory for all order items  
   - Marks orders as payment_failed
   - Logs all actions with NOTICE statements

2. **`get_pending_payment_timeouts()`** - Monitoring function that:
   - Returns orders still within 15-minute window
   - Shows time remaining, order details, totals
   - Used by admin API endpoints

3. **Scheduled Job** (optional) - Runs cleanup every 5 minutes:
   - Requires `pg_cron` extension
   - Needs superuser privileges to install
   - Automatically processes timeouts

## Testing

### Manual Cleanup
```sql
SELECT handle_payment_timeout_cleanup();
```

### Check Pending Timeouts  
```sql
SELECT * FROM get_pending_payment_timeouts();
```

### View Scheduled Jobs
```sql
SELECT * FROM cron.job;
```

## API Endpoints

Both endpoints work automatically with self-hosted PostgreSQL:

- **GET** `/api/admin/payment-timeouts` - Monitor pending payments
- **POST** `/api/admin/payment-timeouts/cleanup` - Force cleanup

## How It Works

### Detection Logic
The system automatically detects if you're using:
- **Supabase**: Uses RPC calls to `supabaseAdmin.rpc()`
- **Self-hosted**: Uses direct PostgreSQL connections

### Environment Detection
```javascript
if (process.env.SUPABASE_URL) {
  // Use Supabase RPC calls
} else {
  // Use direct PostgreSQL connection
}
```

## Benefits vs Node.js Timers

✅ **Reliability** - Database-level scheduling survives server restarts  
✅ **Scalability** - Works across multiple server instances  
✅ **Performance** - Direct database operations, no API overhead  
✅ **Monitoring** - Built-in PostgreSQL logging  
✅ **Flexibility** - Easy to adjust timing or add conditions  

## Troubleshooting

### pg_cron Extension Issues
If you can't install `pg_cron` (requires superuser):
1. Comment out the scheduled job section
2. Use manual cleanup via API: `POST /api/admin/payment-timeouts/cleanup`
3. Set up external cron job to call the API every 5 minutes

### Connection Issues
- Verify `DATABASE_URL` format: `postgresql://user:pass@host:port/db`
- Ensure your app user has EXECUTE permissions on the functions
- Check network connectivity to your PostgreSQL instance

### Function Not Found
- Run the setup SQL again: `psql your_db < database/self_hosted_setup.sql`
- Verify functions exist: `\df handle_payment_timeout_cleanup`