import { describe, expect, it, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

// Bộ giả lập PostgREST: ghi lại mỗi lượt gọi (bảng + đợt) để kiểm tra số đợt nối đuôi, trả dữ liệu theo bảng.
let stage = 0; let calls: { table: string; stage: number; select: string }[] = [];
let tables: Record<string, any> = {};
function builder(table: string) {
  const st = { table, select: "", range: [0, 999] as number[], single: false };
  const run = () => {
    calls.push({ table, stage, select: st.select });
    const d = tables[table];
    const data = typeof d === "function" ? d(st) : d;
    if (st.single) return { data: Array.isArray(data) ? data[0] ?? null : data, error: null, count: null };
    const rows = Array.isArray(data) ? data.slice(st.range[0], st.range[1] + 1) : data;
    return { data: rows, error: null, count: Array.isArray(data) ? data.length : 0 };
  };
  const b: any = {
    select: (s: string) => { st.select = s; return b; },
    eq: () => b, in: () => b, not: () => b, order: () => b, limit: () => b,
    range: (f: number, t: number) => { st.range = [f, t]; return b; },
    maybeSingle: () => { st.single = true; return b; },
    then: (res: any, rej: any) => Promise.resolve().then(run).then(res, rej),
  };
  return b;
}
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from: (t: string) => builder(t) }) }));

const user = { id: "u1", permissions: ["criteria.manage"], fullName: "A", email: "", jobTitle: "", roleNames: [] } as any;
const item = (i: number) => ({ id: `ci${i}`, code: `1.1.1-${i}`, title: `Tiêu chí ${i}`, sequence_no: i, item_type: "SUBITEM", maturity_level: 1, standard_code: "1.1.1", standard_name: "TC", part_name: "A", chapter_name: "C1" });

beforeEach(() => { stage = 0; calls = []; tables = {}; });

describe("tải kỳ TCCS ít lượt gọi nối đuôi (anh: load chậm, 25/12)", () => {
  it("danh sách kỳ: một lượt gọi, xếp mới nhất trước, ghi rõ kỳ đã hủy", async () => {
    tables.assessment_rounds = [
      { record_id: "r1", workflow_status: "IN_PROGRESS", start_date: null, records: { record_code: "A-1", title: "Cũ", lifecycle_status: "ACTIVE", created_at: "2026-01-01" } },
      { record_id: "r2", workflow_status: "DRAFT", start_date: null, records: { record_code: "A-2", title: "Mới", lifecycle_status: "CANCELLED", created_at: "2026-12-01" } },
    ];
    const { loadTccsRounds } = await import("./tccs-workspace-data");
    const r = await loadTccsRounds();
    expect(calls.length).toBe(1);
    expect(calls[0].select).toContain("criteria_set_versions!inner(criteria_sets!inner(code))");
    expect(r.map((x) => [x.id, x.cancelled])).toEqual([["r2", true], ["r1", false]]);
  });

  it("một kỳ: tiêu chí đọc theo phiên bản, chỉ giữ tiêu chí trong phạm vi, CAPA lấy kèm mã", async () => {
    tables.records = { id: "rec", record_code: "K-1", title: "Kỳ", lifecycle_status: "ACTIVE", record_type: "ASSESSMENT" };
    tables.assessment_rounds = { id: "round", workflow_status: "IN_PROGRESS", criteria_version_id: "v1", start_date: null, criteria_set_versions: { criteria_sets: { code: "TCCS-01-2026-BYT" } } };
    tables.assessment_round_criteria = [1, 2, 3].map((i) => ({ criteria_item_id: `ci${i}`, applicability_status: "APPLICABLE" }));
    tables.criterion_assessments = [];
    tables.evidence_links = [];
    tables.departments = [];
    tables.record_links = [{ target_record_id: "capa1", metadata: { criteria_item_id: "ci2" }, target: { id: "capa1", record_code: "CAPA-9" } }];
    tables.criteria_items = [1, 2, 3, 4].map(item); // ci4 thuộc phiên bản nhưng không nằm trong phạm vi kỳ
    const { loadTccsRound } = await import("./tccs-workspace-data");
    const r = await loadTccsRound(user, "rec");
    expect(r?.items.map((i) => i.id)).toEqual(["ci1", "ci2", "ci3"]);
    expect(r?.items[1].capaCode).toBe("CAPA-9");
    // Không còn lượt đọc riêng mã bộ, mã CAPA hay tiêu chí theo từng đoạn mã.
    expect(calls.filter((c) => c.table === "criteria_set_versions").length).toBe(0);
    expect(calls.filter((c) => c.table === "records").length).toBe(1);
  });
});

describe("mở menu không chuyển hướng thêm lượt", () => {
  it("/tccs hiện thẳng kỳ đang chạy, địa chỉ đổi sang /tccs/<kỳ> ở trình duyệt", () => {
    const page = readFileSync("src/app/(app)/tccs/workspace-page.tsx", "utf8");
    expect(page).not.toContain("redirect(`/tccs/${live.id}`)");
    expect(readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8")).toContain('window.location.pathname === "/tccs" && round ? `/tccs/${round.id}`');
  });
});
