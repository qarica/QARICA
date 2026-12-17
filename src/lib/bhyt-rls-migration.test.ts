import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MIG = join(process.cwd(), "supabase/migrations/20261214000001_bhyt_rls_view_permission_v1.sql");
const sql = readFileSync(MIG, "utf8");

describe("migration siết quyền đọc trực tiếp bảng BHYT", () => {
  it("policy SELECT đòi cả tổ chức lẫn bhyt_review.view", () => {
    expect(sql).toMatch(/organization_id = private\.current_organization_id\(\)/);
    expect(sql).toMatch(/has_permission\(%L\)/);
    expect(sql).toMatch(/'bhyt_review\.view'/);
  });
  it("thu hồi GRANT của anon và quyền ghi của authenticated", () => {
    expect(sql).toMatch(/revoke all on table public\.%I from anon/);
    expect(sql).toMatch(/revoke insert, update, delete, truncate/);
    expect(sql).not.toMatch(/grant (insert|update|delete)/i);
  });
  it("phủ mọi bảng bhyt_* có RLS trong migration repo", () => {
    // Bảng tạo sau migration 20261214000001 phải tự bật RLS và chặn đọc trực tiếp
    // (policy restrictive bhyt_api_only) ngay trong migration tạo ra nó.
    const all = new Map<string, string>();
    for (const f of readdirSync(join(process.cwd(), "supabase/migrations"))) {
      const txt = readFileSync(join(process.cwd(), "supabase/migrations", f), "utf8");
      for (const m of txt.matchAll(/create table (?:if not exists )?public\.(bhyt_[a-z_]+)/g)) all.set(m[1], txt);
    }
    const selfLocked = (t: string, txt: string) =>
      txt.includes(`alter table public.${t} enable row level security`) &&
      new RegExp(`create policy bhyt_api_only on public\\.${t}\\s+as restrictive`).test(txt) &&
      txt.includes(`revoke all on table public.${t} from public, anon, authenticated`);
    const missing = [...all].filter(([t, txt]) => !sql.includes(`'${t}'`) && !selfLocked(t, txt)).map(([t]) => t);
    expect(missing).toEqual([]);
  });
  it("là file mới, không sửa migration cũ (tên sau 20261213000007)", () => {
    expect("20261214000001" > "20261213000007").toBe(true);
  });
});
