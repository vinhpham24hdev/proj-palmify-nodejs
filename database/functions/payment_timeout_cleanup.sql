-- Supabase database function to handle payment timeout cleanup
-- This function will be called periodically to check for timed-out payments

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
                SET stock_quantity = COALESCE(stock_quantity, 0) + order_item.quantity,
                    updated_at = NOW()
                WHERE id = order_item.product_id;

                RAISE NOTICE 'Restored % units for product % (order %)', 
                    order_item.quantity, order_item.product_id, timeout_order.id;
            END IF;
        END LOOP;

        -- Update order status to payment_failed
        UPDATE orders
        SET status = 'payment_failed',
            payment_failed_at = NOW(),
            updated_at = NOW()
        WHERE id = timeout_order.id;

        RAISE NOTICE 'Order % marked as payment_failed due to timeout', timeout_order.id;
    END LOOP;

    -- Log completion
    RAISE NOTICE 'Payment timeout cleanup completed at %', NOW();
END;
$$;

-- Grant execute permission to authenticated users (for API calls)
GRANT EXECUTE ON FUNCTION handle_payment_timeout_cleanup() TO authenticated;

-- Grant execute permission to service_role (for scheduled execution)
GRANT EXECUTE ON FUNCTION handle_payment_timeout_cleanup() TO service_role;