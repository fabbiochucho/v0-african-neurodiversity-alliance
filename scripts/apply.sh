#!/usr/bin/env bash
# Applies every scripts/*.sql file the database has not recorded yet, in name
# order, and records each one in public.schema_migrations (scripts/067).
#
#   scripts/apply.sh "$DATABASE_URL"
#
# First run on a database whose scripts were applied by hand: record them
# without running them, then apply the rest. For example, if 001 to 064 are
# already in place:
#
#   BASELINE=064 scripts/apply.sh "$DATABASE_URL"
#
# Needs psql. Each file runs in one transaction together with its record, so a
# failed file leaves nothing behind and is tried again on the next run.
set -euo pipefail

db="${1:?usage: scripts/apply.sh <database-url>}"
dir="${MIG_DIR:-$(dirname "$0")}"
logs="$(mktemp -d)"
record() { echo "insert into public.schema_migrations (filename) values ('$1') on conflict do nothing"; }

psql "$db" -v ON_ERROR_STOP=1 -q -f "$dir/067_schema_migrations.sql"

if [ -n "${BASELINE:-}" ]; then
  for f in "$dir"/*.sql; do
    n="$(basename "$f")"
    if [ ! "${n%%_*}" \> "$BASELINE" ]; then psql "$db" -v ON_ERROR_STOP=1 -q -c "$(record "$n")"; fi
  done
fi

applied="$(psql "$db" -v ON_ERROR_STOP=1 -At -c "select filename from public.schema_migrations")"
pending=""
for f in "$dir"/*.sql; do
  grep -qxF "$(basename "$f")" <<<"$applied" || pending="$pending $f"
done

# A few early files refer to each other (001 and 002), so a file that fails is
# retried after the others, until a whole pass makes no progress.
while [ -n "$pending" ]; do
  failed=""
  for f in $pending; do
    n="$(basename "$f")"
    if psql "$db" -v ON_ERROR_STOP=1 -q --single-transaction -f "$f" -c "$(record "$n")" > "$logs/$n.log" 2>&1; then
      echo "applied $n"
    else
      failed="$failed $f"
    fi
  done
  if [ "$failed" = "$pending" ]; then
    for f in $failed; do echo "FAILED $(basename "$f")"; cat "$logs/$(basename "$f").log"; done
    exit 1
  fi
  pending="$failed"
done
echo "Database is up to date."
