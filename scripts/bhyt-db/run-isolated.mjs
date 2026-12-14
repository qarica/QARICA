// Copy to a temporary directory with @electric-sql/pglite installed and run from the repo root.
// Uses only in-memory databases. The mock permission function deliberately permits SELECT
// so that the restrictive policy is exercised even when the caller has view permission.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const bootstrap = `
create role anon;create role authenticated;create role service_role bypassrls;
create schema auth; create schema private;
create table auth.users(id uuid primary key,email text);
create table profiles(user_id uuid primary key,organization_id uuid);
create table organizations(id uuid primary key,name text);
create table departments(id uuid primary key,organization_id uuid,name text,is_active boolean default true); grant update on departments to service_role;
create table practitioner_credentials(id uuid primary key);
create table technique_catalog_items(id uuid primary key);
create table permissions(id uuid primary key default gen_random_uuid(),code text unique,name text,description text,module text,is_active boolean);
create table roles(id uuid primary key,code text);
create table role_permissions(role_id uuid, permission_id uuid,unique(role_id,permission_id));
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
create function private.current_organization_id() returns uuid language sql security definer as $$select organization_id from profiles where user_id=auth.uid()$$;
create function public.has_permission(text) returns boolean language sql as $$select true$$;
grant usage on schema private,auth to authenticated,service_role;
grant select on profiles,departments,organizations to service_role,authenticated;
`;
const dir = "supabase/migrations";
const migrations = readdirSync(dir).filter(file => file.includes("bhyt") && file.endsWith(".sql")).sort();
assert(migrations.length > 0);
const db = new PGlite();
let backup;
try {
  await db.exec(bootstrap);
  for (let pass = 0; pass < 2; pass++) {
    for (const file of migrations) {
      await db.exec(readFileSync(`${dir}/${file}`, "utf8"));
    }
  }
  backup = await db.dumpDataDir();
} finally {
  await db.close();
}
const restored = new PGlite({ loadDataDir: backup });
try {
  const script = readFileSync("scripts/bhyt-db/two-org-security.sql", "utf8").replace(/^\\set.*$/m, "");
  const results = await restored.exec(script);
  const checks = results.flatMap(result => result.rows).filter(row => row.name && row.case);
  assert(checks.length >= 29);
  for (const row of checks) assert.equal(row.case, "PASS", row.name);
  console.log(`${migrations.length} migrations applied twice, restored snapshot, ${checks.length} assertions passed`);
} finally {
  await restored.close();
}
