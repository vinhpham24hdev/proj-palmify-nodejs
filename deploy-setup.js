#!/usr/bin/env node
/**
 * Database setup script for deployment
 * Run this after deploying to a new server to create all required tables
 */

import { Pool } from 'pg';

const connectionString = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ Error: SUPABASE_DATABASE_URL or DATABASE_URL environment variable is required');
  process.exit(1);
}

async function setupDatabase() {
  const pool = new Pool({ 
    connectionString,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    console.log('🚀 Setting up database schema...');
    console.log('📍 Connection:', connectionString.split('@')[1]?.split('/')[0] || 'localhost');
    
    // Test connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
    
    // Create all required tables
    const tables = [
      // Sessions table (for authentication)
      `CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR PRIMARY KEY,
        sess JSONB NOT NULL,
        expire TIMESTAMP NOT NULL
      )`,
      
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR PRIMARY KEY,
        email VARCHAR UNIQUE,
        first_name VARCHAR,
        last_name VARCHAR,
        profile_image_url VARCHAR,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Customers table
      `CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        email VARCHAR UNIQUE,
        phone VARCHAR,
        address TEXT,
        city VARCHAR,
        postal_code VARCHAR,
        country VARCHAR,
        date_of_birth DATE,
        total_spent DECIMAL(10,2) DEFAULT 0,
        order_count INTEGER DEFAULT 0,
        last_order_date TIMESTAMP,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Categories table
      `CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        image_url VARCHAR,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Brands table
      `CREATE TABLE IF NOT EXISTS brands (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        logo_url VARCHAR,
        website VARCHAR,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Products table
      `CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        price DECIMAL(10,2),
        compare_price DECIMAL(10,2),
        sku VARCHAR UNIQUE,
        stock_quantity INTEGER DEFAULT 0,
        image_url VARCHAR,
        category_id INTEGER REFERENCES categories(id),
        brand_id INTEGER REFERENCES brands(id),
        is_active BOOLEAN DEFAULT true,
        weight DECIMAL(8,2),
        dimensions VARCHAR,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Activities table
      `CREATE TABLE IF NOT EXISTS activities (
        id SERIAL PRIMARY KEY,
        type VARCHAR NOT NULL,
        description TEXT,
        entity_id INTEGER,
        entity_type VARCHAR,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Orders table
      `CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER REFERENCES customers(id),
        status VARCHAR DEFAULT 'pending',
        total_amount DECIMAL(10,2) NOT NULL,
        shipping_address TEXT,
        billing_address TEXT,
        payment_status VARCHAR DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Order items table
      `CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Payment methods table
      `CREATE TABLE IF NOT EXISTS payment_methods (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Shipping methods table
      `CREATE TABLE IF NOT EXISTS shipping_methods (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        price DECIMAL(10,2) DEFAULT 0,
        estimated_days VARCHAR,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`,
      
      // Membership levels table
      `CREATE TABLE IF NOT EXISTS membership_levels (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        spending_threshold DECIMAL(10,2) NOT NULL,
        discount_percentage DECIMAL(5,2) DEFAULT 0,
        benefits TEXT[],
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`
    ];
    
    // Create tables
    for (const [index, tableSQL] of tables.entries()) {
      await pool.query(tableSQL);
      console.log(`✅ Table ${index + 1}/${tables.length} created`);
    }
    
    // Create indexes
    const indexes = [
      'CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions (expire)',
      'CREATE INDEX IF NOT EXISTS IDX_products_category ON products (category_id)',
      'CREATE INDEX IF NOT EXISTS IDX_products_brand ON products (brand_id)',
      'CREATE INDEX IF NOT EXISTS IDX_orders_customer ON orders (customer_id)',
      'CREATE INDEX IF NOT EXISTS IDX_order_items_order ON order_items (order_id)',
      'CREATE INDEX IF NOT EXISTS IDX_activities_entity ON activities (entity_type, entity_id)'
    ];
    
    for (const indexSQL of indexes) {
      await pool.query(indexSQL);
    }
    
    console.log('✅ Database indexes created');
    console.log('🎉 Database setup completed successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Start your application: npm run dev');
    console.log('2. The seeding will create default admin user and data');
    console.log('3. Login with: admin / admin123');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run setup
setupDatabase();