#!/usr/bin/env node

/**
 * Complete Fresh Database Setup
 * Drops existing database and recreates everything with proper structure
 * Single command for clean local development setup
 */

import { Pool } from 'pg';
import { createClient } from '@supabase/supabase-js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function setupFreshDatabase() {
  console.log('🚀 Setting up fresh database...');
  
  try {
    // Step 1: Drop and recreate schema
    console.log('📝 Dropping and recreating schema...');
    await pool.query('DROP SCHEMA IF EXISTS public CASCADE;');
    await pool.query('CREATE SCHEMA public;');
    await pool.query('GRANT ALL ON SCHEMA public TO postgres;');
    await pool.query('GRANT ALL ON SCHEMA public TO public;');
    
    // Step 2: Create all tables with correct structure
    console.log('🏗️ Creating tables...');
    await createAllTables();
    
    // Step 3: Enable Row Level Security
    console.log('🔒 Enabling security policies...');
    await enableRLS();
    
    // Step 4: Create admin user
    console.log('👤 Creating admin user...');
    await createAdminUser();
    
    // Step 5: Create migration tracking table
    console.log('📋 Setting up migration tracking...');
    await createMigrationTracking();
    
    // Step 6: Verify setup
    console.log('✅ Verifying setup...');
    await verifySetup();
    
    console.log('🎉 Fresh database setup complete!');
    console.log('Admin login: admin@example.com / admin123456');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function createAllTables() {
  const sql = `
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
      parent_id INTEGER,
      image_url TEXT,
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

    -- Order Items table (with correct structure)
    CREATE TABLE order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10,2) NOT NULL,
      total_price DECIMAL(10,2) NOT NULL,
      fulfillment_status VARCHAR(50) DEFAULT 'pending',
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

    -- Membership Levels table (with correct column name)
    CREATE TABLE membership_levels (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      min_spend_amount DECIMAL(10,2) DEFAULT 0,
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
      entity_id TEXT,
      entity_type TEXT,
      metadata JSON,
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

  await pool.query(sql);
}

async function enableRLS() {
  const sql = `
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

    -- Create admin check function
    CREATE OR REPLACE FUNCTION is_admin()
    RETURNS BOOLEAN AS $$
    BEGIN
        RETURN COALESCE(
            (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'system_admin'),
            false
        );
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;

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

  await pool.query(sql);
}

async function createAdminUser() {
  const adminUserId = '4640f156-6c67-4c0f-a4fe-3f099aec8f4e';
  const adminEmail = 'admin@example.com';
  const adminPassword = 'admin123456';
  
  try {
    // Create user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      user_id: adminUserId,
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        name: 'Admin User',
        role: 'system_admin'
      },
      app_metadata: {
        role: 'system_admin'
      }
    });
    
    if (error && !error.message.includes('already been registered')) {
      throw error;
    }
    
    console.log('✅ Admin user created/verified in Supabase Auth');
  } catch (error) {
    console.log('ℹ️ Admin user may already exist in Supabase Auth');
  }
  
  // Create customer record in database
  await pool.query(`
    INSERT INTO customers (id, email, name, phone, address) 
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (id) DO NOTHING
  `, [adminUserId, adminEmail, 'Admin User', '+1-555-0123', '123 Admin Street, Admin City, AC 12345']);
}

async function createMigrationTracking() {
  await pool.query(`
    CREATE TABLE schema_migrations (
      id VARCHAR(255) PRIMARY KEY,
      description TEXT,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  // Record that we've applied the fresh setup
  await pool.query(`
    INSERT INTO schema_migrations (id, description) 
    VALUES ('fresh_setup_complete', 'Fresh database setup with all tables and RLS')
  `);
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

  // Check admin user
  const customerResult = await pool.query('SELECT COUNT(*) as customer_count FROM customers');

  console.log(`📊 Tables created: ${tableResult.rows[0].table_count}`);
  console.log(`🔒 Tables with RLS: ${rlsResult.rows[0].rls_enabled_count}`);
  console.log(`👤 Admin user: ${customerResult.rows[0].customer_count}`);
}

// Run the setup
setupFreshDatabase().catch(console.error);