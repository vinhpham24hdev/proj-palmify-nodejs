import { Pool } from 'pg';
import fs from 'fs';

async function fixDatabaseConstraints() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Starting database foreign key constraint fixes...');

    // Drop existing problematic constraints
    const dropConstraints = `
      -- Drop existing foreign key constraints that have type mismatches
      ALTER TABLE IF EXISTS customer_memberships DROP CONSTRAINT IF EXISTS customer_memberships_customer_id_customers_id_fk;
      ALTER TABLE IF EXISTS cart_items DROP CONSTRAINT IF EXISTS cart_items_customer_id_customers_id_fk;
      ALTER TABLE IF EXISTS customer_tags DROP CONSTRAINT IF EXISTS customer_tags_customer_id_customers_id_fk;
      ALTER TABLE IF EXISTS discount_usages DROP CONSTRAINT IF EXISTS discount_usages_customer_id_customers_id_fk;
      ALTER TABLE IF EXISTS orders DROP CONSTRAINT IF EXISTS orders_customer_id_customers_id_fk;
    `;

    await pool.query(dropConstraints);
    console.log('✓ Dropped existing problematic constraints');

    // Update column types to match customers table (text/UUID)
    const updateColumnTypes = `
      -- Update column types from integer to text to match customers.id (UUID)
      DO $$ 
      BEGIN
        -- Update customer_memberships
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_memberships' AND column_name = 'customer_id' AND data_type = 'integer') THEN
          ALTER TABLE customer_memberships ALTER COLUMN customer_id TYPE text;
        END IF;
        
        -- Update cart_items
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cart_items' AND column_name = 'customer_id' AND data_type = 'integer') THEN
          ALTER TABLE cart_items ALTER COLUMN customer_id TYPE text;
        END IF;
        
        -- Update customer_tags
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_tags' AND column_name = 'customer_id' AND data_type = 'integer') THEN
          ALTER TABLE customer_tags ALTER COLUMN customer_id TYPE text;
        END IF;
        
        -- Update discount_usages
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'discount_usages' AND column_name = 'customer_id' AND data_type = 'integer') THEN
          ALTER TABLE discount_usages ALTER COLUMN customer_id TYPE text;
        END IF;
        
        -- Update orders
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'customer_id' AND data_type = 'integer') THEN
          ALTER TABLE orders ALTER COLUMN customer_id TYPE text;
        END IF;
      END $$;
    `;

    await pool.query(updateColumnTypes);
    console.log('✓ Updated column types to text for UUID compatibility');

    // Clear incompatible data
    const clearIncompatibleData = `
      -- Clear any existing integer-based customer IDs
      DELETE FROM customer_memberships WHERE customer_id ~ '^[0-9]+$';
      DELETE FROM cart_items WHERE customer_id ~ '^[0-9]+$';
      DELETE FROM customer_tags WHERE customer_id ~ '^[0-9]+$';
      DELETE FROM discount_usages WHERE customer_id ~ '^[0-9]+$';
      DELETE FROM orders WHERE customer_id ~ '^[0-9]+$';
    `;

    await pool.query(clearIncompatibleData);
    console.log('✓ Cleared incompatible integer-based customer references');

    // Re-add foreign key constraints with correct types
    const addConstraints = `
      -- Re-add foreign key constraints with correct types
      DO $$
      BEGIN
        -- Add customer_memberships constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'customer_memberships_customer_id_customers_id_fk') THEN
          ALTER TABLE customer_memberships 
          ADD CONSTRAINT customer_memberships_customer_id_customers_id_fk 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
        END IF;
        
        -- Add cart_items constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'cart_items_customer_id_customers_id_fk') THEN
          ALTER TABLE cart_items 
          ADD CONSTRAINT cart_items_customer_id_customers_id_fk 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
        END IF;
        
        -- Add customer_tags constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'customer_tags_customer_id_customers_id_fk') THEN
          ALTER TABLE customer_tags 
          ADD CONSTRAINT customer_tags_customer_id_customers_id_fk 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
        END IF;
        
        -- Add discount_usages constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'discount_usages_customer_id_customers_id_fk') THEN
          ALTER TABLE discount_usages 
          ADD CONSTRAINT discount_usages_customer_id_customers_id_fk 
          FOREIGN KEY (customer_id) REFERENCES customers(id);
        END IF;
        
        -- Add orders constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'orders_customer_id_customers_id_fk') THEN
          ALTER TABLE orders 
          ADD CONSTRAINT orders_customer_id_customers_id_fk 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
        END IF;
      END $$;
    `;

    await pool.query(addConstraints);
    console.log('✓ Added foreign key constraints with correct types');

    // Verify constraints
    const verifyResult = await pool.query(`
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
          AND ccu.table_name = 'customers'
      ORDER BY tc.table_name;
    `);

    console.log('✓ Foreign key constraints verified:');
    verifyResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}.${row.column_name} → ${row.foreign_table_name}.${row.foreign_column_name}`);
    });

    console.log('✅ Database foreign key constraints fixed successfully!');

  } catch (error) {
    console.error('❌ Error fixing database constraints:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  fixDatabaseConstraints().catch(console.error);
}

export { fixDatabaseConstraints };