#!/usr/bin/env bash
# Production start command (Railway / Render).
# Runs migrations, collects static files, seeds demo data on first boot, then starts gunicorn.
set -euo pipefail

# Make sure the folder for the SQLite file / uploads exists (e.g. a mounted volume at /data).
mkdir -p "$(dirname "${SQLITE_PATH:-./db.sqlite3}")" "${MEDIA_ROOT:-./media}"

python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py seed   # no-op if listings already exist

exec gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-8000}" --workers "${WEB_CONCURRENCY:-2}" --timeout 60
