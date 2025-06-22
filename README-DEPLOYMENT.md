# Deployment Guide

This guide covers deploying your ecommerce platform to different servers and databases.

## Database Setup for New Deployments

### Option 1: Automated Setup Script (Recommended)
```bash
# Set your database connection
export SUPABASE_DATABASE_URL="your-supabase-connection-string"
# or
export DATABASE_URL="your-postgresql-connection-string"

# Run the setup script
npx tsx deploy-setup.js
```

### Option 2: Using Drizzle Push
```bash
# Set environment variable
export DATABASE_URL="your-database-url"

# Push schema to database
npm run db:push
```

### Option 3: Manual Migration
```bash
# Generate migration files
npx drizzle-kit generate

# Apply migrations
npx drizzle-kit migrate
```

## Deployment Platforms

### Vercel/Netlify
1. Set environment variables:
   - `SUPABASE_DATABASE_URL` or `DATABASE_URL`
   - `SESSION_SECRET`
2. Build command: `npm run build`
3. Start command: `npm start`
4. Run database setup after first deployment

### Railway/Render
1. Connect your repository
2. Set environment variables
3. Use build command: `npm run build`
4. Use start command: `npm start`
5. Run `npx tsx deploy-setup.js` in terminal after deployment

### VPS/Dedicated Server
1. Install Node.js 18+ and PostgreSQL
2. Clone repository and install dependencies
3. Set environment variables
4. Run database setup: `npx tsx deploy-setup.js`
5. Start application: `npm run build && npm start`

### Docker Deployment
1. Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

2. Build and run:
```bash
docker build -t ecommerce-app .
docker run -p 5000:5000 -e DATABASE_URL="your-url" ecommerce-app
```

## Environment Variables Required

### Database
- `SUPABASE_DATABASE_URL` (if using Supabase)
- `DATABASE_URL` (for other PostgreSQL)

### Authentication
- `SESSION_SECRET` (random string for session security)

### Optional
- `NODE_ENV=production` (for production optimizations)
- `PORT=5000` (if different port needed)

## Database Connection Formats

### Supabase
```
postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres
```

### Standard PostgreSQL
```
postgresql://username:password@hostname:5432/database_name
```

### Connection Pooling (Supabase)
```
postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
```

## Post-Deployment Steps

1. Run database setup script
2. Verify tables were created
3. Access application and login with default admin:
   - Username: `admin`
   - Password: `admin123`
4. Change default admin password
5. Configure your products, categories, and settings

## Troubleshooting

### Database Connection Issues
- Verify connection string format
- Check firewall/network access
- Ensure database server is running
- For Supabase: confirm project is not paused

### Missing Tables Error
- Run the database setup script again
- Check if migrations completed successfully
- Verify user has CREATE permissions

### Application Won't Start
- Check all environment variables are set
- Verify Node.js version (18+)
- Check port availability
- Review application logs

## Production Optimizations

1. Set `NODE_ENV=production`
2. Use connection pooling for database
3. Enable SSL for database connections
4. Set up proper logging
5. Configure load balancing if needed
6. Set up database backups
7. Monitor application performance