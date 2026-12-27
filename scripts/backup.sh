#!/bin/sh
set -eu

: "${POSTGRES_HOST:=db}"
: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
: "${POSTGRES_DB:?POSTGRES_DB is required}"

timestamp=$(date -u +"%Y%m%dT%H%M%SZ")
backup_file="/backups/${POSTGRES_DB}_${timestamp}.dump"

PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
  --host "$POSTGRES_HOST" \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --format custom \
  --file "$backup_file"

find /backups -type f -name "${POSTGRES_DB}_*.dump" -mtime +7 -delete
echo "Backup created: $backup_file"
