# Local Database Setup Guide

This guide helps you set up the complete database from scratch on your local environment.

## Step 1: Create Database Tables

Run the main database setup script to create all tables:

```bash
node database-fix-setup.js
```

This script will:
- Create all 25 required tables
- Set up proper foreign key relationships
- Add initial sample data
- Create admin account (admin@example.com / admin123456)

## Step 2: Enable Row Level Security

Apply comprehensive security policies:

```bash
psql $DATABASE_URL -f enable-row-level-security.sql
```

If you encounter any errors, run the fix script:

```bash
psql $DATABASE_URL -f fix-rls-policies.sql
```

## Step 3: Verify Setup

Check that all tables have RLS enabled:

```bash
psql $DATABASE_URL -c "
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;"
```

You should see `rls_enabled = t` for all 25 tables.

## Step 4: Test Authentication

1. Start the application: `npm run dev`
2. Navigate to the admin login
3. Use credentials: admin@example.com / admin123456
4. Verify you can access the admin dashboard

## Troubleshooting

### If tables already exist:
The setup script will skip existing tables. To start completely fresh:

```bash
# Drop all tables (WARNING: This deletes all data!)
psql $DATABASE_URL -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Then run setup again
node database-fix-setup.js
psql $DATABASE_URL -f enable-row-level-security.sql
```

### If RLS policies fail:
Some policies might reference columns that don't exist. Run the fix script:

```bash
psql $DATABASE_URL -f fix-rls-policies.sql
```

### If foreign key errors occur:
The database-fix-setup.js script handles UUID foreign key constraints. If you still get errors:

```bash
psql $DATABASE_URL -f fix-foreign-keys.sql
```

## What Gets Created

### Tables (25 total):
- Core: customers, products, categories, brands, collections
- Commerce: orders, order_items, cart_items, payment_methods, shipping_methods
- Admin: activities, discounts, tags, profiles, sessions
- Membership: customer_memberships, membership_levels, membership_reminders, membership_settings
- UI: banner_slides, menus, menu_items
- Relations: customer_tags, discount_usages, product_collections

### Security:
- Row Level Security enabled on all tables
- Customer data isolation (users only see their own data)
- Admin-only access for sensitive operations
- Public read access for shop browsing

### Sample Data:
- 25 cosmetic products with professional images
- 10 beauty brands
- Product categories and collections
- Admin user account
- Sample banner slides and menu items

## Environment Variables Required

Make sure these are set in your .env file:
```
DATABASE_URL=your_database_connection_string
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```