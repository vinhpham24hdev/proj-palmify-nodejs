#!/bin/bash

# Database Setup Script
# Single command to set up your entire local database

echo "🚀 Setting up local database..."

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL environment variable is not set"
    echo "Please set your DATABASE_URL in .env file"
    exit 1
fi

# Run the complete database setup
echo "📦 Running database setup script..."
node setup-local-database.js

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database setup complete!"
    echo "🔑 Admin login: admin@example.com / admin123456"
    echo "🚀 You can now run: npm run dev"
else
    echo "❌ Database setup failed"
    exit 1
fi