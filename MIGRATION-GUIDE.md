# Database Migration System

This system provides incremental database updates that preserve existing data while adding new tables and columns. Perfect for Docker deployments and production environments.

## How It Works

The migration system tracks applied changes in a `schema_migrations` table. Each migration runs only once, ensuring your database evolves safely without data loss.

## Commands

### For Docker Deployment
Your Docker container automatically runs migrations on startup:

```dockerfile
# Dockerfile already configured with entrypoint
ENTRYPOINT ["./docker-entrypoint.sh"]
```

### For Local Development
Apply pending migrations manually:

```bash
node migrate-database.js
```

### Current Migrations
1. **001_initial_schema** - Creates all 25 database tables
2. **002_enable_rls** - Enables Row Level Security  
3. **003_create_rls_policies** - Creates security policies
4. **004_create_admin_user** - Creates admin account

## Adding New Migrations

When you need to add new tables or columns, add a new migration to the `migrations` array in `migrate-database.js`:

```javascript
{
  id: '005_add_reviews_table',
  description: 'Add product reviews functionality',
  sql: `
    CREATE TABLE IF NOT EXISTS product_reviews (
      id SERIAL PRIMARY KEY,
      product_id INTEGER REFERENCES products(id),
      customer_id TEXT REFERENCES customers(id),
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "users_own_reviews" ON product_reviews 
    FOR ALL USING (auth.uid()::text = customer_id);
  `
}
```

## Migration Safety Features

- **Transactional**: Each migration runs in a transaction - if it fails, changes are rolled back
- **Idempotent**: Uses `CREATE TABLE IF NOT EXISTS` and `DROP POLICY IF EXISTS` 
- **Tracked**: Records applied migrations to prevent re-running
- **Preserves Data**: Never drops existing tables or columns

## Docker Integration

Your application container will:
1. Start up
2. Check database connection
3. Run pending migrations automatically
4. Start the application server

This ensures every deployment has the latest database schema without manual intervention.

## Production Best Practices

- Migrations run automatically on container startup
- Failed migrations prevent application startup (fail-fast)
- Database changes are versioned and reproducible
- No manual SQL execution required in production
- Rollbacks require new forward-fixing migrations