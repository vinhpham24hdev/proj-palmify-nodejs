#!/usr/bin/env node

/**
 * Quick fix for order_items table structure
 * Adds missing columns needed by the application
 */

import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function fixOrderItemsTable() {
  console.log('Fixing order_items table structure...');
  
  try {
    // Add missing columns
    await pool.query(`
      ALTER TABLE order_items 
      ADD COLUMN IF NOT EXISTS unit_price DECIMAL(10,2) DEFAULT 0;
    `);
    
    await pool.query(`
      ALTER TABLE order_items 
      ADD COLUMN IF NOT EXISTS total_price DECIMAL(10,2) DEFAULT 0;
    `);
    
    // Update existing records with data from price column if it exists
    const { rows: columns } = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'order_items' AND column_name = 'price'
    `);
    
    if (columns.length > 0) {
      console.log('Migrating data from price column...');
      await pool.query(`
        UPDATE order_items 
        SET unit_price = price, total_price = price * quantity 
        WHERE unit_price = 0 OR unit_price IS NULL
      `);
    }
    
    // Set default values for any remaining NULL values
    await pool.query(`
      UPDATE order_items 
      SET unit_price = 0 
      WHERE unit_price IS NULL
    `);
    
    await pool.query(`
      UPDATE order_items 
      SET total_price = 0 
      WHERE total_price IS NULL
    `);
    
    console.log('order_items table structure fixed successfully');
    
    // Verify the structure
    const { rows } = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'order_items'
      ORDER BY ordinal_position
    `);
    
    console.log('Current order_items columns:');
    rows.forEach(row => {
      console.log(`- ${row.column_name}: ${row.data_type}`);
    });
    
  } catch (error) {
    console.error('Error fixing order_items table:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

fixOrderItemsTable().catch(console.error);