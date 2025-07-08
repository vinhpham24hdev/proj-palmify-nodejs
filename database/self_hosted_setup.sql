-- Self-hosted PostgreSQL setup for payment timeout system
-- This works with any PostgreSQL 12+ instance

-- 1. Create the main cleanup function
CREATE OR REPLACE FUNCTION handle_payment_timeout_cleanup()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    timeout_order RECORD;
    order_item RECORD;
    current_product RECORD;
BEGIN
    -- Find orders that are still pending and have been initiated more than 15 minutes ago
    FOR timeout_order IN
        SELECT o.id, o.order_number, o.created_at
        FROM orders o
        WHERE o.status = 'pending'
        AND o.payment_intent_id IS NOT NULL  -- Payment was initiated
        AND o.created_at < NOW() - INTERVAL '15 minutes'
    LOOP
        -- Log the timeout action
        RAISE NOTICE 'Processing payment timeout for order %, created at %', 
            timeout_order.id, timeout_order.created_at;

        -- Restore inventory for all items in this order
        FOR order_item IN
            SELECT oi.product_id, oi.quantity
            FROM order_items oi
            WHERE oi.order_id = timeout_order.id
            AND oi.product_id IS NOT NULL
            AND oi.quantity > 0
        LOOP
            -- Get current product info
            SELECT stock_quantity INTO current_product
            FROM products
            WHERE id = order_item.product_id;

            IF FOUND THEN
                -- Restore inventory
                UPDATE products
                SET stock_quantity = COALESCE(stock_quantity, 0) + order_item.quantity
                WHERE id = order_item.product_id;

                RAISE NOTICE 'Restored % units for product % (order %)', 
                    order_item.quantity, order_item.product_id, timeout_order.id;
            END IF;
        END LOOP;

        -- Update order status to payment_failed
        UPDATE orders
        SET status = 'payment_failed',
            payment_failed_at = NOW()
        WHERE id = timeout_order.id;

        RAISE NOTICE 'Order % marked as payment_failed due to timeout', timeout_order.id;
    END LOOP;

    -- Log completion
    RAISE NOTICE 'Payment timeout cleanup completed at %', NOW();
END;
$$;

-- 2. Create monitoring function
CREATE OR REPLACE FUNCTION get_pending_payment_timeouts()
RETURNS TABLE (
    order_id integer,
    order_number text,
    customer_id text,
    initiated_at text,
    minutes_remaining integer,
    total_amount text,
    currency text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        o.id as order_id,
        o.order_number,
        o.customer_id,
        o.created_at::text as initiated_at,
        GREATEST(0, 15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60)::integer as minutes_remaining,
        o.total_amount::text,
        COALESCE(o.currency, 'HKD') as currency
    FROM orders o
    WHERE o.status = 'pending'
    AND o.payment_intent_id IS NOT NULL  -- Payment was initiated
    AND o.created_at > NOW() - INTERVAL '15 minutes'  -- Still within timeout window
    ORDER BY o.created_at ASC;
END;
$$;

-- 3. Enable pg_cron extension for automatic scheduling
-- Note: This requires superuser privileges
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 4. Schedule the cleanup job to run every 5 minutes
SELECT cron.schedule(
    'payment-timeout-cleanup',           -- Job name
    '*/5 * * * *',                      -- Every 5 minutes
    'SELECT handle_payment_timeout_cleanup();'  -- Function to execute
);

-- 5. Alternative: Manual trigger approach if pg_cron is not available
-- You can call this from your application periodically:
-- SELECT handle_payment_timeout_cleanup();

-- 6. Grant permissions for application user
-- Replace 'your_app_user' with your actual database user
-- GRANT EXECUTE ON FUNCTION handle_payment_timeout_cleanup() TO your_app_user;
-- GRANT EXECUTE ON FUNCTION get_pending_payment_timeouts() TO your_app_user;

-- To check scheduled jobs:
-- SELECT * FROM cron.job;

-- To remove the job if needed:
-- SELECT cron.unschedule('payment-timeout-cleanup');

-- Manual test:
-- SELECT handle_payment_timeout_cleanup();
-- SELECT * FROM get_pending_payment_timeouts();