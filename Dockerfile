# Multi-stage Docker build for Node.js E-commerce Platform
# Optimized for production deployment with minimal image size

# Build stage - Using Debian for better Python/native module support
FROM node:20-bullseye-slim AS builder

# Set working directory
WORKDIR /app

# Install build dependencies for native modules (bcrypt, canvas, etc.)
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-dev \
    build-essential \
    make \
    g++ \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    libpixman-1-dev \
    libffi-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Create python symlink and set environment
RUN ln -sf /usr/bin/python3 /usr/bin/python
ENV PYTHON=/usr/bin/python3

# Copy package files for dependency installation
COPY package*.json ./

# Install dependencies (including devDependencies for build)
RUN npm ci --include=dev

# Copy source code
COPY . .

# Build the application (frontend + production server)
RUN npx vite build && node build.js

# Production stage - Debian slim for runtime
FROM node:20-bullseye-slim AS production

# Install runtime dependencies and dumb-init
RUN apt-get update && apt-get install -y \
    dumb-init \
    libcairo2 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libjpeg62-turbo \
    libgif7 \
    librsvg2-2 \
    libpixman-1-0 \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security (Debian syntax)
RUN groupadd --gid 1001 nodejs && \
    useradd --uid 1001 --gid nodejs --shell /bin/bash --create-home nextjs

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built application from builder stage
COPY --from=builder --chown=nextjs:nodejs /app/dist/public ./dist/public
COPY --from=builder --chown=nextjs:nodejs /app/dist/index-production.js ./dist/index.js

# Copy source files needed for runtime (schema imports, etc.)
COPY --from=builder --chown=nextjs:nodejs /app/shared ./shared

# Copy configuration files
COPY --from=builder --chown=nextjs:nodejs /app/drizzle.config.ts ./
COPY --from=builder --chown=nextjs:nodejs /app/package*.json ./

# Set proper permissions
RUN chown -R nextjs:nodejs /app
USER nextjs

# Expose port
EXPOSE 5000

# Environment variables
ENV NODE_ENV=production
ENV PORT=5000
ENV DOCKER=true

# Copy environment files for frontend variables
COPY --from=builder --chown=nextjs:nodejs /app/.env* ./

# Health check using dedicated health endpoint
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start the application with proper init system
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]