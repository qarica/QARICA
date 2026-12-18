import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import writeXlsxFile from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";
import { POST as refund } from "../app/api/bhyt-review/refund/route";
import { GET as explainFile } from "../app/api/bhyt-review/explain-file/route";
import { appendExplainColumn, checkAgainstFile, ERRORS_COLUMN_TITLE, REFUND_COLUMN_TITLE, refundFileLines } from "./bhyt-explain-file";

// Chạy thử cả luồng xuất toán qua đúng mã máy chủ (quyền, phạm vi, truy vấn Supabase) trên một CSDL giả trong bộ nhớ.
// Không có mạng, không có khóa thật, không đụng CSDL thật.
const stub = vi.hoisted(() => ({ admin: vi.fn(), client: vi.fn(), context: vi.fn() }));
vi.mock("@/lib/bhyt-review", () => import("./bhyt-review"));
vi.mock("@/lib/bhyt-review-server", () => import("./bhyt-review-server"));
vi.mock("@/lib/bhyt-scope", () => import("./bhyt-scope"));
vi.mock("@/lib/bhyt-async", () => import("./bhyt-async"));
vi.mock("@/lib/bhyt-line-groups", () => import("./bhyt-line-groups"));
vi.mock("@/lib/bhyt-refund", () => import("./bhyt-refund"));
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
let requests: number;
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
  requests++;
  const u = new URL(String(url));
  const table = u.pathname.split("/").pop()!;
  const q = u.searchParams;
  const send = (v: unknown) => Response.json(v);
  if (table === "profiles") return send([{ organization_id: org }]);
  if (table === "department_user_roles") return send([]);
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
  source_row_no: sheetRow, refund_decision: null, line_amount: amount, amount_at_risk: amount, rule_code: rule, status: "OPEN", resolution_note: null, source_file: null, archived_at: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  preMigration = false; requests = 0;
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

