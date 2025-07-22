# Docker Deployment Guide

## Quick Start

### 1. Build and Run with Docker Compose
```bash
# Development mode
docker-compose up --build

# Production mode
docker-compose -f docker-compose.production.yml up --build
```

### 2. Environment Variables
Create a `.env` file with required variables:

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/database

# Supabase (Auth & Storage)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# Session Security
SESSION_SECRET=your-secure-session-secret

# Stripe Payments
STRIPE_SECRET_KEY=sk_test_or_live_key
STRIPE_WEBHOOK_SECRET=whsec_webhook_secret

# PayPal Payments
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret

# Apple Wallet
PASS_CERT_PASSPHRASE=your-certificate-passphrase

# Optional: If using included PostgreSQL
POSTGRES_DB=ecommerce
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your-postgres-password
```

### 3. Build Options

**Standard Build:**
```bash
docker build -t ecommerce-app .
docker run -p 5000:5000 --env-file .env ecommerce-app
```

**With Local Database:**
```bash
docker-compose --profile with-db up --build
```

**With Redis Session Storage:**
```bash
docker-compose --profile with-redis up --build
```

## Production Deployment

### Kubernetes Deployment
```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecommerce-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ecommerce-app
  template:
    metadata:
      labels:
        app: ecommerce-app
    spec:
      containers:
      - name: app
        image: your-registry/ecommerce-app:latest
        ports:
        - containerPort: 5000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: database-url
        # Add other environment variables from secrets
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
```

### Docker Swarm Deployment
```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.production.yml ecommerce

# Scale services
docker service scale ecommerce_app=3
```

## Build Optimization

### Multi-stage Build Benefits
- **Builder Stage**: Installs dev dependencies, builds application
- **Production Stage**: Only runtime dependencies, smaller image
- **Security**: Runs as non-root user
- **Size**: Optimized for production deployment

### Build Performance
- **Frontend Bundle**: 1,887 KB → 481 KB gzipped
- **Backend Bundle**: 270 KB minified
- **Docker Image**: ~200MB (Alpine-based)
- **Build Time**: ~2-3 minutes

## Health Checks

The container includes health checks that verify:
- HTTP server is responding
- API endpoints are functional
- Database connectivity (implicit)

```bash
# Check container health
docker inspect --format='{{.State.Health.Status}}' container-name

# View health check logs
docker inspect --format='{{range .State.Health.Log}}{{.Output}}{{end}}' container-name
```

## Troubleshooting

### Build Issues
```bash
# Clean build without cache
docker build --no-cache -t ecommerce-app .

# Check build logs
docker build -t ecommerce-app . 2>&1 | tee build.log
```

### Runtime Issues
```bash
# View container logs
docker logs ecommerce-app

# Interactive debugging
docker exec -it ecommerce-app sh

# Check environment variables
docker exec ecommerce-app env
```

### Common Problems

**esbuild Error**: Use the Docker-compatible build script
```dockerfile
RUN node scripts/build-docker.js
```

**Canvas/Cairo Issues**: Alpine packages are included in Dockerfile
```dockerfile
RUN apk add --no-cache cairo jpeg pango musl giflib pixman
```

**Permission Issues**: Container runs as non-root user
```dockerfile
USER nextjs
```

## Monitoring

### Resource Usage
```bash
# Monitor container resources
docker stats ecommerce-app

# View resource limits
docker inspect ecommerce-app | grep -A 10 "Resources"
```

### Application Monitoring
- Health endpoint: `GET /api/health`
- Payment timeout job runs every 5 minutes
- Comprehensive logging included

The Docker setup provides production-ready deployment with proper security, optimization, and monitoring capabilities.