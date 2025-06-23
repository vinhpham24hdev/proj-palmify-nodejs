#!/usr/bin/env node

/**
 * Database Migration System
 * Automatically applies schema changes while preserving existing data
 * Perfect for Docker deployments and production updates
 */

import { Pool } from 'pg';
import { createClient } from '@supabase/supabase-js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Initialize Supabase client for admin operations
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Migration tracking table
const MIGRATIONS_TABLE = 'schema_migrations';

// Define all migrations in order
const migrations = [
  {
    id: '001_initial_schema',
    description: 'Create initial database schema',
    sql: `
      -- Enable UUID extension
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      
      -- Customers table (Supabase Auth compatible)
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255),
        phone VARCHAR(50),
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Categories table
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Brands table
      CREATE TABLE IF NOT EXISTS brands (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        logo_url TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Collections table
      CREATE TABLE IF NOT EXISTS collections (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Products table
      CREATE TABLE IF NOT EXISTS products (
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
      CREATE TABLE IF NOT EXISTS product_collections (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        collection_id INTEGER REFERENCES collections(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Cart Items table
      CREATE TABLE IF NOT EXISTS cart_items (
        id SERIAL PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Orders table
      CREATE TABLE IF NOT EXISTS orders (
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
      CREATE TABLE IF NOT EXISTS order_items (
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
      CREATE TABLE IF NOT EXISTS shipping_methods (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Payment Methods table
      CREATE TABLE IF NOT EXISTS payment_methods (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Discounts table
      CREATE TABLE IF NOT EXISTS discounts (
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
      CREATE TABLE IF NOT EXISTS discount_usages (
        id SERIAL PRIMARY KEY,
        discount_id INTEGER REFERENCES discounts(id),
        customer_id TEXT REFERENCES customers(id),
        order_id INTEGER REFERENCES orders(id),
        used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Tags table
      CREATE TABLE IF NOT EXISTS tags (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        color VARCHAR(7) DEFAULT '#3B82F6',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Customer Tags junction table
      CREATE TABLE IF NOT EXISTS customer_tags (
        id SERIAL PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
        tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Membership Levels table
      CREATE TABLE IF NOT EXISTS membership_levels (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        min_spending DECIMAL(10,2) DEFAULT 0,
        discount_percentage DECIMAL(5,2) DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Customer Memberships table
      CREATE TABLE IF NOT EXISTS customer_memberships (
        id SERIAL PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
        membership_level_id INTEGER REFERENCES membership_levels(id),
        total_spending DECIMAL(10,2) DEFAULT 0,
        join_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Activities table (for admin dashboard)
      CREATE TABLE IF NOT EXISTS activities (
        id SERIAL PRIMARY KEY,
        type VARCHAR(100) NOT NULL,
        description TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Banner Slides table
      CREATE TABLE IF NOT EXISTS banner_slides (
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
      CREATE TABLE IF NOT EXISTS menus (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        location VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Menu Items table
      CREATE TABLE IF NOT EXISTS menu_items (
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
      CREATE TABLE IF NOT EXISTS profiles (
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
      CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
        sess JSON NOT NULL,
        expire TIMESTAMP(6) NOT NULL
      );

      -- Membership Reminders table
      CREATE TABLE IF NOT EXISTS membership_reminders (
        id SERIAL PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        reminder_date TIMESTAMP NOT NULL,
        is_sent BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Membership Settings table
      CREATE TABLE IF NOT EXISTS membership_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(255) NOT NULL UNIQUE,
        setting_value TEXT,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better performance
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
      CREATE INDEX IF NOT EXISTS idx_cart_items_customer ON cart_items(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expire ON sessions(expire);
    `
  },
  {
    id: '002_enable_rls',
    description: 'Enable Row Level Security on all tables',
    sql: `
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
    `
  },
  {
    id: '003_create_rls_policies',
    description: 'Create Row Level Security policies',
    sql: `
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

      -- Customer-specific policies (drop if exists, then create)
      DROP POLICY IF EXISTS "customers_own_data" ON customers;
      CREATE POLICY "customers_own_data" ON customers FOR ALL USING (auth.uid()::text = id);
      
      DROP POLICY IF EXISTS "users_own_cart" ON cart_items;
      CREATE POLICY "users_own_cart" ON cart_items FOR ALL USING (auth.uid()::text = customer_id);
      
      DROP POLICY IF EXISTS "users_own_orders" ON orders;
      CREATE POLICY "users_own_orders" ON orders FOR ALL USING (auth.uid()::text = customer_id);
      
      DROP POLICY IF EXISTS "users_own_order_items" ON order_items;
      CREATE POLICY "users_own_order_items" ON order_items FOR SELECT USING (order_id IN (SELECT id FROM orders WHERE customer_id = auth.uid()::text));
      
      DROP POLICY IF EXISTS "users_own_membership" ON customer_memberships;
      CREATE POLICY "users_own_membership" ON customer_memberships FOR ALL USING (auth.uid()::text = customer_id);
      
      DROP POLICY IF EXISTS "users_own_tags" ON customer_tags;
      CREATE POLICY "users_own_tags" ON customer_tags FOR ALL USING (auth.uid()::text = customer_id);
      
      DROP POLICY IF EXISTS "users_own_discount_usage" ON discount_usages;
      CREATE POLICY "users_own_discount_usage" ON discount_usages FOR SELECT USING (auth.uid()::text = customer_id);
      
      DROP POLICY IF EXISTS "users_own_profile" ON profiles;
      CREATE POLICY "users_own_profile" ON profiles FOR ALL USING (auth.uid()::text = id);

      -- Public read access for shop functionality
      DROP POLICY IF EXISTS "products_public_read" ON products;
      CREATE POLICY "products_public_read" ON products FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "categories_public_read" ON categories;
      CREATE POLICY "categories_public_read" ON categories FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "collections_public_read" ON collections;
      CREATE POLICY "collections_public_read" ON collections FOR SELECT USING (true);
      
      DROP POLICY IF EXISTS "brands_public_read" ON brands;
      CREATE POLICY "brands_public_read" ON brands FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "shipping_methods_public_read" ON shipping_methods;
      CREATE POLICY "shipping_methods_public_read" ON shipping_methods FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "payment_methods_public_read" ON payment_methods;
      CREATE POLICY "payment_methods_public_read" ON payment_methods FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "banner_slides_public_read" ON banner_slides;
      CREATE POLICY "banner_slides_public_read" ON banner_slides FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "membership_levels_public_read" ON membership_levels;
      CREATE POLICY "membership_levels_public_read" ON membership_levels FOR SELECT USING (is_active = true);
      
      DROP POLICY IF EXISTS "product_collections_public_read" ON product_collections;
      CREATE POLICY "product_collections_public_read" ON product_collections FOR SELECT USING (true);

      -- Admin-only policies
      DROP POLICY IF EXISTS "admin_only_discounts" ON discounts;
      CREATE POLICY "admin_only_discounts" ON discounts FOR ALL USING (is_admin());
      
      DROP POLICY IF EXISTS "admin_only_activities" ON activities;
      CREATE POLICY "admin_only_activities" ON activities FOR ALL USING (is_admin());
      
      DROP POLICY IF EXISTS "admin_only_tags" ON tags;
      CREATE POLICY "admin_only_tags" ON tags FOR ALL USING (is_admin());
      
      DROP POLICY IF EXISTS "admin_only_membership_reminders" ON membership_reminders;
      CREATE POLICY "admin_only_membership_reminders" ON membership_reminders FOR ALL USING (is_admin());
      
      DROP POLICY IF EXISTS "admin_only_membership_settings" ON membership_settings;
      CREATE POLICY "admin_only_membership_settings" ON membership_settings FOR ALL USING (is_admin());

      -- Session management
      DROP POLICY IF EXISTS "users_own_sessions" ON sessions;
      CREATE POLICY "users_own_sessions" ON sessions FOR ALL USING ((sess->>'user_id')::text = auth.uid()::text);

      -- Grant permissions
      GRANT SELECT ON products, categories, collections, brands, shipping_methods, payment_methods, banner_slides, membership_levels, product_collections TO authenticated;
      GRANT ALL ON customers, cart_items, orders, customer_memberships, customer_tags, profiles, sessions TO authenticated;
      GRANT SELECT ON order_items, discount_usages TO authenticated;
    `
  },
  {
    id: '004_create_admin_user',
    description: 'Create admin user in Supabase Auth and database',
    sql: `
      INSERT INTO customers (id, email, name, phone, address) 
      VALUES ('4640f156-6c67-4c0f-a4fe-3f099aec8f4e', 'admin@example.com', 'Admin User', '+1-555-0123', '123 Admin Street, Admin City, AC 12345')
      ON CONFLICT (id) DO NOTHING;
    `,
    customHandler: true
  },
  {
    id: '005_add_fulfillment_status',
    description: 'Add fulfillment_status column to order_items table',
    sql: `
      ALTER TABLE order_items 
      ADD COLUMN IF NOT EXISTS fulfillment_status VARCHAR(50) DEFAULT 'pending';
      
      -- Update existing records to have default status
      UPDATE order_items 
      SET fulfillment_status = 'pending' 
      WHERE fulfillment_status IS NULL;
    `
  },
  {
    id: '006_fix_membership_levels_column',
    description: 'Fix membership_levels table column name',
    sql: `
      -- Check if min_spending column exists and rename if needed
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'membership_levels' 
                   AND column_name = 'min_spending') THEN
          ALTER TABLE membership_levels 
          RENAME COLUMN min_spending TO min_spend_amount;
        END IF;
      END $$;
      
      -- Add the column if it doesn't exist at all
      ALTER TABLE membership_levels 
      ADD COLUMN IF NOT EXISTS min_spend_amount DECIMAL(10,2) DEFAULT 0;
    `
  },
  {
    id: '007_fix_order_items_structure',
    description: 'Fix order_items table structure to match schema',
    sql: `
      -- Add missing columns to order_items if they don't exist
      ALTER TABLE order_items 
      ADD COLUMN IF NOT EXISTS unit_price DECIMAL(10,2);
      
      ALTER TABLE order_items 
      ADD COLUMN IF NOT EXISTS total_price DECIMAL(10,2);
      
      -- Copy data from price column to unit_price if price exists
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'order_items' 
                   AND column_name = 'price') THEN
          UPDATE order_items 
          SET unit_price = price 
          WHERE unit_price IS NULL;
          
          UPDATE order_items 
          SET total_price = price * quantity 
          WHERE total_price IS NULL;
        END IF;
      END $$;
      
      -- Set default values for any remaining NULL values
      UPDATE order_items 
      SET unit_price = 0 
      WHERE unit_price IS NULL;
      
      UPDATE order_items 
      SET total_price = 0 
      WHERE total_price IS NULL;
      
      -- Make columns NOT NULL after setting values
      ALTER TABLE order_items 
      ALTER COLUMN unit_price SET NOT NULL;
      
      ALTER TABLE order_items 
      ALTER COLUMN total_price SET NOT NULL;
    `
  }
];

