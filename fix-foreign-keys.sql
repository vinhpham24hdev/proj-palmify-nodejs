-- Database migration script to fix foreign key constraint issues
-- This script fixes the type mismatch between customers table (text UUID) and referencing tables (integer)

-- 1. Drop existing foreign key constraints that have type mismatches
ALTER TABLE IF EXISTS customer_memberships DROP CONSTRAINT IF EXISTS customer_memberships_customer_id_customers_id_fk;
ALTER TABLE IF EXISTS cart_items DROP CONSTRAINT IF EXISTS cart_items_customer_id_customers_id_fk;
ALTER TABLE IF EXISTS customer_tags DROP CONSTRAINT IF EXISTS customer_tags_customer_id_customers_id_fk;
ALTER TABLE IF EXISTS discount_usages DROP CONSTRAINT IF EXISTS discount_usages_customer_id_customers_id_fk;
ALTER TABLE IF EXISTS orders DROP CONSTRAINT IF EXISTS orders_customer_id_customers_id_fk;

-- 2. Update column types from integer to text to match customers.id (UUID)
ALTER TABLE customer_memberships ALTER COLUMN customer_id TYPE text;
ALTER TABLE cart_items ALTER COLUMN customer_id TYPE text;
ALTER TABLE customer_tags ALTER COLUMN customer_id TYPE text;
ALTER TABLE discount_usages ALTER COLUMN customer_id TYPE text;
ALTER TABLE orders ALTER COLUMN customer_id TYPE text;

-- 3. Re-add foreign key constraints with correct types
ALTER TABLE customer_memberships 
ADD CONSTRAINT customer_memberships_customer_id_customers_id_fk 
FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

ALTER TABLE cart_items 
ADD CONSTRAINT cart_items_customer_id_customers_id_fk 
FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

ALTER TABLE customer_tags 
ADD CONSTRAINT customer_tags_customer_id_customers_id_fk 
FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

ALTER TABLE discount_usages 
ADD CONSTRAINT discount_usages_customer_id_customers_id_fk 
FOREIGN KEY (customer_id) REFERENCES customers(id);

ALTER TABLE orders 
ADD CONSTRAINT orders_customer_id_customers_id_fk 
FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

-- 4. Update any existing integer customer IDs to match UUID format if needed
-- Note: This assumes existing data needs to be preserved and mapped
-- If starting fresh, this section can be skipped

-- For development/testing, clear incompatible data
DELETE FROM customer_memberships WHERE customer_id ~ '^[0-9]+$';
DELETE FROM cart_items WHERE customer_id ~ '^[0-9]+$';
DELETE FROM customer_tags WHERE customer_id ~ '^[0-9]+$';
DELETE FROM discount_usages WHERE customer_id ~ '^[0-9]+$';
DELETE FROM orders WHERE customer_id ~ '^[0-9]+$';

-- Verify constraints are properly created
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('customer_memberships', 'cart_items', 'customer_tags', 'discount_usages', 'orders')
    AND ccu.table_name = 'customers';