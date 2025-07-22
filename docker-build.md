# Docker Deployment Guide

## Quick Deploy

### 1. Build the Docker Image
```bash
# Standard build
docker build -t e-commerce-platform .

# Build for specific platform (if needed)
docker build --platform linux/amd64 -t e-commerce-platform .

# Build with verbose output (helpful for debugging)
docker build --progress=plain -t e-commerce-platform .
```

### 2. Run the Container
```bash
docker run -d \
  --name e-commerce-app \
  -p 5000:5000 \
  -e DATABASE_URL="postgresql://user:pass@host:port/db" \
  -e SUPABASE_URL="https://your-project.supabase.co" \
  -e SUPABASE_ANON_KEY="your-anon-key" \
  -e SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
  -e SESSION_SECRET="your-session-secret" \
  e-commerce-platform
```

### 3. Check Status
```bash
# Check if container is running
docker ps

# View logs
docker logs e-commerce-app

# Check health
curl http://localhost:5000
```

## Environment Variables

### Required
- `DATABASE_URL` - PostgreSQL connection string
- `SUPABASE_URL` - Supabase project URL  
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `SESSION_SECRET` - Session encryption secret

### Optional
- `NODE_ENV=production` (set automatically)
- `PORT=5000` (set automatically)

## Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: e-commerce-platform
spec:
  replicas: 3
  selector:
    matchLabels:
      app: e-commerce-platform
  template:
    metadata:
      labels:
        app: e-commerce-platform
    spec:
      containers:
      - name: e-commerce-platform
        image: e-commerce-platform:latest
        ports:
        - containerPort: 5000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: database-url
        - name: SUPABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: supabase-url
        - name: SUPABASE_ANON_KEY
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: supabase-anon-key
        - name: SUPABASE_SERVICE_ROLE_KEY
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: supabase-service-role-key
        - name: SESSION_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: session-secret
        livenessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: e-commerce-platform-service
spec:
  selector:
    app: e-commerce-platform
  ports:
  - protocol: TCP
    port: 80
    targetPort: 5000
  type: LoadBalancer
```

## Features

✅ **Multi-stage build** - Optimized image size  
✅ **Security hardened** - Non-root user, minimal base image  
✅ **Production ready** - Proper init system with dumb-init  
✅ **Health checks** - Automated container health monitoring  
✅ **Kubernetes compatible** - Works with orchestration platforms  
✅ **Environment flexible** - Configurable via environment variables  
✅ **Native modules support** - Includes Python/build tools for bcrypt, canvas  
✅ **Multi-architecture** - Supports AMD64 and ARM64 platforms

## Build Dependencies

The Dockerfile uses **Debian-based Node.js** for reliable native module compilation:
- **Python3** - Full Python installation with pip and dev tools
- **Build tools** - gcc, make, g++, pkg-config for native compilation  
- **Canvas dependencies** - libcairo2-dev, libpango1.0-dev, libjpeg-dev
- **Runtime libraries** - Minimal set for production execution
- **Environment setup** - PYTHON env var and symlink configured

**Why Debian over Alpine:**
- Better Python/node-gyp compatibility
- More reliable native module builds
- Standard glibc instead of musl
- Comprehensive package ecosystem

## Production vs Development Architecture

### Development Mode
- Uses Vite dev server with HMR for frontend
- Imports vite-dev.ts module dynamically
- Requires full dev dependencies

### Production Mode  
- Serves static files from dist/public/
- No Vite imports in bundle
- Only production dependencies needed

## Troubleshooting Build Issues

### Python/node-gyp Success Indicators
The build should show:
```
gyp info using node-gyp@10.1.0
gyp info using node@20.19.4 | linux | x64
gyp info find Python using Python version 3.9.2 found at "/usr/bin/python3"
```

### Vite Import Resolution
If you see "Cannot find package 'vite'" errors in production:
- ✅ Fixed: Development Vite imports moved to separate vite-dev.ts module
- ✅ Fixed: Dynamic import in production prevents bundling Vite dependencies  
- ✅ Fixed: Production only serves static files without Vite server
- ✅ Fixed: Created separate production entry point (index-production.ts) with production-static.ts
- ✅ Fixed: Custom build script (build.js) generates clean production bundle
- ✅ Fixed: Dockerfile uses npx vite build to ensure CLI availability
- ✅ Fixed: Dockerfile copies index-production.js as index.js for runtime

### SSL Connection Issues
If you see "The server does not support SSL connections" errors:
- ✅ Fixed: Enhanced SSL detection for Supabase, production, and Docker environments
- ✅ Fixed: Added DOCKER=true environment variable for container detection
- ✅ Fixed: Robust error handling when no Stripe configuration exists in database
- ✅ Fixed: Database connection logging for troubleshooting
- ✅ Fixed: Payment timeout job continues even if Stripe initialization fails

### Frontend Environment Variables
If you see "VITE_SUPABASE_URL is not configured" errors in Docker:
- ✅ Fixed: Frontend Supabase client fetches configuration from backend `/api/config/supabase` endpoint
- ✅ Fixed: Health and config endpoints moved to dedicated `server/api/config.ts` module
- ✅ Fixed: Docker deployment works without frontend environment variables
- ✅ Fixed: Graceful fallback when Supabase client cannot be initialized
- ✅ Fixed: Clean architecture where frontend gets all configuration from backend API

### Build Verification
```bash
# Clean build with verbose output
docker build --progress=plain --no-cache -t e-commerce-platform .

# Test the built container
docker run --rm -p 5000:5000 \
  -e DATABASE_URL="postgresql://user:pass@host:port/db" \
  -e SUPABASE_URL="https://your-project.supabase.co" \
  -e SUPABASE_ANON_KEY="your-anon-key" \
  -e SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
  -e SESSION_SECRET="your-session-secret" \
  e-commerce-platform

# Alternative for ARM64 compatibility  
docker build --platform linux/amd64 -t e-commerce-platform .
```

### Build Output Structure
The build process creates:
```
dist/
├── index.js              # Server bundle (esbuild output)
├── index.js.map          # Source map
└── public/               # Frontend assets (vite build output)
    ├── index.html        # Main HTML file
    └── assets/           # CSS, JS, fonts, images
```

### Canvas Build Dependencies
Production runtime includes:
- libcairo2, libpango-1.0-0 - Graphics rendering
- libjpeg62-turbo, libgif7 - Image format support
- librsvg2-2, libpixman-1-0 - Vector graphics  

## Image Size Optimization

The Dockerfile uses:
- **Alpine Linux** base (minimal footprint)
- **Multi-stage build** (excludes dev dependencies)
- **Production-only packages** (smaller runtime)
- **Layer caching** (faster subsequent builds)

## Architecture Benefits

- **100% Node.js job scheduling** - No database-level dependencies
- **Provider-agnostic PostgreSQL** - Works with any PostgreSQL service
- **Kubernetes-native** - Pure Node.js timeout jobs instead of database functions
- **Horizontal scaling** - Multiple container instances supported
- **Cloud platform ready** - Deploy on any container platform