import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { POST as refund } from "../app/api/bhyt-review/refund/route";

// Chạy thử nạp file chốt BHXH và quy tiền theo đối tượng qua đúng mã máy chủ (quyền, phạm vi, truy vấn Supabase) trên một CSDL giả trong bộ nhớ.
// Không có mạng, không có khóa thật, không đụng CSDL thật.
const stub = vi.hoisted(() => ({ admin: vi.fn(), client: vi.fn(), context: vi.fn() }));
vi.mock("@/lib/bhyt-review", () => import("./bhyt-review"));
vi.mock("@/lib/bhyt-review-server", () => import("./bhyt-review-server"));
vi.mock("@/lib/bhyt-scope", () => import("./bhyt-scope"));
vi.mock("@/lib/bhyt-async", () => import("./bhyt-async"));
vi.mock("@/lib/bhyt-line-groups", () => import("./bhyt-line-groups"));
vi.mock("@/lib/bhyt-refund", () => import("./bhyt-refund"));
vi.mock("@/lib/bhyt-refund-final", () => import("./bhyt-refund-final"));
vi.mock("@/lib/api-auth", () => import("./api-auth"));
vi.mock("@/lib/supabase/server", () => ({ createClient: stub.client }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: stub.admin }));
vi.mock("@/lib/request-context", () => ({ loadRequestContext: stub.context }));

const org = "organization-A";
const BATCH = "11111111-1111-4111-8111-111111111111";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const user = { organizationId: org, primaryDepartmentId: "dept-A", scopeTypes: ["HOSPITAL"], permissions: ["bhyt_review.view", "bhyt_review.manage"] };
type Row = Record<string, unknown>;
let db: { batches: Row[]; findings: Row[]; audits: Row[] };
let preMigration: boolean;
const REFUND_COLS = ["refund_decision", "refund_decided_by", "refund_decided_at", "line_amount", "refund_approved_at", "refund_approved_by", "refund_approved_amount", "refund_approved_lines"];

// PostgREST tối giản: eq / neq / is / in, order, offset+limit, PATCH trả bản ghi, POST.
function matches(row: Row, q: URLSearchParams) {
  for (const [key, raw] of q) {
    if (["select", "order", "offset", "limit"].includes(key)) continue;
    const dot = raw.indexOf(".");
    const op = raw.slice(0, dot), v = raw.slice(dot + 1);
    const cell = row[key] ?? null;
    if (op === "eq") { if (String(cell) !== v) return false; }
    else if (op === "neq") { if (String(cell) === v) return false; }
    else if (op === "is") { if (v === "null" ? cell !== null : String(cell) !== v) return false; }
    else if (op === "in") { if (!v.slice(1, -1).split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(cell))) return false; }
    else throw new Error(`Bộ lọc chưa hỗ trợ: ${key}=${raw}`);
  }
  return true;
}
const transport: typeof fetch = async (url, options) => {
  const u = new URL(String(url));
  const table = u.pathname.split("/").pop()!;
  const q = u.searchParams;
  const send = (v: unknown) => Response.json(v);
  if (table === "profiles") return send([{ organization_id: org }]);
  if (table === "department_user_roles") return send([]);
  if (table === "departments") return send([{ id: "dept-A", name: "Khoa Nội" }, { id: "dept-B", name: "Khoa Ngoại" }].filter((d) => matches({ ...d, organization_id: org }, q)));
  if (table === "practitioner_credentials") return send([{ id: "prac-1", full_name: "BS Một" }].filter((d) => matches({ ...d, organization_id: org }, q)));
  if (table === "audit_logs") { db.audits.push(JSON.parse(String(options?.body))); return send([]); }
  const rows = table === "bhyt_import_batches" ? db.batches : table === "bhyt_review_findings" ? db.findings : null;
  if (!rows) throw new Error(`Bảng lạ: ${table}`);
  const select = q.get("select") ?? "*";
  const body = options?.body ? JSON.parse(String(options.body)) : {};
  if (preMigration && REFUND_COLS.some((c) => select.includes(c) || c in body)) return Response.json({ message: "column does not exist" }, { status: 400 });
  if (q.get("organization_id") !== "eq." + org) throw new Error("Thiếu lọc tổ chức");
  let hit = rows.filter((r) => matches(r, q));
  if (options?.method === "PATCH") { hit.forEach((r) => Object.assign(r, body)); return send(hit.map((r) => ({ ...r }))); }
  if (q.get("order")) hit = [...hit].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const offset = Number(q.get("offset") ?? 0), limit = q.get("limit") ? Number(q.get("limit")) : hit.length;
  return send(hit.slice(offset, offset + limit).map((r) => ({ ...r })));
};

