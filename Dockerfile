# Use Node.js 20 LTS Alpine for smaller image size
FROM node:20-alpine

# Install system dependencies for canvas and other native modules
RUN apk add --no-cache \
    cairo-dev \
    jpeg-dev \
    pango-dev \
    giflib-dev \
    python3 \
    make \
    g++ \
    postgresql-client \
    curl

# Set working directory
WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm ci && npm cache clean --force

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p server/certificates server/wallet_icons

# Build client with Vite
RUN npm run vite build

# Build server with custom script that excludes Vite
RUN node build.js

# Remove dev dependencies after build to reduce image size
RUN npm prune --production

# Remove ALL development-only files that could cause import issues
RUN rm -f vite.config.ts server/vite.ts server/index.ts
# Keep only production entry point and production static serving

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:5000/api/health || exit 1

# Set environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Start the production application directly
CMD ["node", "dist/index.production.js"]