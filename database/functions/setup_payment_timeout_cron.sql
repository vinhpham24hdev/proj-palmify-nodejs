-- Setup pg_cron job for payment timeout cleanup
-- This will run every 5 minutes to check for timed-out payments

-- Enable pg_cron extension (requires superuser privileges)
-- Note: This needs to be run by Supabase admin or via Dashboard
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the payment timeout cleanup to run every 5 minutes
-- This ensures timely cleanup without overwhelming the system
SELECT cron.schedule(
    'payment-timeout-cleanup',           -- Job name
    '*/5 * * * *',                      -- Every 5 minutes
    'SELECT handle_payment_timeout_cleanup();'  -- Function to execute
);

-- Alternative: Run every minute for more responsive cleanup
-- SELECT cron.schedule(
--     'payment-timeout-cleanup',
--     '* * * * *',                        -- Every minute
--     'SELECT handle_payment_timeout_cleanup();'
-- );

-- To check scheduled jobs:
-- SELECT * FROM cron.job;

-- To remove the job if needed:
-- SELECT cron.unschedule('payment-timeout-cleanup');