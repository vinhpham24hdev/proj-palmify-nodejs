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

The Dockerfile includes build tools for native Node.js modules:
- **Python3** - Required for node-gyp compilation with proper symlink setup
- **Build tools** - gcc, make, g++ for native compilation  
- **Canvas dependencies** - Cairo, Pango, JPEG for image processing
- **Runtime libraries** - Minimal set for production execution
- **Environment setup** - PYTHON env var configured for node-gyp

## Troubleshooting Build Issues

### Common Python/node-gyp Errors
If you encounter Python-related build errors:

```bash
# Verify Python is properly installed in container
docker run --rm e-commerce-platform:latest python3 --version

# Check build logs for specific failures
docker build --progress=plain --no-cache -t e-commerce-platform .

# Alternative: Use pre-built image with different Node base
# FROM node:20-bullseye-slim AS builder  # Uses Debian instead of Alpine
```

### Canvas Build Dependencies
Canvas module requires specific libraries that are included:
- Cairo graphics library
- Pango text rendering
- JPEG/PNG image support
- FreeType font rendering  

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