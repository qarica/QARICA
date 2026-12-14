#!/usr/bin/env bash
# Chạy kiểm thử cô lập BHYT trên Postgres CỤC BỘ tạm (không đụng production).
# Cần: postgres 16 + quyền chạy initdb (vd root + user postgres). Dùng: scripts/bhyt-rls-local-test.sh <thư-mục-tạm> <setup.sql>
set -euo pipefail
D=${1:?dir}; SETUP=${2:?setup.sql}
P="psql -q -v ON_ERROR_STOP=1 -h $D -p 5544 -U postgres"
$P -c "drop database if exists bhyt_rls" -c "create database bhyt_rls"
$P -d bhyt_rls -f "$SETUP"
$P -d bhyt_rls -f supabase/migrations/20261214000001_bhyt_rls_view_permission_v1.sql
$P -d bhyt_rls -f supabase/tests/bhyt_rls_two_org_scratch_test.sql
