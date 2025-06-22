# Deployment Guide - Supabase Database Configuration

## Environment Variables Setup

For proper deployment with Supabase database, set these environment variables:

```bash
# Primary database connection (for Supabase)
SUPABASE_DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres

# Legacy compatibility (set to same value as SUPABASE_DATABASE_URL)
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres

# Supabase Storage
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Session Security
SESSION_SECRET=your_random_session_secret
```

## Database Migration Commands

After deployment, run these commands to ensure schema is up to date:

```bash
# Push schema changes to Supabase
npm run db:push

# Verify tables exist
npm run db:migrate
```

## Key Points

1. **Both DATABASE_URL and SUPABASE_DATABASE_URL should point to the same Supabase database**
2. **The application runtime uses SUPABASE_DATABASE_URL exclusively**
3. **DATABASE_URL is only used by drizzle-kit for schema migrations**
4. **Always use your Supabase connection string for both variables**

## Deployment Steps

1. Set environment variables on your hosting platform
2. Deploy the application
3. Run database migrations: `npm run db:push`
4. Verify application connects successfully

## Troubleshooting

If you encounter database connection issues:
- Ensure both DATABASE_URL and SUPABASE_DATABASE_URL use the same connection string
- Verify Supabase project is not paused
- Check firewall/network access to Supabase
- Confirm connection string format is correct