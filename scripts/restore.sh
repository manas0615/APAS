#!/bin/bash
# APAS Automated Restore Script

set -e

# Setup Paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${PROJECT_ROOT}/backups"
LOG_FILE="${BACKUP_DIR}/logs/restore.log"

log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

log "Starting APAS Restore Process"

# Display Help
if [ -z "$1" ]; then
    echo "Usage: ./restore.sh <path_to_backup.sql.gz>"
    echo "Example: ./restore.sh ../backups/daily/apas_db_backup_2026-06-13_120000.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    log "ERROR: Backup file '$BACKUP_FILE' does not exist."
    exit 1
fi

if ! gzip -t "$BACKUP_FILE" 2>/dev/null; then
    log "ERROR: Invalid or corrupt gzip file: $BACKUP_FILE"
    exit 1
fi

# Validate Environment
ENV_FILE="${PROJECT_ROOT}/backend/.env"
if [ ! -f "$ENV_FILE" ]; then
    log "ERROR: Missing environment file at $ENV_FILE"
    exit 1
fi

DB_USER=$(grep '^POSTGRES_USER=' "$ENV_FILE" | cut -d '=' -f2 | tr -d '\r')
DB_NAME=$(grep '^POSTGRES_DB=' "$ENV_FILE" | cut -d '=' -f2 | tr -d '\r')

if [ -z "$DB_USER" ] || [ -z "$DB_NAME" ]; then
    log "ERROR: Failed to extract DB credentials from .env"
    exit 1
fi

CONTAINER_NAME=$(docker-compose -f "${PROJECT_ROOT}/docker-compose.yml" ps -q db 2>/dev/null | xargs -r docker inspect -f '{{.Name}}' | sed 's/^\///' || echo "apas-db")

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    log "ERROR: Database container '$CONTAINER_NAME' is not running."
    exit 1
fi

# Options
echo ""
echo "Select Restore Target:"
echo "1) Option A: Restore into existing database ($DB_NAME)"
echo "2) Option B: Restore into temporary validation database (apas_db_validation)"
echo ""
read -p "Enter choice [1 or 2]: " TARGET_CHOICE
TARGET_CHOICE=$(echo "$TARGET_CHOICE" | tr -d '\r')

if [ "$TARGET_CHOICE" == "2" ]; then
    RESTORE_DB="apas_db_validation"
    log "Selected Option B: Temporary Validation Database ($RESTORE_DB)"
    
    # Create temp DB if not exists
    docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $RESTORE_DB;"
    docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d postgres -c "CREATE DATABASE $RESTORE_DB;"
elif [ "$TARGET_CHOICE" == "1" ]; then
    RESTORE_DB="$DB_NAME"
    log "Selected Option A: Existing Production Database ($RESTORE_DB)"
    
    echo "================================================================="
    echo "WARNING: YOU ARE ABOUT TO OVERWRITE THE PRODUCTION DATABASE!"
    echo "================================================================="
    read -p "Are you absolutely sure? Type 'YES' to confirm: " CONFIRM
    if [ "$CONFIRM" != "YES" ]; then
        log "Restore aborted by user."
        exit 0
    fi
else
    log "ERROR: Invalid choice."
    exit 1
fi

log "Restoring $BACKUP_FILE into $RESTORE_DB..."

# Drop all connections and clean schema
docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d postgres -c "
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = '$RESTORE_DB' AND pid <> pg_backend_pid();
" >/dev/null 2>&1 || true

docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d "$RESTORE_DB" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Perform Restore
if zcat "$BACKUP_FILE" | docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$RESTORE_DB" -q; then
    log "Restore completed successfully."
else
    log "ERROR: Restore failed during psql ingestion."
    exit 1
fi

# Verification checks
STUDENT_COUNT=$(docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d "$RESTORE_DB" -t -c "SELECT COUNT(*) FROM students;")
FACULTY_COUNT=$(docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d "$RESTORE_DB" -t -c "SELECT COUNT(*) FROM faculty;")

log "Post-Restore Verification:"
log "Students Restored: $STUDENT_COUNT"
log "Faculty Restored: $FACULTY_COUNT"

exit 0
