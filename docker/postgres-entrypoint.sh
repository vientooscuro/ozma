#!/bin/sh
set -eu

# The old volume held PGDATA itself. Never initialize a second cluster
# next to an existing one when switching to the PG19 mount layout.
refuse() {
    echo 'Expected an empty volume or PostgreSQL 19 at 19/docker. See docs/postgres-upgrade.md before starting Ozma.' >&2
    exit 1
}

root=/var/lib/postgresql
[ "${PG_MAJOR:-}" = 19 ] && [ "${PGDATA:-}" = "$root/19/docker" ] || refuse
[ -d "$root" ] || refuse
if [ -f "$PGDATA/PG_VERSION" ]; then
    [ "$(cat "$PGDATA/PG_VERSION")" = 19 ] || refuse
    [ ! -e "$root/PG_VERSION" ] && [ ! -e "$root/data/PG_VERSION" ] || refuse
else
    # find also detects hidden files and interrupted restores.
    contents=$(find "$root" -mindepth 1 -maxdepth 1 ! -name lost+found -print -quit)
    [ -z "$contents" ] || refuse
fi

if [ "${1:-}" != --check-only ]; then
    exec docker-entrypoint.sh "$@"
fi
