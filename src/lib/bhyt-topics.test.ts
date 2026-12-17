import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chunkRows, redactIdentifiers } from "./bhyt-file-read";
import { intervalRuleCode, runIntervalChecks } from "./bhyt-interval-rules";
import { parseReviewLines } from "./bhyt-review-engine";
import { mergeTopic, parseCostCodes, parseIntervalDays, parseTopicSheets, topicKey } from "./bhyt-topics";

const header = ["Mã chuyên đề", "Nhóm chuyên đề", "Tên chuyên đề", "Mã chi phí", "Quy tắc giám định", "Cơ sở pháp lý"];

describe("thư viện chuyên đề", () => {
  it("trích mã chi phí và số ngày", () => {
    expect(parseCostCodes("'24.0001.1714'\t24.0002.1715, 40.156")).toEqual(["24.0001.1714", "24.0002.1715", "40.156"]);
    expect(parseIntervalDays("Thực hiện < 90 ngày")).toBe(90);
    expect(parseIntervalDays("3 tháng/lần")).toBe(90);
    expect(parseIntervalDays("không có")).toBeNull();
  });
  it("đọc sheet chuyên đề, gộp trùng theo tên", () => {
    const rows = [["ghi chú"], header, ["XN.KC.0006", "Xét nghiệm", "HbA1c lặp", "24.0001.1714", "Lặp < 90 ngày", "TT 15"], ["", "", "HbA1c lặp", "24.0002.1715", "", ""]];
    const r = parseTopicSheets([{ name: "S", rows }], "f");
    expect(r.topics).toHaveLength(1);
    const t = r.topics[0];
    expect(t.error_type).toBe("KC"); expect(t.min_interval_days).toBe(90); expect(t.cost_codes).toEqual(["24.0001.1714", "24.0002.1715"]); expect(t.group_name).toBe("Xét nghiệm");
    expect(t.topic_key).toBe(topicKey("HbA1c lặp"));
  });
  it("mergeTopic: giá trị mới không rỗng thắng", () => {
    const a = { topic_key: "k", code: "A.B.1", group_name: null, name: "x", error_type: null, cost_codes: ["1.1"], legal_basis: "cũ", payment_basis: null, audit_rule: null, deduction_code: null, deduction_reason: null, min_interval_days: null, source_ref: null };
    const m = mergeTopic(a, { ...a, code: null, legal_basis: "mới", cost_codes: ["2.2"], min_interval_days: 30 });
    expect(m.code).toBe("A.B.1"); expect(m.legal_basis).toBe("mới"); expect(m.cost_codes).toEqual(["1.1", "2.2"]); expect(m.min_interval_days).toBe(30);
  });
});

describe("mã người bệnh và quy tắc khoảng cách", () => {
  const hdr = ["MA_LK", "MA_BN", "MA_CP", "TEN_CP", "NGAY_YL", "HO_TEN"];
  it("giữ MA_BN, vẫn bỏ HO_TEN", () => {
    const rows = [hdr, ["L1", "BN1", "24.0001.1714", "HbA1c", "20260101", "Nguyen A"]];
    const red = redactIdentifiers(rows);
    expect(red[1][1]).toBe("BN1"); expect(red[1][5]).toBe("");
    expect(parseReviewLines(red).lines[0].patient_code).toBe("BN1");
  });
  it("chunkRows gom cùng người bệnh vào một lô", () => {
    const rows: unknown[][] = [hdr];
    for (let i = 0; i < 20; i++) rows.push([`L${i}`, `BN${i % 2}`, "24.0001.1714", "x", "20260101", ""]);
    const ch = chunkRows(rows, { maxRows: 5 });
    const owners = ch.map((c) => new Set(c.slice(1).map((r) => r[1])));
    for (const a of owners) for (const b of owners) if (a !== b) for (const x of a) expect(b.has(x)).toBe(false);
  });
  const topic = { code: "XN.KC.0006", name: "HbA1c", cost_codes: ["24.0001.1714"], min_interval_days: 90, error_type: "KC" };
  const line = (case_ref: string, patient_code: string, order_date: string, item_code = "24.0001.1714") => ({ case_ref, patient_code, order_date, item_code, department: null, icd: null, item_name: null, quantity: 1, unit_price: 100, amount: 100 });
  it("gắn cờ lần sau nếu cách lần trước ngắn hơn tối thiểu, khác ca", () => {
    const f = runIntervalChecks([line("L1", "BN1", "2026-01-01"), line("L2", "BN1", "2026-02-15"), line("L3", "BN1", "2026-07-01"), line("L4", "BN2", "2026-02-15")], [topic]);
    expect(f.map((x) => x.case_ref)).toEqual(["L2"]);
    expect(f[0].rule_code).toBe(intervalRuleCode(topic)); expect(f[0].patient_code).toBe("BN1");
  });
  it("không cờ khi cùng ca, thiếu mã BN hoặc chuyên đề không có số ngày", () => {
    expect(runIntervalChecks([line("L1", "BN1", "2026-01-01"), line("L1", "BN1", "2026-01-05")], [topic])).toHaveLength(0);
    expect(runIntervalChecks([{ ...line("L1", "", "2026-01-01") }, { ...line("L2", "", "2026-01-05") }], [topic])).toHaveLength(0);
    expect(runIntervalChecks([line("L1", "BN1", "2026-01-01"), line("L2", "BN1", "2026-01-05")], [{ ...topic, min_interval_days: null }])).toHaveLength(0);
  });
  it("nối UI ↔ API ↔ DB", () => {
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain("runIntervalChecks"); expect(api).toContain("patient_code");
    expect(readFileSync("src/lib/bhyt-review.ts", "utf8")).toContain("patient_code");
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain('{(tab === "topics" || tab === "rules") && !deptView ? <BhytTopicsPanel defaultOpen={tab === "topics"} /> : null}'); // thư viện chuyên đề có tab riêng, chỉ cho người quản lý (không cho tài khoản khoa)
    expect(readFileSync("src/app/api/bhyt-review/topics/route.ts", "utf8")).toContain('"bhyt_review.manage"');
    expect(readFileSync("supabase/migrations/20261209000011_bhyt_topics_library_v1.sql", "utf8")).toContain("patient_code");
  });
});

