import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Kiểm tra TĨNH (đọc mã nguồn) ranh giới bảo mật của mọi route /api/bhyt-review/**:
// (a) xác thực + quyền, (b) view cho đọc / manage cho ghi, (c) mọi truy cập bảng bhyt_* đều khoá theo tổ chức của người gọi,
// (d) không tin organization_id từ request, không đụng Storage. Xem docs/bhyt/security-migration-audit.md.
const ROOT = path.join(process.cwd(), "src/app/api/bhyt-review");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === "route.ts" ? [path.join(d, e.name)] : []));
const files = walk(ROOT).map((f) => path.relative(ROOT, f).split(path.sep).join("/")).sort();
const src = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");
// Bộ máy rà soát dùng chung (gọi từ import và check-case) truy vấn bảng bhyt_* thay cho route: kiểm cùng các luật cô lập tổ chức.
const tenantSources: [string, string][] = [...files.map((f) => [f, src(f)] as [string, string]), ["lib/bhyt-review-evaluate.ts", fs.readFileSync(path.join(process.cwd(), "src/lib/bhyt-review-evaluate.ts"), "utf8")]];

type Perm = "bhyt_review.view" | "bhyt_review.manage" | "bhyt_review.respond";
// Bảng quyền kỳ vọng cho từng handler. GET = view; POST/PUT/PATCH/DELETE = manage (riêng respond: khoa tự trả lời, đã giới hạn theo phạm vi khoa).
const EXPECTED: Record<string, Record<string, Perm>> = {
  "[id]/respond/route.ts": { PATCH: "bhyt_review.respond" },
  "[id]/route.ts": { PATCH: "bhyt_review.manage" },
  "batches/route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage", PATCH: "bhyt_review.manage", DELETE: "bhyt_review.manage" },
  "bulk/route.ts": { POST: "bhyt_review.manage" },
  "check-case/route.ts": { GET: "bhyt_review.view" },
  "dashboard/route.ts": { GET: "bhyt_review.view" },
  "drugs/route.ts": { GET: "bhyt_review.view" },
  "gaps/route.ts": { GET: "bhyt_review.view" },
  "department-codes/route.ts": { GET: "bhyt_review.view", PUT: "bhyt_review.manage" },
  "explain-file/route.ts": { GET: "bhyt_review.view" },
  "explain-templates/route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage", DELETE: "bhyt_review.manage" },
  "export/route.ts": { GET: "bhyt_review.view" },
  "import/route.ts": { POST: "bhyt_review.manage" },
  "limits/route.ts": { GET: "bhyt_review.view", PUT: "bhyt_review.manage" },
  "lookup/route.ts": { GET: "bhyt_review.view" },
  "topics/route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage" },
  "reference/route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage", PUT: "bhyt_review.manage", DELETE: "bhyt_review.manage" },
  "refund/route.ts": { POST: "bhyt_review.manage" },
  "report/route.ts": { GET: "bhyt_review.view" },
  "route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage" },
  "rule-settings/route.ts": { GET: "bhyt_review.view", PUT: "bhyt_review.manage" },
  "rules/import/route.ts": { POST: "bhyt_review.manage" },
  "rules/route.ts": { GET: "bhyt_review.view", PUT: "bhyt_review.manage" },
  "staff-registrations/route.ts": { GET: "bhyt_review.view", PUT: "bhyt_review.manage" },
  "vtyt-catalog/route.ts": { GET: "bhyt_review.view", POST: "bhyt_review.manage", DELETE: "bhyt_review.manage" },
};

function handlers(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /export (?:async )?function (\w+)\b[\s\S]*?(?=\nexport (?:async )?function|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out[m[1]] = m[0];
  return out;
}

describe("BHYT API: authentication + permission boundary", () => {
  it("every route.ts under api/bhyt-review is covered by the expectation table (new route => update this test)", () => {
    expect(files).toEqual(Object.keys(EXPECTED).sort());
  });

  for (const rel of Object.keys(EXPECTED)) {
    it(`${rel}: each handler authenticates through bhytApiContext with the right permission as its first statement`, () => {
      const hs = handlers(src(rel));
      expect(Object.keys(hs).sort()).toEqual(Object.keys(EXPECTED[rel]).sort());
      for (const [method, perm] of Object.entries(EXPECTED[rel])) {
        let body = hs[method];
        // import/route.ts: POST bọc handlePost (try/catch + đo thời gian); quyền nằm trong handlePost.
        if (rel === "import/route.ts") body = src(rel).slice(src(rel).indexOf("async function handlePost"));
        // Đúng quyền, đứng đầu handler, và trả về response khi không ok (401/403) trước mọi truy cập dữ liệu.
        const first = body.slice(body.indexOf("{", body.indexOf(")")));
        expect(first, `${rel} ${method}`).toMatch(new RegExp(`^\\{[\\s\\S]{0,600}?await bhytApiContext\\("${perm.replace(".", "\\.")}"\\);\\s*\\n\\s*if \\(!ctx\\.ok\\) return ctx\\.response;`));
        const gate = body.indexOf("if (!ctx.ok) return ctx.response;");
        const firstData = body.search(/ctx\.admin|createAdminClient|request\.(json|formData)/);
        expect(gate).toBeGreaterThan(-1);
        if (firstData >= 0) expect(gate).toBeLessThan(firstData);
        // Một handler chỉ dùng đúng MỘT quyền.
        expect((body.match(/bhytApiContext\(/g) ?? []).length).toBe(1);
      }
    });
  }

  it("reads (GET) never use manage and writes never use view", () => {
    for (const rel of Object.keys(EXPECTED)) {
      for (const [method, perm] of Object.entries(EXPECTED[rel])) {
        if (method === "GET") expect(perm).toBe("bhyt_review.view");
        else expect(perm).not.toBe("bhyt_review.view");
      }
    }
  });

  it("shared helper: bhytApiContext authenticates via requireApiPermission and derives org from the caller profile", () => {
    const s = fs.readFileSync(path.join(process.cwd(), "src/lib/bhyt-review-server.ts"), "utf8");
    expect(s).toContain("await requireApiPermission(permission)");
    expect(s).toContain("if (!auth.ok) return { ok: false as const, response: auth.response }");
    expect(s).toContain("callerOrganizationId(admin, auth.user.id)");
    expect(s).toContain("Tài khoản chưa gắn tổ chức");
    // phạm vi khoa thất bại => phạm vi hẹp nhất (không thấy ca nào)
    expect(s).toContain("scope: BhytScope = { all: false, departmentIds: [] }");
    const api = fs.readFileSync(path.join(process.cwd(), "src/lib/api-auth.ts"), "utf8");
    expect(api).toMatch(/from\("profiles"\)\.select\("organization_id"\)\.eq\("user_id", userId\)/);
  });
});

describe("BHYT API: tenant (organization) isolation", () => {
  it("no route takes an organization id from the request body, query or form", () => {
    for (const [rel, s] of tenantSources) {
      expect(s, rel).not.toMatch(/body\.(organization_id|organizationId|org_id|org)\b/);
      expect(s, rel).not.toMatch(/(?:searchParams|sp|url\.searchParams|form|formData)\.get\(\s*["'](organization_id|organizationId|org_id|org)["']/);
      expect(s, rel).not.toMatch(/param\(\s*["'](organization_id|organizationId|org_id|org)["']/);
      // org chỉ được lấy từ ctx (đã xác thực), không gán từ nơi khác
      for (const m of s.matchAll(/\b(?:const|let)\s+org\s*=\s*([^;\n]+)/g)) expect(m[1].trim(), rel).toBe("ctx.organizationId");
      for (const m of s.matchAll(/organization_id:\s*([^,}\s)]+)/g)) if (m[1] !== "string;") expect(["ctx.organizationId", "org", "organizationId"], `${rel}: ${m[0]}`).toContain(m[1]);
    }
  });

  it("every query on a bhyt_* table (and tenant tables it joins) is filtered by the caller's organization", () => {
    // Ngoại lệ có chủ đích: thăm dò sự tồn tại của cột (.limit(1), chỉ đọc error, không dùng dữ liệu).
    const probe = /\.select\("[\w,]+"\)\.limit\(1\)\)?\.error|\.select\("[\w,]+"\)\.limit\(1\);?$/;
    const tenant = /\.from\(\s*(?:"(bhyt_\w+|technique_source_records|technique_department_approvals|technique_catalog_items|departments|practitioner_credentials|department_user_roles)"|(\w+))\s*\)/g;
    let checked = 0;
    for (const [rel, s] of tenantSources) {
      let m: RegExpExecArray | null;
      tenant.lastIndex = 0;
      while ((m = tenant.exec(s))) {
        const table = m[1] ?? m[2];
        if (m[2] && !["t"].includes(m[2])) continue;
        const window = s.slice(m.index, m.index + 700);
        const lead = s.slice(Math.max(0, m.index - 40), m.index);
        const stmt = (/(applyFilters|applyFindingFilters)\(ctx\.admin$/.test(lead) ? lead : "") + window.split(/;\s*\n|;\s*(?=(?:const|let|if|return|await|for|try|\}))/)[0];
        if (probe.test(stmt.replace(/\s+/g, " ")) || /\.limit\(1\)\)\.error/.test(stmt)) continue;
        if (table === "department_user_roles") { expect(stmt, `${rel}: ${table}`).toMatch(/user_id/); continue; }
        checked++;
        expect(stmt, `${rel}: ${table} thiếu bộ lọc tổ chức`).toMatch(/organization_id|organizationId|applyFilters\(|applyFindingFilters\(|insert\(|upsert\(/);
        // ghi (update/delete) bắt buộc có eq organization_id, không chỉ insert
        if (/\.(update|delete)\(/.test(stmt)) expect(stmt, `${rel}: ${table} update/delete thiếu eq tổ chức`).toMatch(/\.eq\("organization_id",\s*(ctx\.organizationId|org)\)/);
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it("inserts into bhyt_* tables stamp organization_id from the context", () => {
    for (const rel of ["batches/route.ts", "route.ts", "limits/route.ts", "reference/route.ts", "vtyt-catalog/route.ts", "staff-registrations/route.ts", "department-codes/route.ts"]) {
      expect(src(rel), rel).toMatch(/organization_id:\s*(ctx\.organizationId|org)\b/);
    }
  });

  it("replaces manual and workbook rules only through the organization-scoped RPC", () => {
    for (const rel of ["rules/import/route.ts", "rules/route.ts"]) {
      expect(src(rel)).toContain('rpc("bhyt_replace_rules"');
      expect(src(rel)).toContain("p_organization_id: ctx.organizationId, p_actor: ctx.user.id");
      expect(src(rel)).not.toMatch(/\.(insert|delete)\(/);
    }
  });

  it("finding queries go through applyFindingFilters which pins organization_id first", () => {
    const lib = fs.readFileSync(path.join(process.cwd(), "src/lib/bhyt-review.ts"), "utf8");
    expect(lib).toMatch(/export function applyFindingFilters\(qb: any, organizationId: string[\s\S]{0,400}?qb = qb\.eq\("organization_id", organizationId\);/);
    for (const rel of ["export/route.ts", "explain-file/route.ts", "report/route.ts", "lookup/route.ts", "bulk/route.ts"]) expect(src(rel), rel).toContain("applyFindingFilters(");
    expect(src("route.ts")).toContain("applyFindingFilters(");
  });

  it("by-id mutations of findings/batches re-check organization and (for batch delete) require whole-hospital scope + typed confirmation", () => {
    for (const rel of ["[id]/route.ts", "[id]/respond/route.ts"]) {
      const s = src(rel);
      expect(s).toMatch(/\.eq\("id", id\)\.eq\("organization_id", ctx\.organizationId\)\.maybeSingle\(\)/);
      expect(s).toMatch(/\.update\([\s\S]*?\.eq\("id", id\)\.eq\("organization_id", ctx\.organizationId\)/);
    }
    const b = handlers(src("batches/route.ts"));
    expect(b.DELETE).toContain("if (!ctx.scope.all) return NextResponse.json");
    expect(b.DELETE).toContain('.eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle()');
    expect(b.DELETE).toContain('.delete().eq("id", id).eq("organization_id", ctx.organizationId)');
    expect(b.DELETE).toContain("clean(b.confirm)");
    expect(b.PATCH).toMatch(/\.update\(\{ rows_checked: rows \}\)\.eq\("id", id\)\.eq\("organization_id", ctx\.organizationId\)/);
    // import chỉ nhận batch_id thuộc tổ chức của người gọi
    expect(src("import/route.ts")).toMatch(/from\("bhyt_import_batches"\)\.select\("id(?:,kind)?"\)\.eq\("id", batchId\)\.eq\("organization_id", ctx\.organizationId\)/);
  });

  it("respond route enforces department scope + sent_at in addition to org; bulk uses scope-aware filters", () => {
    const s = src("[id]/respond/route.ts");
    expect(s).toContain("!!current.sent_at && !!current.department_id");
    expect(s).toContain("ctx.scope.departmentIds.includes(current.department_id)");
    expect(s).toContain('.eq("department_id", current.department_id).eq("sent_at", current.sent_at)');
    expect(s).toContain('.eq("updated_at", current.updated_at)');
    expect(src("bulk/route.ts")).toContain('rpc("bhyt_bulk_apply"');
    expect(src("bulk/route.ts")).toContain("p_organization_id: ctx.organizationId, p_actor: ctx.user.id");
    expect(src("bulk/route.ts")).toContain('from("departments").select("id,name").eq("id", deptId).eq("organization_id", ctx.organizationId)');
  });

  it("no BHYT route touches Supabase Storage or builds its own service-role client", () => {
    for (const [rel, s] of tenantSources) {
      expect(s, rel).not.toMatch(/\.storage\b/);
      expect(s, rel).not.toMatch(/createAdminClient|createClient\(/);
    }
  });

  it("every write handler records an audit entry", () => {
    for (const [rel, m] of Object.entries(EXPECTED)) {
      for (const method of Object.keys(m)) {
        if (method === "GET") continue;
        if (rel === "import/route.ts") continue; // ghi hàng loạt phát hiện: dấu vết nằm ở dòng lô + created_by
        if (rel === "batches/route.ts" && method === "PATCH") continue; // chỉ ghi số dòng đã kiểm/báo cáo chạy do máy chủ dựng
        expect(handlers(src(rel))[method], `${rel} ${method}`).toContain("bhytAudit(");
      }
    }
  });
});
