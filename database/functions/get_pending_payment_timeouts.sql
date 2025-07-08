-- Function to get information about pending payment timeouts
-- Useful for monitoring and admin dashboard

CREATE OR REPLACE FUNCTION get_pending_payment_timeouts()
RETURNS TABLE (
    order_id integer,
    order_number text,
    customer_id text,
    initiated_at timestamp with time zone,
    minutes_remaining integer,
    total_amount numeric,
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
        o.created_at as initiated_at,
        GREATEST(0, 15 - EXTRACT(EPOCH FROM (NOW() - o.created_at))/60)::integer as minutes_remaining,
        o.total_amount,
        o.currency
    FROM orders o
    WHERE o.status = 'pending'
    AND o.payment_intent_id IS NOT NULL  -- Payment was initiated
    AND o.created_at > NOW() - INTERVAL '15 minutes'  -- Still within timeout window
    ORDER BY o.created_at ASC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_pending_payment_timeouts() TO authenticated;
GRANT EXECUTE ON FUNCTION get_pending_payment_timeouts() TO service_role;