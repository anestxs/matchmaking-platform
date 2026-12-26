#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
FILE="$BACKUP_DIR/matchmaking-$(date +%Y%m%d-%H%M%S).sql.gz"

mkdir -p "$BACKUP_DIR"

docker compose -f docker-compose.prod.yml exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' \
  | gzip > "$FILE"

find "$BACKUP_DIR" -name 'matchmaking-*.sql.gz' -mtime +"$KEEP_DAYS" -delete

echo "Saved $FILE"
