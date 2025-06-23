#!/usr/bin/env node

/**
 * Complete Local Database Setup Script
 * Run this single command to set up your entire database from scratch
 * Usage: node setup-local-database.js
 */

import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function setupCompleteDatabase() {
  console.log('🚀 Starting complete database setup...');
  
  try {
    // Step 1: Drop and recreate schema for fresh start
    console.log('📝 Creating fresh schema...');
    await pool.query('DROP SCHEMA IF EXISTS public CASCADE;');
    await pool.query('CREATE SCHEMA public;');
    await pool.query('GRANT ALL ON SCHEMA public TO postgres;');
    await pool.query('GRANT ALL ON SCHEMA public TO public;');
    
    // Step 2: Create all tables
    console.log('🏗️  Creating tables...');
    await createTables();
    
    // Step 3: Insert sample data
    console.log('📊 Adding sample data...');
    await insertSampleData();
    
    // Step 4: Enable Row Level Security
    console.log('🔒 Enabling security policies...');
    await enableRLS();
    
    // Step 5: Verify setup
    console.log('✅ Verifying setup...');
    await verifySetup();
    
    console.log('🎉 Database setup complete!');
    console.log('Admin login: admin@example.com / admin123456');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function createTables() {
  const createTablesSQL = `
    -- Enable UUID extension
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    
    -- Customers table (Supabase Auth compatible)
    CREATE TABLE customers (
      id TEXT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      name VARCHAR(255),
      phone VARCHAR(50),
      address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Categories table
    CREATE TABLE categories (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Brands table
    CREATE TABLE brands (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      logo_url TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Collections table
    CREATE TABLE collections (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Products table
    CREATE TABLE products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      sku VARCHAR(100) UNIQUE,
      stock_quantity INTEGER DEFAULT 0,
      category_id INTEGER REFERENCES categories(id),
      brand_id INTEGER REFERENCES brands(id),
      image_url TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Product Collections junction table
    CREATE TABLE product_collections (
      id SERIAL PRIMARY KEY,
      product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
      collection_id INTEGER REFERENCES collections(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Cart Items table
    CREATE TABLE cart_items (
      id SERIAL PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Orders table
    CREATE TABLE orders (
      id SERIAL PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id),
      order_number VARCHAR(100) UNIQUE NOT NULL,
      status VARCHAR(50) DEFAULT 'pending',
      total_amount DECIMAL(10,2) NOT NULL,
      shipping_address TEXT,
      payment_status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Order Items table
    CREATE TABLE order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Shipping Methods table
    CREATE TABLE shipping_methods (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Payment Methods table
    CREATE TABLE payment_methods (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Discounts table
    CREATE TABLE discounts (
      id SERIAL PRIMARY KEY,
      code VARCHAR(100) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      type VARCHAR(50) NOT NULL,
      value DECIMAL(10,2) NOT NULL,
      min_order_amount DECIMAL(10,2),
      max_uses INTEGER,
      current_uses INTEGER DEFAULT 0,
      is_active BOOLEAN DEFAULT true,
      start_date TIMESTAMP,
      end_date TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Discount Usages table
    CREATE TABLE discount_usages (
      id SERIAL PRIMARY KEY,
      discount_id INTEGER REFERENCES discounts(id),
      customer_id TEXT REFERENCES customers(id),
      order_id INTEGER REFERENCES orders(id),
      used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Tags table
    CREATE TABLE tags (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      color VARCHAR(7) DEFAULT '#3B82F6',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Customer Tags junction table
    CREATE TABLE customer_tags (
      id SERIAL PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
      tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Membership Levels table
    CREATE TABLE membership_levels (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      min_spending DECIMAL(10,2) DEFAULT 0,
      discount_percentage DECIMAL(5,2) DEFAULT 0,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Customer Memberships table
    CREATE TABLE customer_memberships (
      id SERIAL PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
      membership_level_id INTEGER REFERENCES membership_levels(id),
      total_spending DECIMAL(10,2) DEFAULT 0,
      join_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Activities table (for admin dashboard)
    CREATE TABLE activities (
      id SERIAL PRIMARY KEY,
      type VARCHAR(100) NOT NULL,
      description TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Banner Slides table
    CREATE TABLE banner_slides (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255),
      subtitle TEXT,
      image_url TEXT NOT NULL,
      link_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Menus table
    CREATE TABLE menus (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      location VARCHAR(100),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Menu Items table
    CREATE TABLE menu_items (
      id SERIAL PRIMARY KEY,
      menu_id INTEGER REFERENCES menus(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      url VARCHAR(500),
      sort_order INTEGER DEFAULT 0,
      parent_id INTEGER REFERENCES menu_items(id),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Profiles table (for additional user data)
    CREATE TABLE profiles (
      id TEXT PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
      first_name VARCHAR(255),
      last_name VARCHAR(255),
      avatar_url TEXT,
      bio TEXT,
      website VARCHAR(500),
      location VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Sessions table (for session management)
    CREATE TABLE sessions (
      sid VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
      sess JSON NOT NULL,
      expire TIMESTAMP(6) NOT NULL
    );

    -- Membership Reminders table
    CREATE TABLE membership_reminders (
      id SERIAL PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      reminder_date TIMESTAMP NOT NULL,
      is_sent BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Membership Settings table
    CREATE TABLE membership_settings (
      id SERIAL PRIMARY KEY,
      setting_key VARCHAR(255) NOT NULL UNIQUE,
      setting_value TEXT,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes for better performance
    CREATE INDEX idx_products_category ON products(category_id);
    CREATE INDEX idx_products_brand ON products(brand_id);
    CREATE INDEX idx_cart_items_customer ON cart_items(customer_id);
    CREATE INDEX idx_orders_customer ON orders(customer_id);
    CREATE INDEX idx_order_items_order ON order_items(order_id);
    CREATE INDEX idx_sessions_expire ON sessions(expire);
  `;

  await pool.query(createTablesSQL);
}

async function insertSampleData() {
  // Insert sample categories
  await pool.query(`
    INSERT INTO categories (name, description) VALUES
    ('Face', 'Facial cosmetics and skincare'),
    ('Eyes', 'Eye makeup and treatments'),
    ('Lips', 'Lipsticks, glosses, and lip care'),
    ('Nails', 'Nail polish and nail care'),
    ('Skincare', 'Skincare and beauty treatments');
  `);

  // Insert sample brands
  await pool.query(`
    INSERT INTO brands (name, description, logo_url) VALUES
    ('Luxe Beauty', 'Premium luxury cosmetics', 'https://example.com/luxe-logo.png'),
    ('Natural Glow', 'Organic and natural beauty products', 'https://example.com/natural-logo.png'),
    ('Urban Chic', 'Modern urban beauty essentials', 'https://example.com/urban-logo.png'),
    ('Classic Beauty', 'Timeless beauty classics', 'https://example.com/classic-logo.png'),
    ('Radiant Co', 'Radiant beauty solutions', 'https://example.com/radiant-logo.png');
  `);

  // Insert sample collections
  await pool.query(`
    INSERT INTO collections (name, description) VALUES
    ('Summer Collection', 'Bright and vibrant summer looks'),
    ('Evening Elegance', 'Sophisticated evening makeup'),
    ('Natural Beauty', 'Minimalist natural looks'),
    ('Bold & Beautiful', 'Statement makeup pieces');
  `);

  // Insert sample products with Supabase storage URLs
  await pool.query(`
    INSERT INTO products (name, description, price, sku, stock_quantity, category_id, brand_id, image_url) VALUES
    ('Luminous Foundation', 'Full coverage liquid foundation with SPF 30', 45.99, 'LUX-FOUND-001', 50, 1, 1, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/2-luminous-foundation.jpg'),
    ('Rose Gold Lipstick', 'Creamy matte lipstick in rose gold shade', 28.99, 'LUX-LIP-001', 75, 3, 1, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/3-rose-gold-lipstick.jpg'),
    ('Volumizing Mascara', 'Waterproof mascara for dramatic lashes', 24.99, 'LUX-MASC-001', 100, 2, 1, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/4-volumizing-mascara.jpg'),
    ('Glow Highlighter Palette', '4-shade highlighter palette for radiant glow', 32.99, 'LUX-HIGH-001', 60, 1, 1, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/5-glow-highlighter-palette.jpg'),
    ('Berry Blush Compact', 'Natural berry blush for healthy glow', 22.99, 'NAT-BLUSH-001', 80, 1, 2, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/8-berry-blush-compact.jpg'),
    ('Vitamin C Serum', 'Anti-aging vitamin C serum', 39.99, 'NAT-SER-001', 40, 5, 2, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/9-vitamin-c-serum.jpg'),
    ('Gel Nail Polish Set', '12-piece gel nail polish collection', 49.99, 'URB-NAIL-001', 30, 4, 3, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/11-gel-nail-polish-set.jpg'),
    ('Lip Gloss Trio', 'Set of 3 glossy lip colors', 18.99, 'URB-LIP-001', 90, 3, 3, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/13-lip-gloss-trio.jpg'),
    ('Setting Powder Compact', 'Translucent setting powder', 26.99, 'CLA-POW-001', 70, 1, 4, 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/14-setting-powder-compact.jpg');
  `);

  // Insert admin customer
  await pool.query(`
    INSERT INTO customers (id, email, name, phone, address) VALUES
    ('4640f156-6c67-4c0f-a4fe-3f099aec8f4e', 'admin@example.com', 'Admin User', '+1-555-0123', '123 Admin Street, Admin City, AC 12345');
  `);

  // Insert sample shipping methods
  await pool.query(`
    INSERT INTO shipping_methods (name, description, price) VALUES
    ('Standard Shipping', 'Delivery in 5-7 business days', 5.99),
    ('Express Shipping', 'Delivery in 2-3 business days', 12.99),
    ('Overnight Shipping', 'Next day delivery', 24.99),
    ('Free Shipping', 'Free delivery on orders over $50', 0.00);
  `);

  // Insert sample payment methods
  await pool.query(`
    INSERT INTO payment_methods (name, description) VALUES
    ('Credit Card', 'Visa, MasterCard, American Express'),
    ('PayPal', 'Pay with your PayPal account'),
    ('Apple Pay', 'Pay with Touch ID or Face ID'),
    ('Google Pay', 'Pay with your Google account');
  `);

  // Insert membership levels
  await pool.query(`
    INSERT INTO membership_levels (name, description, min_spending, discount_percentage) VALUES
    ('Bronze', 'Entry level membership', 0, 5),
    ('Silver', 'Mid-tier membership with better rewards', 100, 10),
    ('Gold', 'Premium membership with exclusive benefits', 500, 15),
    ('Platinum', 'Elite membership with maximum benefits', 1000, 20);
  `);

  // Insert sample banner slides
  await pool.query(`
    INSERT INTO banner_slides (title, subtitle, image_url, link_url, sort_order) VALUES
    ('Summer Collection', 'Discover our vibrant summer makeup looks', 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/our-picks-1.jpg', '/collections/summer', 1),
    ('New Arrivals', 'Fresh beauty essentials just for you', 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/our-picks-3.jpg', '/products', 2),
    ('Free Shipping', 'On orders over $50 - Limited time offer', 'https://ugsnxvjpojlmbjhwgzhm.supabase.co/storage/v1/object/public/product-images/our-picks-4.jpg', '/shop', 3);
  `);

  // Insert activities
  await pool.query(`
    INSERT INTO activities (type, description) VALUES
    ('product_created', 'New product "Luminous Foundation" added to catalog'),
    ('order_received', 'New order #ORD-2024-001 received'),
    ('customer_registered', 'New customer registration: admin@example.com');
  `);

  console.log('✅ Sample data inserted successfully');
}

async function enableRLS() {
  const rlsSQL = `
    -- Enable RLS on all tables
    ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
    ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
    ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
    ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
    ALTER TABLE customer_memberships ENABLE ROW LEVEL SECURITY;
    ALTER TABLE customer_tags ENABLE ROW LEVEL SECURITY;
    ALTER TABLE discount_usages ENABLE ROW LEVEL SECURITY;
    ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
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
    CREATE POLICY "customers_own_data" ON customers FOR ALL USING (auth.uid()::text = id);
    CREATE POLICY "users_own_cart" ON cart_items FOR ALL USING (auth.uid()::text = customer_id);
    CREATE POLICY "users_own_orders" ON orders FOR ALL USING (auth.uid()::text = customer_id);
    CREATE POLICY "users_own_order_items" ON order_items FOR SELECT USING (order_id IN (SELECT id FROM orders WHERE customer_id = auth.uid()::text));
    CREATE POLICY "users_own_membership" ON customer_memberships FOR ALL USING (auth.uid()::text = customer_id);
    CREATE POLICY "users_own_tags" ON customer_tags FOR ALL USING (auth.uid()::text = customer_id);
    CREATE POLICY "users_own_discount_usage" ON discount_usages FOR SELECT USING (auth.uid()::text = customer_id);
    CREATE POLICY "users_own_profile" ON profiles FOR ALL USING (auth.uid()::text = id);

    -- Public read access for shop functionality
    CREATE POLICY "products_public_read" ON products FOR SELECT USING (is_active = true);
    CREATE POLICY "categories_public_read" ON categories FOR SELECT USING (is_active = true);
    CREATE POLICY "collections_public_read" ON collections FOR SELECT USING (true);
    CREATE POLICY "brands_public_read" ON brands FOR SELECT USING (is_active = true);
    CREATE POLICY "shipping_methods_public_read" ON shipping_methods FOR SELECT USING (is_active = true);
    CREATE POLICY "payment_methods_public_read" ON payment_methods FOR SELECT USING (is_active = true);
    CREATE POLICY "banner_slides_public_read" ON banner_slides FOR SELECT USING (is_active = true);
    CREATE POLICY "membership_levels_public_read" ON membership_levels FOR SELECT USING (is_active = true);
    CREATE POLICY "product_collections_public_read" ON product_collections FOR SELECT USING (true);

    -- Admin check function
    CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
    BEGIN
        RETURN COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;

    -- Admin-only policies
    CREATE POLICY "admin_only_discounts" ON discounts FOR ALL USING (is_admin());
    CREATE POLICY "admin_only_activities" ON activities FOR ALL USING (is_admin());
    CREATE POLICY "admin_only_tags" ON tags FOR ALL USING (is_admin());
    CREATE POLICY "admin_only_membership_reminders" ON membership_reminders FOR ALL USING (is_admin());
    CREATE POLICY "admin_only_membership_settings" ON membership_settings FOR ALL USING (is_admin());

    -- Session management
    CREATE POLICY "users_own_sessions" ON sessions FOR ALL USING ((sess->>'user_id')::text = auth.uid()::text);

    -- Grant permissions
    GRANT SELECT ON products, categories, collections, brands, shipping_methods, payment_methods, banner_slides, membership_levels, product_collections TO authenticated;
    GRANT ALL ON customers, cart_items, orders, customer_memberships, customer_tags, profiles, sessions TO authenticated;
    GRANT SELECT ON order_items, discount_usages TO authenticated;
  `;

  await pool.query(rlsSQL);
}

async function verifySetup() {
  // Check table count
  const tableResult = await pool.query(`
    SELECT COUNT(*) as table_count 
    FROM pg_tables 
    WHERE schemaname = 'public'
  `);
  
  // Check RLS status
  const rlsResult = await pool.query(`
    SELECT COUNT(*) as rls_enabled_count
    FROM pg_tables 
    WHERE schemaname = 'public' AND rowsecurity = true
  `);

  // Check sample data
  const productResult = await pool.query('SELECT COUNT(*) as product_count FROM products');
  const customerResult = await pool.query('SELECT COUNT(*) as customer_count FROM customers');

  console.log(`📊 Tables created: ${tableResult.rows[0].table_count}`);
  console.log(`🔒 Tables with RLS: ${rlsResult.rows[0].rls_enabled_count}`);
  console.log(`📦 Products: ${productResult.rows[0].product_count}`);
  console.log(`👥 Customers: ${customerResult.rows[0].customer_count}`);
}

// Run the setup
setupCompleteDatabase().catch(console.error);