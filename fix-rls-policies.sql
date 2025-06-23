-- Fix Row Level Security policies with correct column references

-- Drop any failed policies first
DROP POLICY IF EXISTS "products_public_read" ON products;
DROP POLICY IF EXISTS "categories_public_read" ON categories;
DROP POLICY IF EXISTS "collections_public_read" ON collections;
DROP POLICY IF EXISTS "brands_public_read" ON brands;
DROP POLICY IF EXISTS "shipping_methods_public_read" ON shipping_methods;
DROP POLICY IF EXISTS "payment_methods_public_read" ON payment_methods;
DROP POLICY IF EXISTS "banner_slides_public_read" ON banner_slides;
DROP POLICY IF EXISTS "membership_levels_public_read" ON membership_levels;
DROP POLICY IF EXISTS "menus_public_read" ON menus;
DROP POLICY IF EXISTS "menu_items_public_read" ON menu_items;

-- Create corrected public read policies
-- Products - public read access for active products
CREATE POLICY "products_public_read" ON products
    FOR SELECT USING (is_active = true);

-- Categories - public read access for active categories  
CREATE POLICY "categories_public_read" ON categories
    FOR SELECT USING (is_active = true);

-- Collections - public read access (no is_active column)
CREATE POLICY "collections_public_read" ON collections
    FOR SELECT USING (true);

-- Brands - public read access for active brands
CREATE POLICY "brands_public_read" ON brands
    FOR SELECT USING (is_active = true);

-- Shipping methods - public read access for active methods
CREATE POLICY "shipping_methods_public_read" ON shipping_methods
    FOR SELECT USING (is_active = true);

-- Payment methods - public read access for active methods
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

-- Create admin check function if it doesn't exist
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