#!/usr/bin/env bash
# Exercise both mount layouts in an isolated Compose project with disposable data.
set -euo pipefail
cd "$(dirname "$0")/.."
project="ozma-pg-test-$(cat /proc/sys/kernel/random/uuid)"
compose() {
  docker compose -p "$project" -f docker-compose.yml "$@"
}
trap 'compose down -v' EXIT
probe() {
  compose run --rm --no-deps -T postgres --check-only
}
probe
compose run --rm --no-deps -T --entrypoint sh postgres -c 'echo 16 > /var/lib/postgresql/PG_VERSION'
if probe; then
  echo 'PostgreSQL 16 data accepted' >&2
  exit 1
fi
compose down -v
compose up -d postgres
for _ in {1..60}; do
  if compose exec -T postgres pg_isready -h 127.0.0.1 -U postgres; then
    break
  fi
  sleep 1
done
compose exec -T postgres psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
SELECT 1 / (current_setting('server_version_num')::int / 10000 = 19)::int;
\c ozmadb
CREATE EXTENSION pg_stat_statements;
\c keycloak
\c "ozma-report-generator"
SQL
probe
