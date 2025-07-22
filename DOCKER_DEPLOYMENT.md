# 🐳 Docker Deployment Guide

Complete guide for deploying your E-commerce Platform using Docker.

## Quick Start

### 1. Setup Environment
```bash
# Copy environment template
cp .env.docker.example .env

# Edit with your values
nano .env
```

### 2. Build and Run
```bash
# Build the image
./docker-build.sh

# Start with Docker Compose
docker-compose up -d

# Or run manually
docker run -d --name ecommerce-app --env-file .env -p 5000:5000 ecommerce-platform:latest
```

### 3. Access Application
- **Web**: http://localhost:5000
- **Admin**: Login with your configured admin credentials
- **Health Check**: http://localhost:5000/api/health

## 🏗️ Architecture

**Multi-stage Docker Build:**
- **Base Stage**: Node.js 20 Alpine with system dependencies
- **Dependencies Stage**: Production npm dependencies only
- **Build Stage**: Compiles frontend (Vite) and backend (ESBuild)
- **Production Stage**: Minimal runtime image

**Features:**
- ✅ Multi-stage build for minimal image size
- ✅ Non-root user for security
- ✅ Health checks built-in
- ✅ Production-optimized Node.js setup
- ✅ Canvas support for Apple Wallet generation
- ✅ Proper signal handling for graceful shutdown

## 📋 Required Environment Variables

**Database (Required):**
```env
DATABASE_URL=postgresql://user:pass@host:port/database
```

**Authentication & Storage (Required):**
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SESSION_SECRET=your-secure-session-secret
```

**Payment Processing (Optional):**
```env
STRIPE_PUBLISHABLE_KEY=pk_test_or_live_key
STRIPE_SECRET_KEY=sk_test_or_live_key  
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
```

## 🚀 Deployment Options

### Docker Compose (Recommended)
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

### Manual Docker Run
```bash
docker run -d \
  --name ecommerce-app \
  --env-file .env \
  -p 5000:5000 \
  --restart unless-stopped \
  ecommerce-platform:latest
```

### Kubernetes Deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecommerce-platform
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ecommerce-platform
  template:
    metadata:
      labels:
        app: ecommerce-platform
    spec:
      containers:
      - name: app
        image: ecommerce-platform:latest
        ports:
        - containerPort: 5000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: ecommerce-secrets
              key: database-url
        - name: SUPABASE_URL
          valueFrom:
            secretKeyRef:
              name: ecommerce-secrets
              key: supabase-url
        # Add other environment variables...
        livenessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 10
```

## 🔍 Monitoring & Debugging

### Health Check
```bash
# Check container health
docker ps

# View health check logs
docker inspect ecommerce-app --format='{{.State.Health.Status}}'

# Manual health check
curl http://localhost:5000/api/health
```

### Logs
```bash
# Follow logs
docker logs -f ecommerce-app

# Recent logs
docker logs --tail 100 ecommerce-app

# Docker Compose logs
docker-compose logs -f app
```

### Container Shell Access
```bash
# Access running container
docker exec -it ecommerce-app sh

# Or with docker-compose
docker-compose exec app sh
```

## ⚡ Performance Optimizations

**Image Size Optimization:**
- Multi-stage build reduces final image size
- Only production dependencies included
- Alpine Linux base image (smaller footprint)

**Runtime Optimization:**
- Non-root user for security
- Proper signal handling for graceful shutdown
- Health checks for container orchestration
- Resource limits configured in docker-compose

**Database Performance:**
- Connection pooling enabled via Drizzle ORM
- Provider-agnostic PostgreSQL support
- Optimized for any PostgreSQL service (Supabase, Railway, Neon)

## 🛠️ Troubleshooting

### Common Issues

**Build Failures:**
```bash
# Clear Docker cache
docker system prune -a

# Rebuild from scratch
docker-compose build --no-cache
```

**Database Connection:**
```bash
# Check DATABASE_URL format
echo $DATABASE_URL

# Test connection from container
docker exec ecommerce-app node -e "console.log(process.env.DATABASE_URL)"
```

**Port Conflicts:**
```bash
# Check what's using port 5000
lsof -i :5000

# Use different port
docker run -p 3000:5000 ecommerce-platform:latest
```

### Production Checklist

- [ ] Environment variables configured
- [ ] Database accessible from container
- [ ] Supabase credentials valid
- [ ] SSL/TLS certificates configured (if using HTTPS)
- [ ] Backup strategy in place
- [ ] Monitoring solution deployed
- [ ] Resource limits configured
- [ ] Security scanning completed

## 📊 System Requirements

**Minimum Resources:**
- **CPU**: 0.5 vCPU
- **Memory**: 512MB RAM
- **Storage**: 1GB disk space

**Recommended for Production:**
- **CPU**: 1 vCPU  
- **Memory**: 1GB RAM
- **Storage**: 5GB disk space

## 🔐 Security Considerations

- Container runs as non-root user (nodejs:nodejs)
- All secrets passed via environment variables
- No sensitive data in Docker image
- Health checks don't expose internal information
- Resource limits prevent DoS attacks

## 📈 Scaling

**Horizontal Scaling:**
- Multiple container instances supported
- Node.js job system works across instances
- Database connection pooling handles concurrent connections
- Stateless application design

**Load Balancing:**
- Place load balancer in front of containers
- Use container orchestration health checks
- Configure sticky sessions if needed
- Monitor application metrics

Your e-commerce platform is now ready for production Docker deployment!