-- Payment Timeout Functions for PostgreSQL
-- These functions provide the core payment timeout functionality
-- The scheduling is now handled by Node.js jobs (server/jobs/paymentTimeoutJob.ts)

-- 1. Main cleanup function (can be called manually if needed)
CREATE OR REPLACE FUNCTION handle_payment_timeout_cleanup()
RETURNS TABLE (
    orders_processed integer,
    inventory_restored integer
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    timeout_order record;
    timeout_item record;
    orders_processed integer := 0;
    total_inventory_restored integer := 0;
BEGIN
    -- Process orders that are pending and older than 15 minutes
    FOR timeout_order IN 
        SELECT id, order_number, customer_id, created_at, final_total
        FROM orders 
        WHERE status = 'pending' 
        AND payment_intent_id IS NOT NULL
        AND created_at < NOW() - INTERVAL '15 minutes'
    LOOP
        -- Restore inventory for each item in the order
        FOR timeout_item IN 
            SELECT oi.product_id, oi.quantity
            FROM order_items oi
            WHERE oi.order_id = timeout_order.id 
            AND oi.product_id IS NOT NULL
        LOOP
            -- Restore stock quantity
            UPDATE products 
            SET stock_quantity = COALESCE(stock_quantity, 0) + timeout_item.quantity
            WHERE id = timeout_item.product_id;
            
            total_inventory_restored := total_inventory_restored + timeout_item.quantity;
            RAISE NOTICE 'Restored % units for product ID %', timeout_item.quantity, timeout_item.product_id;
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
        
    RETURN QUERY SELECT orders_processed, total_inventory_restored;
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
    final_total text,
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
        o.final_total::text as final_total,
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
        COALESCE(SUM(o.final_total), 0)::text as total_pending_value,
        COALESCE(AVG(15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60), 0)::numeric as avg_minutes_remaining,
        COUNT(CASE WHEN (15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60) < 5 THEN 1 END)::integer as orders_due_soon
    FROM orders o
    WHERE o.status = 'pending'
    AND o.payment_intent_id IS NOT NULL
    AND o.created_at > NOW() - INTERVAL '15 minutes';
END;
$$;

-- NOTE: Automatic scheduling is now handled by Node.js jobs
-- See server/jobs/paymentTimeoutJob.ts for the cron job implementation
-- This provides better Kubernetes compatibility without requiring database extensions

-- Manual testing commands:
-- SELECT * FROM handle_payment_timeout_cleanup();
-- SELECT * FROM get_pending_payment_timeouts();
-- SELECT * FROM get_timeout_statistics();