const post = async (body: Row) => { const r = await refund(new Request("https://example.invalid", { method: "POST", body: JSON.stringify({ batch_id: BATCH, ...body }) })); return { status: r.status, json: await r.json() }; };
const finding = (n: number, sheetRow: number, caseRef: string, item: string, amount: number, rule: string): Row => ({
  id: id(n), organization_id: org, batch_id: BATCH, line_id: `R0.${sheetRow}-f${sheetRow}`, case_ref: caseRef, item_code: item, review_date: "2026-09-01",
  source_row_no: sheetRow, refund_decision: null, line_amount: amount, amount_at_risk: amount, rule_code: rule, department_id: n === 4 ? "dept-B" : "dept-A", ordering_staff_code: n === 4 ? "BS02" : "BS01", ordering_practitioner_id: n === 4 ? null : "prac-1", performing_staff_code: n === 3 ? null : "KTV9", performing_practitioner_id: null, status: "OPEN", resolution_note: null, source_file: null, archived_at: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  preMigration = false;
  user.permissions = ["bhyt_review.view", "bhyt_review.manage"]; user.scopeTypes = ["HOSPITAL"];
  db = {
    batches: [{ id: BATCH, organization_id: org, kind: "QUARTERLY", label: "Quý 3", source_file: "q3.xlsx", refund_approved_at: null, refund_approved_by: null, refund_approved_amount: null, refund_approved_lines: null }],
    // Dòng 3 (LK001) có 2 lỗi; dòng 4 (LK002) và dòng 5 (LK003) mỗi dòng 1 lỗi. Tiền xuất toán theo dòng: 150.000 / 80.000 / 20.000 (xuất toán một phần).
    findings: [finding(1, 3, "LK001", "18.0001", 150000, "R_A"), finding(2, 3, "LK001", "18.0001", 150000, "R_B"), finding(3, 4, "LK002", "18.0002", 80000, "R_A"), finding(4, 5, "LK003", "18.0003", 20000, "R_C")],
    audits: [],
  };
  stub.client.mockReturnValue({
    auth: { getUser: async () => ({ data: { user: { id: "user-A", email: null } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { is_active: true }, error: null }) }) }) }),
    rpc: async (_: string, args: { p_permission_code: string }) => ({ data: user.permissions.includes(args.p_permission_code) }),
  });
  stub.context.mockResolvedValue({ user });
  stub.admin.mockReturnValue(createClient("https://example.invalid", "local-test", { global: { fetch: transport }, auth: { persistSession: false } }));
});

describe("nạp file chốt BHXH", () => {
  it("xem trước không ghi; ghi: dòng còn trong file = Đồng ý (tiền theo file), dòng không còn = Không đồng ý, dòng lạ liệt kê", async () => {
    const lines = [
      { case_ref: "lk001", item_code: "18.0001", dates: ["2026-09-01"], refused_amount: 100000 }, // dòng 3, xuất toán một phần
      { case_ref: "LK003", item_code: "18.0003", dates: [], refused_amount: null },               // dòng 5, file không có tiền → giữ 20.000
      { case_ref: "LK999", item_code: "18.0009", dates: ["2026-09-02"], refused_amount: 5000 },   // BHXH bắt thêm, không có trong lô
    ];
    let r = await post({ action: "APPLY_FINAL", lines });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ dry: true, agree_lines: 2, disagree_lines: 1, unmatched_count: 1, amount_from_file_lines: 1, amount_changed_lines: 1, summary: { agree_amount: 120000, disagree_lines: 1, undecided_lines: 0 } });
    expect(db.findings.every((f) => f.refund_decision === null)).toBe(true);
    expect(db.audits).toHaveLength(0);

    r = await post({ action: "APPLY_FINAL", lines, dry: false });
    expect(r.status).toBe(200);
    expect(r.json.unmatched).toEqual([lines[2]]);
    expect(db.findings.map((f) => [f.refund_decision, f.line_amount])).toEqual([["AGREE", 100000], ["AGREE", 100000], ["DISAGREE", 80000], ["AGREE", 20000]]);
    expect(db.audits).toHaveLength(1);
    expect(JSON.stringify(db.audits[0])).toContain("150000"); // tiền cũ giữ trong nhật ký để khôi phục

    // Duyệt lô chốt đúng tiền theo file chốt.
    r = await post({ action: "APPROVE" });
    expect(db.batches[0]).toMatchObject({ refund_approved_amount: 120000, refund_approved_lines: 2 });
    // Lô đã duyệt thì không nạp file chốt được nữa.
    expect((await post({ action: "APPLY_FINAL", lines, dry: false })).status).toBe(409);
  });

  it("không dòng nào khớp thì không ghi; file rỗng báo lỗi; lô chỉ xem lỗi bị chặn", async () => {
    expect((await post({ action: "APPLY_FINAL", lines: [{ case_ref: "X", item_code: "Y", dates: [], refused_amount: null }], dry: false })).status).toBe(400);
    expect((await post({ action: "APPLY_FINAL", lines: [] })).status).toBe(400);
    expect(db.findings.every((f) => f.refund_decision === null)).toBe(true);
    db.batches[0].kind = "SELF_CHECK";
    expect((await post({ action: "APPLY_FINAL", lines: [{ case_ref: "LK001", item_code: "18.0001", dates: [], refused_amount: null }] })).status).toBe(409);
  });

  it("quy tiền xuất toán theo khoa, bác sĩ chỉ định, người thực hiện (mỗi dòng file tính một lần)", async () => {
    await post({ action: "APPLY_FINAL", lines: [{ case_ref: "LK001", item_code: "18.0001", dates: [], refused_amount: null }, { case_ref: "LK002", item_code: "18.0002", dates: [], refused_amount: null }, { case_ref: "LK003", item_code: "18.0003", dates: [], refused_amount: null }], dry: false });
    const r = await post({ action: "OWNERS" });
    expect(r.status).toBe(200);
    expect(r.json.owners.department.map((o: any) => [o.key, o.lines, o.amount])).toEqual([["dept-A", 2, 230000], ["dept-B", 1, 20000]]);
    expect(r.json.departments).toEqual({ "dept-A": "Khoa Nội", "dept-B": "Khoa Ngoại" });
    expect(r.json.owners.ordering.map((o: any) => [o.code, o.practitioner_id, o.amount])).toEqual([["BS01", "prac-1", 230000], ["BS02", null, 20000]]);
    expect(r.json.people).toEqual({ "prac-1": "BS Một" });
    expect(r.json.owners.performing.map((o: any) => [o.key, o.lines, o.amount])).toEqual([["ktv9", 2, 170000], [null, 1, 80000]]);
  });
});
