-- Direct PostgreSQL Payment Timeout System Setup
-- Works with any PostgreSQL 12+ instance (no Supabase required)

-- 1. Create the main cleanup function
CREATE OR REPLACE FUNCTION handle_payment_timeout_cleanup()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    timeout_order RECORD;
    order_item RECORD;
    orders_processed INTEGER := 0;
    total_inventory_restored INTEGER := 0;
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
        RAISE NOTICE 'Processing payment timeout for order % (%), created at %', 
            timeout_order.id, timeout_order.order_number, timeout_order.created_at;

        -- Restore inventory for all items in this order
        FOR order_item IN
            SELECT oi.product_id, oi.quantity
            FROM order_items oi
            WHERE oi.order_id = timeout_order.id
            AND oi.product_id IS NOT NULL
            AND oi.quantity > 0
        LOOP
            -- Restore inventory
            UPDATE products
            SET stock_quantity = COALESCE(stock_quantity, 0) + order_item.quantity
            WHERE id = order_item.product_id;

            IF FOUND THEN
                RAISE NOTICE 'Restored % units for product % (order %)', 
                    order_item.quantity, order_item.product_id, timeout_order.id;
                total_inventory_restored := total_inventory_restored + order_item.quantity;
            END IF;
        END LOOP;

        -- Update order status to payment_failed
        UPDATE orders
        SET status = 'payment_failed',
            payment_failed_at = NOW()
        WHERE id = timeout_order.id;

        orders_processed := orders_processed + 1;
        RAISE NOTICE 'Order % marked as payment_failed due to timeout', timeout_order.id;
    END LOOP;

    -- Log completion summary
    RAISE NOTICE 'Payment timeout cleanup completed: % orders processed, % inventory units restored', 
        orders_processed, total_inventory_restored;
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
    currency text,
    item_count integer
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
        COALESCE(o.final_total, o.total_amount, '0')::text as total_amount,
        COALESCE(o.currency, 'HKD') as currency,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.id)::integer as item_count
    FROM orders o
    WHERE o.status = 'pending'
    AND o.payment_intent_id IS NOT NULL  -- Payment was initiated
    AND o.created_at > NOW() - INTERVAL '15 minutes'  -- Still within timeout window
    ORDER BY o.created_at ASC;
END;
$$;

-- 3. Create a function to get timeout statistics
CREATE OR REPLACE FUNCTION get_timeout_statistics()
RETURNS TABLE (
    pending_orders integer,
    total_pending_value text,
    avg_minutes_remaining numeric,
    orders_due_soon integer
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::integer as pending_orders,
        COALESCE(SUM(COALESCE(o.final_total, o.total_amount, 0)), 0)::text as total_pending_value,
        COALESCE(AVG(15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60), 0)::numeric as avg_minutes_remaining,
        COUNT(CASE WHEN (15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60) < 5 THEN 1 END)::integer as orders_due_soon
    FROM orders o
    WHERE o.status = 'pending'
    AND o.payment_intent_id IS NOT NULL
    AND o.created_at > NOW() - INTERVAL '15 minutes';
END;
$$;

-- 4. Enable pg_cron extension for automatic scheduling (optional)
-- Note: This requires superuser privileges
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 5. Schedule the cleanup job to run every 5 minutes
-- Remove existing job first
SELECT cron.unschedule('payment-timeout-cleanup') WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'payment-timeout-cleanup'
);

-- Create new scheduled job
SELECT cron.schedule(
    'payment-timeout-cleanup',           -- Job name
    '*/5 * * * *',                      -- Every 5 minutes
    'SELECT handle_payment_timeout_cleanup();'  -- Function to execute
);

-- 6. Grant permissions for application user (replace 'your_app_user' with actual username)
-- GRANT EXECUTE ON FUNCTION handle_payment_timeout_cleanup() TO your_app_user;
-- GRANT EXECUTE ON FUNCTION get_pending_payment_timeouts() TO your_app_user;
-- GRANT EXECUTE ON FUNCTION get_timeout_statistics() TO your_app_user;

-- 7. Test the functions
SELECT handle_payment_timeout_cleanup();
SELECT 'Functions created successfully' as status;

-- To check scheduled jobs:
-- SELECT * FROM cron.job;

-- To remove the job if needed:
-- SELECT cron.unschedule('payment-timeout-cleanup');

-- Manual testing commands:
-- SELECT handle_payment_timeout_cleanup();
-- SELECT * FROM get_pending_payment_timeouts();
-- SELECT * FROM get_timeout_statistics();