describe("luồng xuất toán, chạy thử từ đầu đến cuối", () => {
  it("chọn từng dòng, chọn phần còn lại, duyệt lô, khóa, mở lại, duyệt lại, tải file kèm 2 cột", async () => {
    // 1) Bấm "Đồng ý xuất toán" trên MỘT lỗi của dòng 3 → cả 2 lỗi của dòng đó cùng được chọn.
    let r = await post({ action: "DECIDE", finding_ids: [id(1)], decision: "AGREE" });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ lines: 1, findings: 2, summary: { lines: 3, agree_lines: 1, agree_amount: 150000, undecided_lines: 2 } });
    expect(db.findings.filter((f) => f.refund_decision === "AGREE").map((f) => f.id)).toEqual([id(1), id(2)]);

    // 2) Duyệt khi còn dòng chưa chọn → bị chặn.
    r = await post({ action: "APPROVE" });
    expect(r.status).toBe(409);
    expect(db.batches[0].refund_approved_at).toBeNull();

    // 3) "Không đồng ý cho các dòng chưa chọn": hỏi số dòng trước (không ghi), rồi mới ghi.
    r = await post({ action: "DECIDE_REST", decision: "DISAGREE" });
    expect(r.json).toEqual({ ok: true, dry: true, lines: 2 });
    expect(db.findings.filter((f) => f.refund_decision === null)).toHaveLength(2);
    r = await post({ action: "DECIDE_REST", decision: "DISAGREE", dry: false });
    expect(r.json).toMatchObject({ lines: 2, summary: { undecided_lines: 0, disagree_lines: 2 } });

    // 4) Đổi ý dòng 5 sang Đồng ý, rồi duyệt lô: chốt 150.000 + 20.000.
    r = await post({ action: "DECIDE", finding_ids: [id(4)], decision: "AGREE" });
    expect(r.json.summary).toMatchObject({ agree_lines: 2, agree_amount: 170000, disagree_lines: 1 });
    r = await post({ action: "APPROVE" });
    expect(r.status).toBe(200);
    expect(db.batches[0]).toMatchObject({ refund_approved_amount: 170000, refund_approved_lines: 2, refund_approved_by: "user-A" });
    expect(db.batches[0].refund_approved_at).toBeTruthy();

    // 5) Lô đã duyệt bị khóa: không chọn lại được, không duyệt lần hai.
    expect((await post({ action: "DECIDE", finding_ids: [id(3)], decision: "AGREE" })).status).toBe(409);
    expect((await post({ action: "DECIDE_REST", decision: "AGREE", dry: false })).status).toBe(409);
    expect((await post({ action: "APPROVE" })).status).toBe(409);
    expect(db.findings.find((f) => f.id === id(3))!.refund_decision).toBe("DISAGREE");

    // 6) Mở lại lô → bỏ số đã chốt, giữ lựa chọn; sửa dòng 5 về Không đồng ý rồi duyệt lại: chốt còn 150.000.
    r = await post({ action: "REOPEN" });
    expect(r.status).toBe(200);
    expect(db.batches[0]).toMatchObject({ refund_approved_at: null, refund_approved_amount: null, refund_approved_lines: null });
    expect(db.findings.find((f) => f.id === id(4))!.refund_decision).toBe("AGREE");
    expect((await post({ action: "DECIDE", finding_ids: [id(4)], decision: null })).json.summary.undecided_lines).toBe(1);
    expect((await post({ action: "APPROVE" })).status).toBe(409);
    await post({ action: "DECIDE", finding_ids: [id(4)], decision: "DISAGREE" });
    r = await post({ action: "APPROVE" });
    expect(r.status).toBe(200);
    expect(db.batches[0]).toMatchObject({ refund_approved_amount: 150000, refund_approved_lines: 1 });
    expect((await post({ action: "REOPEN" })).status).toBe(200);
    expect((await post({ action: "REOPEN" })).status).toBe(409);

    // Mỗi thao tác ghi đều có nhật ký.
    expect(db.audits.map((a) => a.action_type)).toEqual([
      "BHYT_REFUND_DECIDE", "BHYT_REFUND_DECIDE_REST", "BHYT_REFUND_DECIDE", "BHYT_REFUND_APPROVE", "BHYT_REFUND_REOPEN",
      "BHYT_REFUND_DECIDE", "BHYT_REFUND_DECIDE", "BHYT_REFUND_APPROVE", "BHYT_REFUND_REOPEN",
    ]);

    // 7) Tải file gốc kèm 2 cột: lấy đúng dữ liệu máy chủ trả cho màn hình, ghi vào đúng file đã nhập.
    const ef = await explainFile(new Request(`https://example.invalid/api/bhyt-review/explain-file?batch_id=${BATCH}`));
    expect(ef.status).toBe(200);
    const { findings } = await ef.json();
    const titles: Record<string, string> = { R_A: "Chỉ định không phù hợp ICD", R_B: "Trùng dịch vụ trong ngày", R_C: "Vượt số lượng" };
    const { lines, unmapped } = refundFileLines(findings, (f) => titles[f.rule_code ?? ""] ?? "");
    expect(unmapped).toBe(0);
    const cell = (value: string | number) => ({ value });
    const src = new Uint8Array(await (writeXlsxFile as any)([{ sheet: "Chỉ định", data: [
      [cell("BHXH nêu: chỉ định không phù hợp")],
      [cell("STT"), cell("MA_LK"), cell("MA_DICH_VU"), cell("THANH_TIEN")],
      [cell(1), cell("LK001"), cell("18.0001"), cell(150000)],
      [cell(2), cell("LK002"), cell("18.0002"), cell(80000)],
      [cell(3), cell("LK003"), cell("18.0003"), cell(50000)],
    ] }]).toBuffer());
    const read = async (buf: Uint8Array) => ((await readXlsxFile(Buffer.from(buf))) as unknown as { data: unknown[][] }[])[0].data;
    const before = await read(src);
    const { matched, mismatched } = checkAgainstFile(lines, [before]);
    expect(mismatched).toHaveLength(0);
    let out = appendExplainColumn(src, [{ name: "Chỉ định", header: 2, notes: new Map(matched.map((l) => [l.row, l.text])) }], ERRORS_COLUMN_TITLE);
    out = appendExplainColumn(out, [{ name: "Chỉ định", header: 2, notes: new Map(matched.map((l) => [l.row, l.decision])) }], REFUND_COLUMN_TITLE);
    const after = await read(out);
    expect(after.length).toBe(before.length);
    after.forEach((row, i) => expect(row.slice(0, 4)).toEqual(before[i].slice(0, 4)));
    expect(after.map((row) => [row[4] ?? null, row[5] ?? null])).toEqual([
      [null, null],
      ["Lỗi QARICA bắt", "Xuất toán"],
      ["1) Chỉ định không phù hợp ICD; 2) Trùng dịch vụ trong ngày", "Đồng ý xuất toán"],
      ["Chỉ định không phù hợp ICD", "Không đồng ý xuất toán"],
      ["Vượt số lượng", "Không đồng ý xuất toán"],
    ]);
  });

  it("người không có quyền quản lý không chọn hay duyệt được", async () => {
    user.permissions = ["bhyt_review.view", "bhyt_review.respond"]; user.scopeTypes = ["DEPARTMENT"];
    expect((await post({ action: "DECIDE", finding_ids: [id(1)], decision: "AGREE" })).status).toBe(403);
    expect((await post({ action: "APPROVE" })).status).toBe(403);
    expect(db.findings.every((f) => f.refund_decision === null)).toBe(true);
  });

  it("lô kiểm tra trước / tự rà không có xuất toán", async () => {
    db.batches[0].kind = "PRE_NOTICE";
    expect((await post({ action: "DECIDE", finding_ids: [id(1)], decision: "AGREE" })).status).toBe(409);
    db.batches[0].kind = "SELF_CHECK";
    expect((await post({ action: "APPROVE" })).status).toBe(409);
  });

  it("lô của tổ chức khác hoặc lỗi không thuộc lô thì không ghi", async () => {
    db.batches[0].organization_id = "organization-B";
    expect((await post({ action: "APPROVE" })).status).toBe(404);
    db.batches[0].organization_id = org;
    expect((await post({ action: "DECIDE", finding_ids: [id(99)], decision: "AGREE" })).status).toBe(400);
    expect(db.audits).toHaveLength(0);
  });

  it("CSDL chưa cập nhật: báo rõ, không làm hỏng màn hình tải file", async () => {
    preMigration = true;
    const r = await post({ action: "DECIDE", finding_ids: [id(1)], decision: "AGREE" });
    expect(r.status).toBe(503);
    expect(r.json.error).toContain("cập nhật cơ sở dữ liệu");
    const ef = await explainFile(new Request(`https://example.invalid/api/bhyt-review/explain-file?batch_id=${BATCH}`));
    expect(ef.status).toBe(200);
  });

  // 6.000 bản ghi qua PostgREST giả trong bộ nhớ: máy CI chạy chậm hơn mặc định 5 giây của vitest, nên đặt hạn riêng.
  it("lô lớn (6.000 lỗi / 3.000 dòng): đọc theo trang, ghi theo từng phần, không gọi CSDL theo từng dòng", async () => {
    db.findings = Array.from({ length: 6000 }, (_, i) => finding(i + 1, 3 + Math.floor(i / 2), `LK${Math.floor(i / 2)}`, "18.0001", 10000, i % 2 ? "R_B" : "R_A"));
    let r = await post({ action: "DECIDE_REST", decision: "AGREE", dry: false });
    expect(r.json.lines).toBe(3000);
    r = await post({ action: "APPROVE" });
    expect(r.json.summary).toMatchObject({ agree_lines: 3000, agree_amount: 30000000 });
    // 6 trang đọc mỗi thao tác + 30 lượt ghi (200 lỗi/lượt) + lô, nhật ký: không phải 6.000 lượt.
    expect(requests).toBeLessThan(60);
  }, 30_000);
});
