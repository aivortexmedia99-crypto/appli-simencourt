#!/usr/bin/env bash
# Lance les tests de la base sur un Postgres local neuf.
set -euo pipefail
cd "$(dirname "$0")/../.."
PG="psql -h ${PGHOST:-/tmp} -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$PG -d postgres -c "drop database if exists simencourt_test" -c "create database simencourt_test" >/dev/null
$PG -d simencourt_test -f supabase/tests/auth_stub.sql
for f in supabase/migrations/*.sql; do $PG -d simencourt_test -f "$f"; done
$PG -d simencourt_test -o /dev/null -f supabase/tests/base.test.sql
echo "DB TESTS OK"
