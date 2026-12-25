#!/usr/bin/env bash
# Lance les tests de la base sur un Postgres local neuf.
set -euo pipefail
cd "$(dirname "$0")/../.."
PG="psql -h ${PGHOST:-/tmp} -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$PG -d postgres -c "drop database if exists simencourt_test" -c "create database simencourt_test" >/dev/null
$PG -d simencourt_test -f supabase/tests/auth_stub.sql
for f in supabase/migrations/*.sql; do $PG -d simencourt_test -f "$f"; done
for t in supabase/tests/base.test.sql supabase/tests/classement.test.sql supabase/tests/match.test.sql supabase/tests/messagerie.test.sql supabase/tests/etape5.test.sql supabase/tests/etape6.test.sql supabase/tests/lot1.test.sql supabase/tests/lot2.test.sql supabase/tests/lot3.test.sql supabase/tests/lot4.test.sql supabase/tests/lot5.test.sql supabase/tests/lot6.test.sql supabase/tests/lot7.test.sql supabase/tests/lot8.test.sql supabase/tests/lot9.test.sql supabase/tests/lot10.test.sql supabase/tests/lot11.test.sql supabase/tests/lot12.test.sql supabase/tests/lot13.test.sql supabase/tests/design1.test.sql supabase/tests/club1.test.sql supabase/tests/club2.test.sql supabase/tests/club3.test.sql supabase/tests/club4.test.sql supabase/tests/rgpd.test.sql supabase/tests/secours.test.sql; do $PG -d simencourt_test -o /dev/null -f "$t"; done
echo "DB TESTS OK"
