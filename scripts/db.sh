#!/usr/bin/env bash
# Portable local PostgreSQL for this DEMO only (no system install, no admin rights).
# Binaries live in tools/pgsql, cluster data in tools/pgdata - both gitignored.
#
#   bash scripts/db.sh start   -> init (first run) + start on PGPORT, create the demo database
#   bash scripts/db.sh stop    -> stop the cluster
#   bash scripts/db.sh status  -> show cluster status
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PGBIN="$ROOT/tools/pgsql/bin"
PGDATA="$ROOT/tools/pgdata"
PGPORT="${PGPORT:-5433}"
PGUSER_DEMO="postgres"
DBNAME="${DBNAME:-mahadbt_demo}"
LOGFILE="$ROOT/tools/pg.log"

if [ ! -x "$PGBIN/pg_ctl.exe" ] && [ ! -x "$PGBIN/pg_ctl" ]; then
  echo "PostgreSQL binaries not found in tools/pgsql. See README (Database setup)." >&2
  exit 1
fi

case "${1:-start}" in
  start)
    if [ ! -f "$PGDATA/PG_VERSION" ]; then
      echo "Initialising cluster in tools/pgdata ..."
      "$PGBIN/initdb" -D "$PGDATA" -U "$PGUSER_DEMO" --auth=trust -E UTF8 >/dev/null
    fi
    if "$PGBIN/pg_ctl" -D "$PGDATA" status >/dev/null 2>&1; then
      echo "PostgreSQL already running on port $PGPORT"
    else
      "$PGBIN/pg_ctl" -D "$PGDATA" -l "$LOGFILE" -o "-p $PGPORT" -w start
    fi
    # The database itself is created by `npx prisma migrate dev` on first run.
    echo "Ready: postgresql://postgres:postgres@localhost:$PGPORT/$DBNAME"
    ;;
  stop)
    "$PGBIN/pg_ctl" -D "$PGDATA" -m fast stop || echo "Not running"
    ;;
  status)
    "$PGBIN/pg_ctl" -D "$PGDATA" status || true
    ;;
  *)
    echo "Usage: bash scripts/db.sh [start|stop|status]" >&2
    exit 1
    ;;
esac
