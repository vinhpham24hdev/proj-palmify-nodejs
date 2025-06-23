-- Enable Row Level Security for all tables
-- This script implements comprehensive RLS policies for the ecommerce platform

-- Enable RLS on all tables
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Admin-only tables (no customer access needed)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE banner_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Customer-specific policies
-- Customers can only access their own data
CREATE POLICY "customers_own_data" ON customers
    FOR ALL USING (auth.uid()::text = id);

-- Cart items - users can only access their own cart
CREATE POLICY "users_own_cart" ON cart_items
    FOR ALL USING (auth.uid()::text = customer_id);

-- Orders - users can only access their own orders
CREATE POLICY "users_own_orders" ON orders
    FOR ALL USING (auth.uid()::text = customer_id);

-- Order items - users can only access items from their own orders
CREATE POLICY "users_own_order_items" ON order_items
    FOR SELECT USING (
        order_id IN (
            SELECT id FROM orders WHERE customer_id = auth.uid()::text
        )
    );

-- Customer memberships - users can only access their own membership
CREATE POLICY "users_own_membership" ON customer_memberships
    FOR ALL USING (auth.uid()::text = customer_id);

-- Customer tags - users can only access their own tags
CREATE POLICY "users_own_tags" ON customer_tags
    FOR ALL USING (auth.uid()::text = customer_id);

-- Discount usages - users can only see their own discount usage
CREATE POLICY "users_own_discount_usage" ON discount_usages
    FOR SELECT USING (auth.uid()::text = customer_id);

-- Profiles - users can only access their own profile
CREATE POLICY "users_own_profile" ON profiles
    FOR ALL USING (auth.uid()::text = id);

-- Public read access for shop functionality
-- Products - public read access for shop browsing
CREATE POLICY "products_public_read" ON products
    FOR SELECT USING (is_active = true);

-- Categories - public read access
CREATE POLICY "categories_public_read" ON categories
    FOR SELECT USING (is_active = true);

-- Collections - public read access
CREATE POLICY "collections_public_read" ON collections
    FOR SELECT USING (is_active = true);

-- Brands - public read access
CREATE POLICY "brands_public_read" ON brands
    FOR SELECT USING (is_active = true);

-- Shipping methods - public read access
CREATE POLICY "shipping_methods_public_read" ON shipping_methods
    FOR SELECT USING (is_active = true);

-- Payment methods - public read access
CREATE POLICY "payment_methods_public_read" ON payment_methods
    FOR SELECT USING (is_active = true);

-- Banner slides - public read access for active banners
CREATE POLICY "banner_slides_public_read" ON banner_slides
    FOR SELECT USING (is_active = true);

-- Membership levels - public read access for active levels
CREATE POLICY "membership_levels_public_read" ON membership_levels
    FOR SELECT USING (is_active = true);

-- Menus - public read access for active menus
CREATE POLICY "menus_public_read" ON menus
    FOR SELECT USING (is_active = true);

-- Menu items - public read access for active menu items
CREATE POLICY "menu_items_public_read" ON menu_items
    FOR SELECT USING (is_active = true);

-- Product collections - public read access
CREATE POLICY "product_collections_public_read" ON product_collections
    FOR SELECT USING (true);

-- Admin-only access policies
-- These tables should only be accessible by authenticated admin users
-- For now, we'll allow service role access and restrict in application logic

-- Create admin check function
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    -- Check if user has admin role in app_metadata
    RETURN (
        SELECT COALESCE(
            (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
            false
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin-only policies for sensitive tables
CREATE POLICY "admin_only_discounts" ON discounts
    FOR ALL USING (is_admin());

CREATE POLICY "admin_only_activities" ON activities
    FOR ALL USING (is_admin());

CREATE POLICY "admin_only_tags" ON tags
    FOR ALL USING (is_admin());

CREATE POLICY "admin_only_membership_reminders" ON membership_reminders
    FOR ALL USING (is_admin());

CREATE POLICY "admin_only_membership_settings" ON membership_settings
    FOR ALL USING (is_admin());

-- Session management - users can only access their own sessions
CREATE POLICY "users_own_sessions" ON sessions
    FOR ALL USING (
        (sess->>'user_id')::text = auth.uid()::text
    );

-- Grant necessary permissions to authenticated users
GRANT SELECT ON products TO authenticated;
GRANT SELECT ON categories TO authenticated;
GRANT SELECT ON collections TO authenticated;
GRANT SELECT ON brands TO authenticated;
GRANT SELECT ON shipping_methods TO authenticated;
GRANT SELECT ON payment_methods TO authenticated;
GRANT SELECT ON banner_slides TO authenticated;
GRANT SELECT ON membership_levels TO authenticated;
GRANT SELECT ON menus TO authenticated;
GRANT SELECT ON menu_items TO authenticated;
GRANT SELECT ON product_collections TO authenticated;

-- Grant full access to user-specific tables for authenticated users
GRANT ALL ON customers TO authenticated;
GRANT ALL ON cart_items TO authenticated;
GRANT ALL ON orders TO authenticated;
GRANT SELECT ON order_items TO authenticated;
GRANT ALL ON customer_memberships TO authenticated;
GRANT ALL ON customer_tags TO authenticated;
GRANT SELECT ON discount_usages TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON sessions TO authenticated;

-- Enable realtime for relevant tables (optional)
-- ALTER PUBLICATION supabase_realtime ADD TABLE cart_items;
-- ALTER PUBLICATION supabase_realtime ADD TABLE orders;
-- ALTER PUBLICATION supabase_realtime ADD TABLE customer_memberships;