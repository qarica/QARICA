#!/usr/bin/env bash
# E2E có đăng nhập, CỤC BỘ: Postgres 16 + PostgREST thật + Auth GIẢ LẬP (supabase/tests/e2e/auth-stub.mjs) + bản build Next local.
# Dữ liệu 100% giả lập. Từ chối chạy nếu PGHOST không phải local. Tự build với URL/khóa local (NEXT_PUBLIC_* được nhúng lúc build; E2E_SKIP_BUILD=1 để bỏ qua). Cần postgrest trong $PGRST_BIN.
set -euo pipefail
cd "$(dirname "$0")/.."
PGHOST="${PGHOST:-/tmp/pgscratch}"; PGPORT="${PGPORT:-5544}"; PGUSER="${PGUSER:-postgres}"
case "$PGHOST" in /*|localhost|127.0.0.1) ;; *) echo "TỪ CHỐI: PGHOST=$PGHOST không phải local" >&2; exit 2;; esac
PGRST_BIN="${PGRST_BIN:-/tmp/sbl/postgrest}"; [ -x "$PGRST_BIN" ] || { echo "thiếu postgrest ($PGRST_BIN)" >&2; exit 2; }
DB="bhyt_e2e_$$"; W="$(mktemp -d)"; SECRET="e2e-local-only-secret-not-for-any-real-environment-0000"
export PGOPTIONS='-c client_min_messages=warning'
P="psql -h $PGHOST -p $PGPORT -U $PGUSER -X -q -v ON_ERROR_STOP=1"
PIDS=""; cleanup(){ pkill -f "next start -p 3112" 2>/dev/null || true; pkill -f next-server 2>/dev/null || true; for p in $PIDS; do kill $p 2>/dev/null || true; done; psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -X -q -c "drop database if exists $DB" >/dev/null 2>&1 || true; rm -rf "$W"; }; trap cleanup EXIT
$P -d postgres -c "create database $DB" >/dev/null
$P -d $DB -f supabase/tests/fixtures/bhyt_rpc_stubs.sql >/dev/null
$P -d $DB -f supabase/tests/fixtures/e2e_context.sql >/dev/null
MIGS=$(ls supabase/migrations/2026120600001[89]*.sql supabase/migrations/2026120600002[0-2]*.sql supabase/migrations/20261209000011*.sql supabase/migrations/202612{10,11,12}*bhyt*.sql supabase/migrations/20261213*bhyt*.sql supabase/migrations/20261214*.sql | sort -u)
# E2E_PREMIGRATION=1: chỉ áp migration đã có trên production (đến 20261213000001) → kiểm tra bản code mới chạy được với schema production hiện tại.
[ "${E2E_PREMIGRATION:-0}" = 1 ] && MIGS=$(echo "$MIGS" | grep -vE "/(2026121300000[2-7]|202612140000)")
for f in $MIGS; do $P -d $DB -f "$f" >/dev/null; done
$P -d $DB -f supabase/tests/e2e/seed.sql >/dev/null
# Negative control (E2E_NEGATIVE=authz): cố ý cấp quyền quản lý cho người chỉ xem/khoa/không quyền → bộ E2E PHẢI đỏ.
if [ "${E2E_NEGATIVE:-}" = authz ]; then $P -d $DB -c "insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r, public.permissions p where r.code in ('E2E_VIEWER','E2E_DEPT') and p.code='bhyt_review.manage' on conflict do nothing; insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-0000000000b3',id from public.roles where code='E2E_MANAGER';" >/dev/null; fi
$P -d $DB -c "grant select,insert,update,delete on all tables in schema public to service_role" >/dev/null
jwt(){ node -e 'const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");const h=b({alg:"HS256",typ:"JWT"}),p=b({role:process.argv[1],iss:"e2e",exp:4102444800});console.log(h+"."+p+"."+c.createHmac("sha256",process.env.S).update(h+"."+p).digest("base64url"))' "$1"; }
export S="$SECRET"; ANON=$(jwt anon); SERVICE=$(jwt service_role)
cat > "$W/users.json" <<U
[{"id":"00000000-0000-0000-0000-0000000000b1","email":"manager@e2e.local","password":"E2e-pass-1"},{"id":"00000000-0000-0000-0000-0000000000b2","email":"viewer@e2e.local","password":"E2e-pass-1"},{"id":"00000000-0000-0000-0000-0000000000b3","email":"nobody@e2e.local","password":"E2e-pass-1"},{"id":"00000000-0000-0000-0000-0000000000b4","email":"dept@e2e.local","password":"E2e-pass-1"},{"id":"00000000-0000-0000-0000-0000000000b5","email":"other@e2e.local","password":"E2e-pass-1"}]
U
cat > "$W/pgrst.conf" <<C
db-uri = "postgres://$PGUSER@/$DB?host=$PGHOST&port=$PGPORT"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = 54398
server-host = "127.0.0.1"
C
"$PGRST_BIN" "$W/pgrst.conf" >"$W/pgrst.log" 2>&1 & PIDS="$PIDS $!"
JWT_SECRET="$SECRET" AUTH_USERS="$W/users.json" AUTH_PORT=54399 node supabase/tests/e2e/auth-stub.mjs >"$W/auth.log" 2>&1 & PIDS="$PIDS $!"
# Supabase-js gọi <URL>/auth/v1 và <URL>/rest/v1: dùng proxy nhỏ gộp hai cổng.
node supabase/tests/e2e/gateway.mjs >"$W/gw.log" 2>&1 & PIDS="$PIDS $!"
sleep 2
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54397 NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON" SUPABASE_SERVICE_ROLE_KEY="$SERVICE"
[ "${E2E_SKIP_BUILD:-0}" = 1 ] || npm run build >"$W/build.log" 2>&1 || { tail -20 "$W/build.log"; exit 1; }
npx next start -p 3112 >"$W/next.log" 2>&1 & PIDS="$PIDS $!"
for i in $(seq 1 30); do curl -s -o /dev/null localhost:3112/login && break; sleep 1; done
E2E_BASE=http://localhost:3112 E2E_DB="$DB" E2E_PGHOST="$PGHOST" E2E_PGPORT="$PGPORT" node supabase/tests/e2e/bhyt-e2e.cjs || { rc=$?; echo "--- pgrst.log"; tail -5 "$W/pgrst.log"; echo "--- next.log"; tail -8 "$W/next.log"; exit $rc; }
