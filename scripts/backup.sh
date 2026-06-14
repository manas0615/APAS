#!/bin/bash
# APAS Automated Backup Script

set -e

# Setup Paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${PROJECT_ROOT}/backups"
LOG_FILE="${BACKUP_DIR}/logs/backup.log"

log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

log "Starting APAS Backup Process"

# Validate Environment
ENV_FILE="${PROJECT_ROOT}/backend/.env"
if [ ! -f "$ENV_FILE" ]; then
    log "ERROR: Missing environment file at $ENV_FILE"
    exit 1
fi

# Extract DB credentials safely
DB_USER=$(grep '^POSTGRES_USER=' "$ENV_FILE" | cut -d '=' -f2 | tr -d '\r')
DB_NAME=$(grep '^POSTGRES_DB=' "$ENV_FILE" | cut -d '=' -f2 | tr -d '\r')

if [ -z "$DB_USER" ] || [ -z "$DB_NAME" ]; then
    log "ERROR: Failed to extract DB credentials from .env"
    exit 1
fi

# Detect Container Name dynamically
CONTAINER_NAME=$(docker-compose -f "${PROJECT_ROOT}/docker-compose.yml" ps -q db 2>/dev/null | xargs -r docker inspect -f '{{.Name}}' | sed 's/^\///' || echo "apas-db")

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    log "ERROR: Database container '$CONTAINER_NAME' is not running."
    exit 1
fi

# Define Retention Locations
DATE_STR=$(date +%Y-%m-%d_%H%M%S)
BACKUP_FILE="apas_db_backup_${DATE_STR}.sql.gz"
DEST_PATH="${BACKUP_DIR}/daily/${BACKUP_FILE}"

log "Generating dump from $CONTAINER_NAME ($DB_NAME)..."

# Perform Backup
if ! docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" -c --if-exists | gzip > "$DEST_PATH"; then
    log "ERROR: pg_dump failed."
    rm -f "$DEST_PATH"
    exit 1
fi

log "Dump generated: $DEST_PATH"

# Validation
FILE_SIZE=$(stat -c%s "$DEST_PATH" 2>/dev/null || stat -f%z "$DEST_PATH")
if [ "$FILE_SIZE" -lt 1024 ]; then
    log "ERROR: Backup file is abnormally small (< 1KB). Deleting."
    rm -f "$DEST_PATH"
    exit 1
fi

if ! gzip -t "$DEST_PATH" 2>/dev/null; then
    log "ERROR: GZIP integrity check failed. File is corrupt."
    rm -f "$DEST_PATH"
    exit 1
fi

# Verify APAS tables
if ! zcat "$DEST_PATH" | grep -q "CREATE TABLE public.students"; then
    log "ERROR: SQL Dump validation failed. Core tables (students) missing."
    rm -f "$DEST_PATH"
    exit 1
fi

log "Validation passed. File size: $FILE_SIZE bytes"

# Retention Cleanup
log "Running retention cleanup..."
# Daily: keep 7
ls -1t "${BACKUP_DIR}/daily/"*.sql.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
# Weekly: keep 4
# Monthly: keep 6

# Copy logic for weekly/monthly
DAY_OF_WEEK=$(date +%u)
DAY_OF_MONTH=$(date +%d)

if [ "$DAY_OF_WEEK" -eq 7 ]; then
    cp "$DEST_PATH" "${BACKUP_DIR}/weekly/"
    ls -1t "${BACKUP_DIR}/weekly/"*.sql.gz 2>/dev/null | tail -n +5 | xargs -r rm -f
    log "Weekly backup saved."
fi

if [ "$DAY_OF_MONTH" -eq 1 ]; then
    cp "$DEST_PATH" "${BACKUP_DIR}/monthly/"
    ls -1t "${BACKUP_DIR}/monthly/"*.sql.gz 2>/dev/null | tail -n +7 | xargs -r rm -f
    log "Monthly backup saved."
fi

log "Backup completed successfully."
exit 0
