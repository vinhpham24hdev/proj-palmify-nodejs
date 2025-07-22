#!/bin/bash

# Apply Migration Script
# Usage: ./scripts/apply-migration.sh [--backup]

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

# Check for backup flag
CREATE_BACKUP=false
if [ "$1" = "--backup" ]; then
    CREATE_BACKUP=true
fi

# Create backup if requested
if [ "$CREATE_BACKUP" = true ]; then
    BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"
    echo -e "${YELLOW}Creating database backup: $BACKUP_FILE${NC}"
    
    if command -v pg_dump &> /dev/null; then
        pg_dump "$DATABASE_URL" > "$BACKUP_FILE"
        echo -e "${GREEN}✅ Backup created: $BACKUP_FILE${NC}"
    else
        echo -e "${RED}Warning: pg_dump not found. Skipping backup.${NC}"
        echo -e "${YELLOW}To create backup manually: pg_dump \$DATABASE_URL > backup.sql${NC}"
    fi
fi

# Check for pending migrations
MIGRATION_COUNT=$(ls migrations/*.sql 2>/dev/null | wc -l)
if [ "$MIGRATION_COUNT" -eq 0 ]; then
    echo -e "${YELLOW}No migration files found in migrations/ directory${NC}"
    echo "Generate migrations first with: npx drizzle-kit generate"
    exit 0
fi

echo -e "${YELLOW}Found $MIGRATION_COUNT migration file(s)${NC}"

# Show latest migration
LATEST_MIGRATION=$(ls -t migrations/*.sql | head -n 1)
echo -e "${YELLOW}Latest migration: $(basename "$LATEST_MIGRATION")${NC}"
echo "----------------------------------------"
head -n 10 "$LATEST_MIGRATION"
echo "----------------------------------------"

# Confirm before applying
echo -e "${YELLOW}Apply migrations to database? (y/N):${NC}"
read -r CONFIRM
if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
    echo "Migration cancelled"
    exit 0
fi

# Apply migrations
echo -e "${YELLOW}Applying migrations...${NC}"
npx drizzle-kit migrate

echo -e "${GREEN}✅ Migrations applied successfully${NC}"

# Verify application health
if command -v curl &> /dev/null; then
    echo -e "${YELLOW}Checking application health...${NC}"
    if curl -f http://localhost:5000/api/health &> /dev/null; then
        echo -e "${GREEN}✅ Application is healthy${NC}"
    else
        echo -e "${YELLOW}⚠️  Application health check failed (may be normal if not running)${NC}"
    fi
fi