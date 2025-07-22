#!/bin/bash

# Build script for production deployment
set -e

echo "🚀 Starting production build..."

# Build frontend with Vite
echo "📦 Building frontend..."
npm run build:frontend

# Build backend with esbuild
echo "🔧 Building backend..."
npm run build:backend

echo "✅ Build completed successfully!"