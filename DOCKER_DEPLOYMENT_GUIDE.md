# Docker Deployment Guide

## Migration-Based Approach for Production

Your application is now configured with the **Migration-Based Approach** which is the safest method for production Docker deployments.

## Quick Start

### 1. Build and Run with Docker Compose

```bash
# Copy environment configuration
cp .env.docker .env.production

# Edit .env.production with your actual values
nano .env.production

# Build and start services
docker-compose up --build
```

### 2. Production Deployment

```bash
# Build production image
docker build -t ecommerce-app .

# Run with external database
docker run -p 5000:5000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/db" \
  -e SUPABASE_URL="https://your-project.supabase.co" \
  -e SUPABASE_ANON_KEY="your-key" \
  -e SUPABASE_SERVICE_ROLE_KEY="your-key" \
  -e SESSION_SECRET="your-secret" \
  ecommerce-app
```

## Migration Workflow

### Development Phase

1. **Make Schema Changes**
   ```typescript
   // Edit shared/schema.ts
   export const customers = pgTable("customers", {
     // ... existing columns
     loyaltyTier: text("loyalty_tier").default("bronze"), // New column
   });
   ```

2. **Generate Migration**
   ```bash
   ./scripts/generate-migration.sh "add_loyalty_tier"
   ```

3. **Review Generated Migration**
   ```bash
   cat migrations/0001_add_loyalty_tier.sql
   ```

### Production Deployment

1. **Apply Migration**
   ```bash
   ./scripts/apply-migration.sh --backup
   ```

2. **Docker Deployment**
   ```bash
   # Migrations run automatically on container startup
   docker-compose up --build
   ```

## Container Startup Process

1. **Migration Runner** (`server/migrate.ts`)
   - Connects to database using `DATABASE_URL`
   - Runs all pending migrations from `migrations/` folder
   - Ensures database schema is up-to-date

2. **Application Start**
   - Starts Express server on port 5000
   - Connects to updated database schema
   - Health check available at `/api/health`

## Migration Scripts

### Generate New Migration
```bash
# Interactive prompt for migration name
./scripts/generate-migration.sh

# Or specify name directly
./scripts/generate-migration.sh "add_user_preferences"
```

### Apply Migrations
```bash
# Apply with backup
./scripts/apply-migration.sh --backup

# Apply without backup (not recommended for production)
./scripts/apply-migration.sh
```

### Manual Migration Commands
```bash
# Generate migration
npx drizzle-kit generate --name="migration_name"

# Apply migrations
npx drizzle-kit migrate

# Run migration script
npx tsx server/migrate.ts
```

## Database Providers

Works with any PostgreSQL provider:

**Supabase:**
```bash
DATABASE_URL=postgresql://postgres.[ref]:password@aws-0-[region].pooler.supabase.com:5432/postgres
```

**Railway:**
```bash
DATABASE_URL=postgresql://postgres:password@containers-us-west-xxx.railway.app:5432/railway
```

**AWS RDS:**
```bash
DATABASE_URL=postgresql://username:password@mydb.xxxxx.us-east-1.rds.amazonaws.com:5432/myapp
```

**Google Cloud SQL:**
```bash
DATABASE_URL=postgresql://username:password@google-cloud-ip:5432/myapp
```

## Production Best Practices

### Environment Variables
- Use Docker secrets or environment variable injection
- Never commit `.env.production` to version control
- Rotate `SESSION_SECRET` regularly

### Database Backups
```bash
# Automatic backup before migrations
./scripts/apply-migration.sh --backup

# Manual backup
docker exec postgres pg_dump -U postgres ecommerce > backup.sql
```

### Health Monitoring
```bash
# Container health check
docker ps  # Check health status

# Application health
curl http://localhost:5000/api/health
```

### Rollback Strategy
```bash
# Rollback to previous image
docker-compose down
docker-compose up previous-image-tag

# Database rollback (restore from backup)
docker exec -i postgres psql -U postgres ecommerce < backup.sql
```

## File Structure

```
├── migrations/                 # Generated migration files
├── server/migrate.ts          # Migration runner
├── scripts/
│   ├── generate-migration.sh  # Generate new migration
│   └── apply-migration.sh     # Apply migrations with backup
├── Dockerfile                 # Production container
├── docker-compose.yml         # Local development setup
├── .dockerignore             # Docker build exclusions
└── .env.docker               # Docker environment template
```

## Troubleshooting

### Migration Fails
```bash
# Check migration file syntax
cat migrations/latest-migration.sql

# Test migration manually
psql $DATABASE_URL < migrations/latest-migration.sql
```

### Container Won't Start
```bash
# Check logs
docker-compose logs app

# Common issues:
# - DATABASE_URL not accessible
# - Migration syntax error
# - Missing environment variables
```

### Database Connection Issues
```bash
# Test database connectivity
docker exec app npx tsx -e "
  import { Pool } from 'pg';
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.query('SELECT NOW()').then(console.log).catch(console.error);
"
```

## Security Notes

- Row Level Security (RLS) is enabled on all tables
- All data access goes through authenticated API endpoints
- SSL connections enforced in production
- Environment variables properly isolated in containers
- Health checks don't expose sensitive information

Your application is now production-ready with Docker and migration-based database updates!