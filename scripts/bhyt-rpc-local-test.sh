#!/usr/bin/env bash
# Kiểm thử RPC + đồng thời + sao lưu/khôi phục BHYT trên Postgres CỤC BỘ tạm (db t3 dựng từ migration thật). KHÔNG production.
# Dùng: scripts/bhyt-rpc-local-test.sh   (cần server tại /tmp/pgscratch:5544 và db t3)
set -uo pipefail
B=${PGBIN:-/usr/lib/postgresql/16/bin}; H="-h /tmp/pgscratch -p 5544 -U postgres"; P="$B/psql $H -At"
A=aaaaaaaa-0000-0000-0000-000000000001; U=00000000-0000-0000-0000-000000000001
$P -d t3 -f supabase/tests/bhyt_rpc_scratch_test.sql 2>&1 | grep -E "PASS|FAIL|TỔNG"
# Đồng thời: hai phiên thay thế cùng tổ chức liên tục (3 dòng vs 5 dòng); advisory lock phải ngăn xen kẽ → cuối cùng đúng 3 hoặc 5 dòng, không 8.
mk() { echo "[$(for i in $(seq 1 $1); do printf '%s{"scope":"CASE","match_type":"CODE","match_value":"%s%d","max_quantity":1}' "$([ $i -gt 1 ] && echo ,)" "$2" $i; done)]"; }
J3=$(mk 3 P); J5=$(mk 5 Q)
for w in "$J3" "$J5"; do ( for i in $(seq 1 60); do $P -d t3 -c "select public.bhyt_replace_limits('$A','$U','$w'::jsonb)" >/dev/null 2>&1; done ) & done; wait
n=$($P -d t3 -c "select count(*) from bhyt_review_limits where organization_id='$A'"); d=$($P -d t3 -c "select count(*)-count(distinct (scope,match_type,match_value)) from bhyt_review_limits where organization_id='$A'")
{ [ "$n" = 3 ] || [ "$n" = 5 ]; } && [ "$d" = 0 ] && echo "concurrent: PASS (còn $n dòng, 0 trùng)" || echo "concurrent: FAIL (n=$n trùng=$d)"
# Sao lưu / khôi phục
$B/pg_dump $H -Fc t3 -f /tmp/pgscratch/t3.dump && $P -d postgres -c "drop database if exists t3_restore" -c "create database t3_restore" >/dev/null
$B/pg_restore $H -d t3_restore /tmp/pgscratch/t3.dump 2>&1 | grep -v "already exists" | head -3
for t in bhyt_review_limits bhyt_review_findings bhyt_review_rules; do a=$($P -d t3 -c "select count(*) from $t"); b=$($P -d t3_restore -c "select count(*) from $t"); [ "$a" = "$b" ] && echo "restore $t: PASS ($a dòng)" || echo "restore $t: FAIL ($a vs $b)"; done
priv=$($P -d t3_restore -c "select has_table_privilege('authenticated','public.bhyt_review_findings','select') or has_function_privilege('anon','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute')")
[ "$priv" = f ] && echo "restore: quyền giữ nguyên (anon/authenticated bị chặn): PASS" || echo "restore: quyền thay đổi: FAIL"
