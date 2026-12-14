#!/usr/bin/env bash
# Kiểm thử DB BHYT TÁI LẬP TRÊN POSTGRES CỤC BỘ (không production): dựng schema từ migration thật + stub, chạy assertion SQL,
# đồng thời 2×60 lượt RPC, pg_dump/pg_restore và so sánh NỘI DUNG. Thất bại bất kỳ bước nào → thoát mã ≠ 0.
# Cấu hình: PGBIN (mặc định /usr/lib/postgresql/16/bin), PGHOST (socket thư mục hoặc localhost), PGPORT, PGUSER.
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}; export PGHOST=${PGHOST:-/tmp/pgscratch} PGPORT=${PGPORT:-5544} PGUSER=${PGUSER:-postgres}
# --- Chốt chặn: tuyệt đối không chạy vào DB từ xa/production ---
case "$PGHOST" in /*|localhost|127.0.0.1) ;; *) echo "TỪ CHỐI: PGHOST=$PGHOST không phải máy cục bộ" >&2; exit 2;; esac
for v in DATABASE_URL SUPABASE_DB_URL POSTGRES_URL SUPABASE_URL; do [ -z "${!v:-}" ] || echo "(cảnh báo: bỏ qua biến $v — script chỉ dùng PGHOST cục bộ)" >&2; done
SUF=$$; DB="bhyt_rpc_test_$SUF"; DB2="bhyt_rpc_test_${SUF}_restore"
[[ "$DB" =~ ^bhyt_rpc_test_[0-9]+$ ]] || { echo "tên DB không hợp lệ" >&2; exit 2; }
PSQL="$PGBIN/psql -X -q -v ON_ERROR_STOP=1 -At"
TMP=$(mktemp -d); cleanup() { $PSQL -d postgres -c "drop database if exists $DB" -c "drop database if exists $DB2" >/dev/null 2>&1 || true; rm -rf "$TMP"; }; trap cleanup EXIT
fail() { echo "FAIL: $*" >&2; exit 1; }
$PSQL -d postgres -c "create database $DB" >/dev/null
$PSQL -d "$DB" -f supabase/tests/fixtures/bhyt_rpc_stubs.sql >/dev/null
# Mọi migration BHYT (theo thứ tự tên file). Lỗi ở bất kỳ file nào dừng script.
MIGS=$(ls supabase/migrations/2026120600001[89]*.sql supabase/migrations/2026120600002[0-2]*.sql supabase/migrations/20261209000011*.sql supabase/migrations/202612{10,11,12}*bhyt*.sql supabase/migrations/20261213*bhyt*.sql supabase/migrations/20261214*.sql | sort -u)
for f in $MIGS; do $PSQL -d "$DB" -f "$f" >/dev/null 2>"$TMP/err" || { cat "$TMP/err" >&2; fail "migration $f"; }; done
echo "migrations: $(echo "$MIGS" | wc -l) file áp thành công"
# --- 1) assertion SQL ---
EXPECTED=$(grep -cE '^select pg_temp\.(assert|raises)\(' supabase/tests/bhyt_rpc_scratch_test.sql)
$PGBIN/psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/bhyt_rpc_scratch_test.sql 2>"$TMP/sql.out" >/dev/null || { cat "$TMP/sql.out" >&2; fail "assertion SQL"; }
PASS=$(grep -c 'PASS: ' "$TMP/sql.out" || true)
[ "$PASS" = "$EXPECTED" ] || { cat "$TMP/sql.out" >&2; fail "chỉ $PASS/$EXPECTED assertion PASS"; }
echo "assertion SQL: $PASS/$EXPECTED PASS"
# --- 2) đồng thời: 2 phiên × 60 lượt cùng tổ chức, MỖI lượt phải thành công; trạng thái cuối = đúng một bộ ---
A=aaaaaaaa-0000-0000-0000-000000000001; U=00000000-0000-0000-0000-000000000001
mk() { local out="[" i; for i in $(seq 1 "$1"); do [ "$i" -gt 1 ] && out+=","; out+="{\"scope\":\"CASE\",\"match_type\":\"CODE\",\"match_value\":\"$2$i\",\"max_quantity\":1}"; done; echo "$out]"; }
J3=$(mk 3 P); J5=$(mk 5 Q)
worker() { local j="$1" n="$2" log="$3" i r; : >"$log"; for i in $(seq 1 60); do r=$($PSQL -d "$DB" -c "select public.bhyt_replace_limits('$A','$U','$j'::jsonb)") || { echo "ERR" >>"$log"; continue; }; echo "$r" >>"$log"; done; }
worker "$J3" 3 "$TMP/w3.log" & p1=$!; worker "$J5" 5 "$TMP/w5.log" & p2=$!; wait $p1 $p2
ok3=$(grep -cx 3 "$TMP/w3.log" || true); ok5=$(grep -cx 5 "$TMP/w5.log" || true)
[ "$ok3" = 60 ] && [ "$ok5" = 60 ] || fail "đồng thời: chỉ $((ok3+ok5))/120 lượt thành công đúng kết quả"
FINAL=$($PSQL -d "$DB" -c "select string_agg(match_value, ',' order by match_value) from bhyt_review_limits where organization_id='$A'")
[ "$FINAL" = "P1,P2,P3" ] || [ "$FINAL" = "Q1,Q2,Q3,Q4,Q5" ] || fail "đồng thời: trạng thái cuối xen kẽ: $FINAL"
echo "đồng thời: 120/120 lượt thành công; trạng thái cuối nhất quán ($FINAL)"
# --- 3) sao lưu/khôi phục: so sánh NỘI DUNG (băm hàng sắp xếp) + quyền ---
$PGBIN/pg_dump -Fc "$DB" -f "$TMP/dump" || fail "pg_dump"
$PSQL -d postgres -c "create database $DB2" >/dev/null
$PGBIN/pg_restore -d "$DB2" --exit-on-error "$TMP/dump" 2>"$TMP/restore.err" || { cat "$TMP/restore.err" >&2; fail "pg_restore"; }
for t in $($PSQL -d "$DB" -c "select table_name from information_schema.tables where table_schema='public' and table_name like 'bhyt\_%' and table_type='BASE TABLE' order by 1"); do
  h1=$($PSQL -d "$DB" -c "select coalesce(md5(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text)),'empty') from public.$t x"); h2=$($PSQL -d "$DB2" -c "select coalesce(md5(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text)),'empty') from public.$t x")
  [ "$h1" = "$h2" ] || fail "khôi phục: nội dung $t khác nhau"
done
n1=$($PSQL -d "$DB" -c "select count(*) from bhyt_review_limits"); [ "$n1" -gt 0 ] || fail "dữ liệu kiểm thử rỗng — so sánh vô nghĩa"
for chk in "has_table_privilege('authenticated','public.bhyt_review_findings','select')" "has_table_privilege('anon','public.bhyt_review_limits','select')" "has_function_privilege('anon','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute')" "has_function_privilege('authenticated','public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb)','execute')"; do
  [ "$($PSQL -d "$DB2" -c "select $chk")" = f ] || fail "khôi phục: quyền sai ($chk)"; done
[ "$($PSQL -d "$DB2" -c "select has_function_privilege('service_role','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute')")" = t ] || fail "khôi phục: service_role mất EXECUTE"
[ "$($PSQL -d "$DB2" -c "select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relname like 'bhyt\_%' and relkind='r'")" = t ] || fail "khôi phục: RLS mất"
echo "khôi phục: nội dung 11 bảng giống hệt, quyền và RLS giữ nguyên"
echo "TẤT CẢ PASS"