async function runMigrations() {
  // Check if fresh setup is requested
  const freshSetup = process.argv.includes('--fresh') || process.argv.includes('-f');
  
  if (freshSetup) {
    console.log('🚀 Starting fresh database setup...');
    await setupFreshDatabase();
    return;
  }
  
  console.log('🔄 Starting database migrations...');
  
  try {
    // Create migrations tracking table
    await createMigrationsTable();
    
    // Get applied migrations
    const appliedMigrations = await getAppliedMigrations();
    
    // Run pending migrations
    let migrationsRun = 0;
    for (const migration of migrations) {
      if (!appliedMigrations.includes(migration.id)) {
        console.log(`📝 Applying migration: ${migration.id} - ${migration.description}`);
        if (migration.customHandler) {
          await runCustomMigration(migration);
        } else {
          await runMigration(migration);
        }
        migrationsRun++;
      } else {
        console.log(`✅ Migration already applied: ${migration.id}`);
      }
    }
    
    if (migrationsRun === 0) {
      console.log('✅ Database is up to date - no migrations needed');
    } else {
      console.log(`✅ Applied ${migrationsRun} migration(s) successfully`);
    }
    
    await verifyDatabase();
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function setupFreshDatabase() {
  try {
    // Step 1: Drop and recreate schema
    console.log('📝 Dropping and recreating schema...');
    await pool.query('DROP SCHEMA IF EXISTS public CASCADE;');
    await pool.query('CREATE SCHEMA public;');
    await pool.query('GRANT ALL ON SCHEMA public TO postgres;');
    await pool.query('GRANT ALL ON SCHEMA public TO public;');
    
    // Step 2: Create all tables with correct structure
    console.log('🏗️ Creating tables...');
    await createAllTablesCorrect();
    
    // Step 3: Enable Row Level Security
    console.log('🔒 Enabling security policies...');
    await enableRLSCorrect();
    
    // Step 4: Create admin user
    console.log('👤 Creating admin user...');
    await createAdminUserCorrect();
    
    // Step 5: Create migration tracking table
    console.log('📋 Setting up migration tracking...');
    await createMigrationsTable();
    await pool.query(`
      INSERT INTO schema_migrations (id, description) 
      VALUES ('fresh_setup_complete', 'Fresh database setup with all tables and RLS')
    `);
    
    // Step 6: Verify setup
    console.log('✅ Verifying setup...');
    await verifyDatabase();
    
    console.log('🎉 Fresh database setup complete!');
    console.log('Admin login: admin@example.com / admin123456');
    
  } catch (error) {
    console.error('❌ Fresh setup failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function createMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id VARCHAR(255) PRIMARY KEY,
      description TEXT,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function getAppliedMigrations() {
  const result = await pool.query(`SELECT id FROM ${MIGRATIONS_TABLE}`);
  return result.rows.map(row => row.id);
}

async function runMigration(migration) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Run the migration
    await client.query(migration.sql);
    
    // Record the migration
    await client.query(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, description) VALUES ($1, $2)`,
      [migration.id, migration.description]
    );
    
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function runCustomMigration(migration) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Handle custom migration logic
    if (migration.id === '004_create_admin_user') {
      await createAdminUserInSupabase();
      
      // Run the SQL part
      await client.query(migration.sql);
    }
    
    // Record the migration
    await client.query(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, description) VALUES ($1, $2)`,
      [migration.id, migration.description]
    );
    
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function createAdminUserInSupabase() {
  console.log('👤 Creating admin user in Supabase Auth...');
  
  const adminUserId = '4640f156-6c67-4c0f-a4fe-3f099aec8f4e';
  const adminEmail = 'admin@example.com';
  const adminPassword = 'admin123456';
  
  try {
    // Check if user already exists
    const { data: existingUser } = await supabase.auth.admin.getUserById(adminUserId);
    
    if (existingUser.user) {
      console.log('✅ Admin user already exists in Supabase Auth');
      return;
    }
  } catch (error) {
    // User doesn't exist, continue with creation
  }
  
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
    
    if (error) {
      throw error;
    }
    
    console.log('✅ Admin user created in Supabase Auth');
  } catch (error) {
    console.error('❌ Failed to create admin user in Supabase:', error.message);
    throw error;
  }
}

async function verifyDatabase() {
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

  // Check migrations applied
  const migrationResult = await pool.query(`SELECT COUNT(*) as migration_count FROM ${MIGRATIONS_TABLE}`);

  console.log(`📊 Tables created: ${tableResult.rows[0].table_count}`);
  console.log(`🔒 Tables with RLS: ${rlsResult.rows[0].rls_enabled_count}`);
  console.log(`📋 Migrations applied: ${migrationResult.rows[0].migration_count}`);
}

async function createAllTablesCorrect() {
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

async function enableRLSCorrect() {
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

async function createAdminUserCorrect() {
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

// Run migrations
runMigrations().catch(console.error);