# Moving a standard Ozma installation from PostgreSQL 16 to 19

New installations use PostgreSQL 19 directly. Compose mounts the named volume at
`/var/lib/postgresql`, with data under `19/docker`. A volume containing a former
cluster at its root needs a migration. The startup check refuses that layout.
Renaming directories cannot convert PostgreSQL data files.

## Prepare and back up

Rehearse on a copy first. Reserve a maintenance window, preserve the original
checkout, environment, overrides and image versions, and check free space for
the old volume, dump and restored cluster. These instructions assume the three
standard databases, no user objects in the maintenance databases, standard
tablespaces, SCRAM passwords and extensions available on the target. Inventory
other databases, extensions, custom settings, replication and external writers
before proceeding. Adapt the plan for those installations.

In the old checkout, stop application writes, including external clients. Use
Bash and keep the same shell for this procedure. The backup contains credentials.

```bash
set -euo pipefail
umask 077
backup=$(mktemp -d "$HOME/ozma-backup.XXXXXXXX")
docker compose stop ozma ozmadb ozma-report-generator keycloak
docker compose exec -T postgres psql -U postgres -c '\l'
docker compose exec -T postgres pg_dumpall -U postgres > "$backup/cluster.sql"
docker compose exec -T postgres pg_dumpall -U postgres --roles-only > "$backup/roles.sql"
for db in ozmadb keycloak ozma-report-generator; do
  docker compose exec -T postgres pg_dump -U postgres -Fc "$db" > "$backup/$db.dump"
done
echo "$backup"
```

Check the backup, copy it to protected off-host storage, and record the original
database sizes and critical row counts. Then run `docker compose stop postgres`.
Keep the old volume intact. Never run `docker compose down -v` during migration.

## Restore into a fresh volume

Switch to the new checkout without starting the stack. Use a separate container
with no network access so the application initialization script cannot create
duplicate databases. Pick a fresh volume for each attempt.

```bash
target=$(docker volume create)
image=$(docker compose config --images postgres)
restore=$(docker run -d --network none \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 32)" \
  -v "$target:/var/lib/postgresql" "$image" \
  postgres -c shared_preload_libraries=pg_stat_statements)
echo "Volume $target, container $restore"
for i in {1..60}; do
  if docker exec "$restore" pg_isready -h 127.0.0.1 -U postgres; then break; fi
  sleep 1
done
docker exec "$restore" pg_isready -h 127.0.0.1 -U postgres
# initdb already created postgres. Keep its ALTER ROLE, including the original password.
sed '/^CREATE ROLE postgres;$/d' "$backup/roles.sql" |
  docker exec -i "$restore" psql -X -U postgres -v ON_ERROR_STOP=1
for db in ozmadb keycloak ozma-report-generator; do
  docker exec -i "$restore" pg_restore -U postgres --exit-on-error --create -d postgres < "$backup/$db.dump"
done
docker exec "$restore" vacuumdb -U postgres --all --analyze-in-stages
docker exec "$restore" psql -U postgres -c '\l'
```

Verify owners, extensions, role memberships and application row counts in the
restore container. If any command fails, keep writers stopped and inspect the
error. Do not select a partially restored volume.

```bash
docker stop "$restore"
docker rm "$restore"
echo "$target"
```

## Cut over and verify

Merge this into the active `docker-compose.override.yml`, replacing the placeholder
with the printed volume name. Preserve any other overrides. If `COMPOSE_FILE`
is set, ensure it includes the override file. Remove old PGDATA and mount overrides.

```yaml
volumes:
  postgres_data:
    external: true
    name: REPLACE_WITH_PRINTED_VOLUME_NAME
```

Check `docker compose config --volumes` and the resolved postgres mount and
volume name in `docker compose config` privately. Run the following before
starting application services.

```bash
docker compose run --rm --no-deps -T postgres --check-only
docker compose up -d postgres
docker compose exec -T postgres psql -U postgres -d ozmadb -c 'SHOW server_version' -c '\dt'
```

Wait for PostgreSQL readiness and check all three databases. Start the rest of
the stack, test sign-in, a known view and report generation before reopening
traffic. Keep the backup and old volume until recovery has been verified.

For rollback before any new writes, stop the new stack, restore the old checkout,
environment, images and overrides, check the original volume mapping and start
the old stack. After writes resume, reconcile or recover those writes before
switching back. A volume switch alone would lose them.
