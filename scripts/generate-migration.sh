#!/bin/bash

# Generate Migration Script
# Usage: ./scripts/generate-migration.sh [migration_name]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}Error: DATABASE_URL environment variable is not set${NC}"
    echo "Please set DATABASE_URL to your database connection string"
    exit 1
fi

# Get migration name from argument or prompt
MIGRATION_NAME=${1:-}
if [ -z "$MIGRATION_NAME" ]; then
    echo -e "${YELLOW}Enter migration name (e.g., 'add_user_preferences'):${NC}"
    read MIGRATION_NAME
fi

# Validate migration name
if [ -z "$MIGRATION_NAME" ]; then
    echo -e "${RED}Error: Migration name cannot be empty${NC}"
    exit 1
fi

echo -e "${YELLOW}Generating migration: $MIGRATION_NAME${NC}"

# Generate migration
npx drizzle-kit generate --name="$MIGRATION_NAME"

# Check if migration was created
LATEST_MIGRATION=$(ls -t migrations/ | head -n 1)
if [ -n "$LATEST_MIGRATION" ]; then
    echo -e "${GREEN}✅ Migration generated successfully: $LATEST_MIGRATION${NC}"
    echo -e "${YELLOW}📋 Migration content:${NC}"
    echo "----------------------------------------"
    cat "migrations/$LATEST_MIGRATION"
    echo "----------------------------------------"
    echo -e "${YELLOW}⚠️  Please review the migration before applying to production${NC}"
    echo -e "${YELLOW}To apply: npx drizzle-kit migrate${NC}"
else
    echo -e "${RED}❌ No migration file was generated${NC}"
    echo "This usually means no schema changes were detected"
fi