describe("lọc trùng khi nhập", () => {
  it("kiểm tra thử báo số ca trùng; ghi chịu được đụng độ ràng buộc duy nhất (23505)", () => {
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain("new_findings"); expect(api).toContain('"23505"');
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain("đã có trong sổ nên sẽ bỏ qua");
    expect(readFileSync("supabase/migrations/20261206000018_bhyt_review_v1.sql", "utf8")).toContain("bhyt_review_import_uidx");
  });
});

describe("sổ rà soát giữ từng dòng, mã người bệnh để tìm/điền", () => {
  it("API trả danh sách phẳng, import điền mã cho ca cũ", () => {
    const api = readFileSync("src/app/api/bhyt-review/route.ts", "utf8");
    expect(api).not.toContain("groupMap");
    expect(readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8")).toContain('is("patient_code", null)');
  });
});

describe("kỹ thuật cận lâm sàng không so khoa chỉ định", () => {
  it("nhận diện chương cận lâm sàng và bỏ qua kiểm tra khoa", async () => {
    const { isPerformingOnlyGroup, runChecks } = await import("./bhyt-review-engine");
    for (const g of ["18. ĐIỆN QUANG", "23. HÓA SINH", "22. HUYẾT HỌC-TRUYỀN MÁU", "24. VI SINH-KÝ SINH TRÙNG", "21. THĂM DÒ CHỨC NĂNG", "25. GIẢI PHẪU BỆNH"]) expect(isPerformingOnlyGroup(g)).toBe(true);
    for (const g of ["02. NỘI KHOA", "10. NGOẠI KHOA", null]) expect(isPerformingOnlyGroup(g)).toBe(false);
    const line = { case_ref: "L1", department: "khoa ung buou", icd: null, item_code: "18.0001.0001", item_name: "x", quantity: 1, unit_price: 1, amount: 1, order_date: "2026-01-01" };
    const base = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map([["18.0001.0001", new Set(["khoa chan doan hinh anh"])]]) };
    expect(runChecks([line], base).some((f) => f.rule_code === "TECHNIQUE_NOT_APPROVED_FOR_DEPT")).toBe(true);
    expect(runChecks([line], { ...base, skipDeptCheck: new Set(["18.0001.0001"]) }).some((f) => f.rule_code === "TECHNIQUE_NOT_APPROVED_FOR_DEPT")).toBe(false);
  });
});

describe("ca đã đóng mặc định được ẩn", () => {
  it("UI mặc định NOT_CLOSED, API loại CLOSED, vẫn xem được tất cả", () => {
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toContain('useState("NOT_CLOSED")');
    const api = readFileSync("src/lib/bhyt-review.ts", "utf8");
    expect(api).toContain('neq("status", "CLOSED")'); expect(api).toContain('eq("status", statusFilter)');
  });
});

describe("lọc theo quý, khoa và tổng tiền theo bộ lọc", () => {
  it("quarterRange đổi quý thành khoảng ngày", async () => {
    const { quarterRange } = await import("./bhyt-review");
    expect(quarterRange("2026-Q3")).toEqual({ from: "2026-07-01", to: "2026-10-01" });
    expect(quarterRange("2026-Q4")).toEqual({ from: "2026-10-01", to: "2027-01-01" });
    expect(quarterRange("2026-Q1")).toEqual({ from: "2026-01-01", to: "2026-04-01" });
    expect(quarterRange("rác")).toBeNull(); expect(quarterRange("2026-Q5")).toBeNull();
  });
  it("API dùng một bộ lọc cho danh sách và tổng; UI có ô quý và bảng theo khoa", () => {
    const api = readFileSync("src/app/api/bhyt-review/route.ts", "utf8");
    expect(api).toContain("applyFilters"); expect(api).toContain("filtered: filteredTotals"); expect(readFileSync("src/lib/bhyt-review.ts", "utf8")).toContain('sp.get("quarter")');
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain('aria-label="Quý"'); expect(ui).not.toContain("Theo bộ lọc hiện tại"); expect(ui).toContain('["quarter", quarter]');
  });
});

describe("danh sách chuyên đề không bị cắt im lặng ở 1.000 dòng", () => {
  it("API phân trang bằng offset có khóa sắp xếp duy nhất (id) và báo truncated/next_offset; giao diện có nút tải thêm", () => {
    const api = readFileSync("src/app/api/bhyt-review/topics/route.ts", "utf8");
    expect(api).toContain('.order("id").range(offset');
    expect(api).toContain("next_offset"); expect(api).toContain("truncated: offset +");
    expect(api).not.toContain(".limit(LIST_LIMIT)");
    const ui = readFileSync("src/components/bhyt-topics-panel.tsx", "utf8");
    expect(ui).toContain("Tải thêm chuyên đề"); expect(ui).toContain('p.set("offset"');
  });
});
