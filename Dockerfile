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

# Build the application (client and server)
RUN npm run build

# Remove dev dependencies after build to reduce image size
RUN npm prune --production

# Remove Vite config and development-only files that might cause import issues
RUN rm -f vite.config.ts server/vite.ts
# Keep production.ts as it's needed for production static serving

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:5000/api/health || exit 1

# Set environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Run database migrations and start the application
CMD ["npm", "run", "start"]