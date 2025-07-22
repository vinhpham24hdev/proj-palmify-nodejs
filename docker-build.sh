#!/bin/bash

# Docker build and deployment script for E-commerce Platform
# Usage: ./docker-build.sh [tag]

set -e

# Default tag if not provided
TAG=${1:-latest}
IMAGE_NAME="ecommerce-platform"

echo "🚀 Building Docker image: $IMAGE_NAME:$TAG"

# Build the Docker image
docker build -t $IMAGE_NAME:$TAG .

echo "✅ Build completed successfully!"
echo "📦 Image: $IMAGE_NAME:$TAG"

# Display image size
echo "📊 Image size:"
docker images $IMAGE_NAME:$TAG --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"

echo ""
echo "🐳 To run the container:"
echo "  docker run -d --name ecommerce-app --env-file .env -p 5000:5000 $IMAGE_NAME:$TAG"
echo ""
echo "🔧 Or use docker-compose:"
echo "  docker-compose up -d"
echo ""
echo "🔍 To check logs:"
echo "  docker logs -f ecommerce-app"
echo ""
echo "💡 Don't forget to create your .env file with required environment variables!"
echo "   Copy .env.docker.example to .env and fill in your values."