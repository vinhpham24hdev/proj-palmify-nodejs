# Universal Payment Timeout Setup Instructions

## Works with Both Supabase AND Self-Hosted PostgreSQL 🎉

## Database Functions Setup

The payment timeout system uses Supabase database functions and scheduled jobs. All functions have been created via SQL commands.

### Functions Created:

1. **`handle_payment_timeout_cleanup()`** - Main cleanup function
   - Finds orders pending for >15 minutes with payment_intent_id
   - Restores inventory for all order items
   - Marks orders as payment_failed
   - Logs all actions

2. **`get_pending_payment_timeouts()`** - Monitoring function
   - Returns orders still within 15-minute timeout window
   - Shows time remaining, order details, totals
   - Used by admin API endpoints

### Scheduled Job Setup (Optional)

To enable automatic cleanup every 5 minutes, run this in Supabase SQL Editor:

```sql
-- Enable pg_cron extension (requires superuser)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule cleanup every 5 minutes
SELECT cron.schedule(
    'payment-timeout-cleanup',
    '*/5 * * * *',
    'SELECT handle_payment_timeout_cleanup();'
);
```

### Manual Testing

Force cleanup immediately:
```sql
SELECT handle_payment_timeout_cleanup();
```

Check pending timeouts:
```sql
SELECT * FROM get_pending_payment_timeouts();
```

### API Endpoints

- `GET /api/admin/payment-timeouts` - Monitor pending payments
- `POST /api/admin/payment-timeouts/cleanup` - Force cleanup

### Benefits of Database-Level Approach

1. **Universal** - Works with Supabase AND self-hosted PostgreSQL 12+
2. **Reliability** - Database-level scheduling more reliable than Node.js timers  
3. **Scalability** - Works across multiple server instances
4. **Persistence** - Survives server restarts and deployments
5. **Performance** - Direct database operations without API overhead
6. **Monitoring** - Built-in PostgreSQL logging and monitoring
7. **Flexibility** - Easy to adjust timing, add conditions, or enhance logic

### For Self-Hosted PostgreSQL

See `database/self_hosted_instructions.md` for complete setup guide.