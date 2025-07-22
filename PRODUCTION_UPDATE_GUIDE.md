# Production Database Update Guide

## Pre-Update Checklist

1. **Create Database Backup**
```bash
# Create timestamped backup
pg_dump $DATABASE_URL > "backup_$(date +%Y%m%d_%H%M%S).sql"
```

2. **Test Schema Changes Locally**
```bash
# Test on development database
DATABASE_URL="your_dev_database_url" npm run db:push
```

3. **Review Schema Changes**
- Check shared/schema.ts changes
- Ensure no data-destructive operations
- Verify default values for new columns

## Update Methods

### Method 1: Direct Push (Current Setup)
```bash
# Apply schema changes directly
npm run db:push
```

**When to use:**
- Adding new tables/columns
- Non-destructive changes
- Development/staging environments

### Method 2: Migration-Based (Recommended for Production)
```bash
# Generate migration files
npx drizzle-kit generate

# Review generated SQL
cat migrations/0001_*.sql

# Apply migrations
npx drizzle-kit migrate
```

**When to use:**
- Production environments
- Complex schema changes
- Team environments
- When you need rollback capability

### Method 3: Custom Migration for Complex Changes
```sql
-- Example: Safe column rename with data preservation
-- 1. Add new column
ALTER TABLE customers ADD COLUMN full_name TEXT;

-- 2. Populate new column
UPDATE customers SET full_name = first_name || ' ' || last_name;

-- 3. Update application code to use new column
-- 4. Drop old columns (after verification)
ALTER TABLE customers DROP COLUMN first_name, DROP COLUMN last_name;
```

## Safe Change Examples

### ✅ Adding New Column (Safe)
```typescript
// In shared/schema.ts - Add new optional column
export const customers = pgTable("customers", {
  // ... existing columns
  loyaltyPoints: integer("loyalty_points").default(0), // Safe: has default
});
```

### ✅ Adding New Table (Safe)
```typescript
// In shared/schema.ts - New table
export const customerPreferences = pgTable("customer_preferences", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").references(() => customers.id),
  theme: text("theme").default("light"),
  language: text("language").default("en"),
});
```

### ⚠️ Changing Column Type (Requires Care)
```sql
-- Don't do this directly in schema.ts for production
-- Instead, create custom migration:

-- 1. Add new column with correct type
ALTER TABLE products ADD COLUMN price_new DECIMAL(10,2);

-- 2. Copy data with conversion
UPDATE products SET price_new = CAST(price AS DECIMAL(10,2));

-- 3. Drop old column and rename new one
ALTER TABLE products DROP COLUMN price;
ALTER TABLE products RENAME COLUMN price_new TO price;
```

## Emergency Rollback

### Restore from Backup
```bash
# Stop application
# Restore database
psql $DATABASE_URL < backup_20250122_143000.sql
# Restart application with previous code version
```

### Quick Schema Rollback
```bash
# Revert schema.ts to previous version
git checkout HEAD~1 shared/schema.ts

# Apply previous schema
npm run db:push
```

## Production Deployment Workflow

1. **Development**
   - Make schema changes in `shared/schema.ts`
   - Test with `npm run db:push` on dev database

2. **Staging**
   - Deploy code to staging
   - Test schema changes on staging database
   - Verify application functionality

3. **Production**
   - Create backup: `pg_dump $DATABASE_URL > backup.sql`
   - Deploy code with schema changes
   - Apply schema: `npm run db:push` or `npx drizzle-kit migrate`
   - Monitor application health

## Important Notes

- **Always backup before schema changes**
- **Test on staging environment first**
- **Avoid destructive changes during peak hours**
- **Monitor application after deployment**
- **Have rollback plan ready**

## Database Providers Compatibility

This guide works with any PostgreSQL provider:
- ✅ Supabase
- ✅ Railway
- ✅ Neon
- ✅ AWS RDS
- ✅ Google Cloud SQL
- ✅ Local PostgreSQL

Your `DATABASE_URL` configuration automatically handles the connection.