#!/bin/bash

# Docker entrypoint script that runs migrations on startup
# This ensures your database is always up to date when deploying

echo "Starting application..."

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "ERROR: DATABASE_URL environment variable is not set"
    exit 1
fi

echo "Running database migrations..."
node migrate-database.js

if [ $? -ne 0 ]; then
    echo "Database migration failed"
    exit 1
fi

echo "Starting the application server..."
exec "$@"