#!/bin/sh
# Nightly backup of the database and uploaded photos, keeping 14 days. Copy the files off the server too.
set -eu
cd "$(dirname "$0")/.."
mkdir -p backups
day=$(date +%F)
docker compose exec -T db pg_dump -U navika -Fc navika > "backups/db-$day.dump.tmp"
mv "backups/db-$day.dump.tmp" "backups/db-$day.dump"
docker compose exec -T app tar -cz -C /data uploads > "backups/uploads-$day.tar.gz"
find backups -type f -mtime +14 -delete
