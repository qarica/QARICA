import { describe, expect, it } from "vitest";
import { chunkRows, pruneUnusedColumns, tagSourceRows } from "./bhyt-file-read";
import { aliasColumns, LINE_ALIASES, pairedNameColumns, parseReviewLines, runChecks, type ResolverContext } from "./bhyt-review-engine";
import { runIntervalChecks } from "./bhyt-interval-rules";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { runDvktChecks } from "./bhyt-dvkt-rules";

// ---- T03: cùng dữ liệu, kích thước phần khác nhau → kết quả nghiệp vụ (các quy tắc theo người bệnh/ca) tương đương ----
const HEADER = ["Mã LK", "Mã BN", "Mã dịch vụ", "Tên dịch vụ", "Ngày y lệnh", "Số lượng", "Đơn giá", "Mã ICD"];
function synthetic(patients: number): unknown[][] {
  const rows: unknown[][] = [HEADER];
  for (let p = 0; p < patients; p++) {
    for (let v = 0; v < 3; v++) { // mỗi người 3 đợt cách nhau 10 ngày
      const day = `2026-03-${String(1 + v * 10).padStart(2, "0")}`;
      rows.push([`LK${p}-${v}`, `BN${p}`, "LAB1", "Xét nghiệm A", day, 1, 100, "I10"]);
      rows.push([`LK${p}-${v}`, `BN${p}`, "LAB1", "Xét nghiệm A", day, 1, 100, "I10"]); // trùng cùng ngày → DUPLICATE
      rows.push([`LK${p}-${v}`, `BN${p}`, "DV2", "Dịch vụ B", day, 2, 50, "I10"]);
    }
  }
  return rows;
}
const ctx: ResolverContext = { priceCeiling: new Map([["dv2", 40]]), icdRules: new Map(), approvedDepartments: new Map() };
const topics = [{ code: "T", name: "t", cost_codes: ["LAB1"], min_interval_days: 30 }];
const run = (rows: unknown[][], maxRows: number) => {
  const out: string[] = [];
  for (const part of chunkRows(rows, { maxRows })) {
    const lines = parseReviewLines(part).lines;
    for (const f of [...runChecks(lines, ctx), ...runDataQualityChecks(lines), ...runDvktChecks(lines), ...runIntervalChecks(lines, topics)]) out.push(`${f.case_ref}|${f.rule_code}|${f.item_code}|${f.order_date}|${f.amount_at_risk}`);
  }
  return out.sort();
};
describe("T03 – chia chunk không đổi kết quả (quy tắc theo người bệnh/ca)", () => {
  const rows = synthetic(40); // 40 người × 9 dòng = 360 dòng
  const base = run(rows, 100000);
  it("có phát hiện thật (không so hai tập rỗng)", () => { expect(base.length).toBeGreaterThan(100); expect(base.some((x) => x.includes("PRICE_ABOVE_NQ"))).toBe(true); expect(base.some((x) => x.includes("DUPLICATE_ITEM"))).toBe(true); });
  for (const size of [3, 7, 9, 10, 50, 120]) it(`maxRows=${size} cho kết quả y hệt một phần duy nhất`, () => { expect(run(rows, size)).toEqual(base); });
  it("kích thước phần cực nhỏ vẫn không cắt ngang một ca (MA_LK)", () => {
    const seen = new Map<string, number>();
    chunkRows(rows, { maxRows: 1 }).forEach((p, i) => p.slice(1).forEach((r) => { const k = String(r[0]); if (seen.has(k) && seen.get(k) !== i) throw new Error("ca bị cắt"); seen.set(k, i); }));
    expect(seen.size).toBe(120);
  });
  it("người bệnh có nhiều đợt không bị cắt giữa các phần dù vượt kích thước phần", () => {
    const parts = chunkRows(rows, { maxRows: 5 });
    const seen = new Map<string, number>();
    parts.forEach((p, i) => p.slice(1).forEach((r) => { const k = String(r[1]); if (seen.has(k) && seen.get(k) !== i) throw new Error("bệnh nhân bị cắt giữa các phần"); seen.set(k, i); }));
    expect(seen.size).toBe(40);
  });
});

// ---- T01: cặp mã–tên theo loại chi phí; dự phòng từng dòng ----
describe("T01 – ánh xạ mã/tên theo loại chi phí", () => {
  const H = ["MA_LK", "MA_BN", "MA_DICH_VU", "MA_VAT_TU", "MA_THUOC", "TEN_DICH_VU", "TEN_VAT_TU", "TEN_THUOC", "TEN_CP", "MA_NGUOI_THUC_HIEN", "NGUOI_THUC_HIEN", "NGAY_YL"];
  const r = (o: Record<string, string>) => H.map((h) => o[h] ?? "");
  const parse = (...rows: Record<string, string>[]) => parseReviewLines([H, ...rows.map(r)]).lines;
  it("mã DVKT chỉ ghép tên DVKT; không lấy tên VTYT/thuốc dù cột đó có dữ liệu", () => {
    const [l] = parse({ MA_LK: "LK1", MA_DICH_VU: "01.0001.0001", TEN_DICH_VU: "Khám nội", TEN_VAT_TU: "Bơm tiêm", TEN_THUOC: "Paracetamol", NGAY_YL: "2026-03-01" });
    expect(l.item_code).toBe("01.0001.0001"); expect(l.item_name).toBe("Khám nội");
  });
  it("mã vật tư → tên vật tư; mã thuốc → tên thuốc; từng dòng độc lập trong cùng file", () => {
    const [a, b] = parse({ MA_LK: "LK1", MA_VAT_TU: "VT1", TEN_VAT_TU: "Bơm tiêm", TEN_DICH_VU: "Sai", NGAY_YL: "2026-03-01" }, { MA_LK: "LK2", MA_THUOC: "T1", TEN_THUOC: "Paracetamol", TEN_VAT_TU: "Sai", NGAY_YL: "2026-03-01" });
    expect([a.item_code, a.item_name, b.item_code, b.item_name]).toEqual(["VT1", "Bơm tiêm", "T1", "Paracetamol"]);
  });
  it("tên cặp rỗng → dùng tên chung TEN_CP; không có TEN_CP → để trống (không mượn tên loại khác)", () => {
    const [a, b] = parse({ MA_LK: "LK1", MA_DICH_VU: "D1", TEN_CP: "Tên chung", TEN_VAT_TU: "Sai", NGAY_YL: "2026-03-01" }, { MA_LK: "LK2", MA_DICH_VU: "D2", TEN_VAT_TU: "Sai", NGAY_YL: "2026-03-01" });
    expect(a.item_name).toBe("Tên chung"); expect(b.item_name).toBeNull();
  });
  it("mã có số 0 đầu được giữ nguyên dạng chuỗi", () => { expect(parse({ MA_LK: "LK1", MA_THUOC: "00123", TEN_THUOC: "X", NGAY_YL: "2026-03-01" })[0].item_code).toBe("00123"); });
  it("người thực hiện: ưu tiên cột MÃ, dòng có mã rỗng thì dự phòng sang tên (từng dòng)", () => {
    const [a, b] = parse({ MA_LK: "LK1", MA_DICH_VU: "D1", MA_NGUOI_THUC_HIEN: "CCHN-1", NGUOI_THUC_HIEN: "Nguyen A", NGAY_YL: "2026-03-01" }, { MA_LK: "LK2", MA_DICH_VU: "D1", NGUOI_THUC_HIEN: "Nguyen B", NGAY_YL: "2026-03-01" });
    expect(a.performing_staff).toBe("CCHN-1"); expect(b.performing_staff).toBe("Nguyen B");
  });
  it("pairedNameColumns / aliasColumns", () => {
    const header = ["MA_DICH_VU", "TEN_VAT_TU", "TEN_DICH_VU", "TEN_CP"];
    expect(pairedNameColumns(header, 0, [1, 2, 3])).toEqual([2, 3]);
    expect(aliasColumns(["NGUOI_THUC_HIEN", "MA_NGUOI_THUC_HIEN"], LINE_ALIASES.performing_staff)).toEqual([1, 0]);
  });
});

describe("line_id ổn định (T03/T14)", () => {
  const header = ["MA_LK", "MA_BN", "MA_DICH_VU", "NGAY_YL", "SO_LUONG", "DON_GIA"];
  const body = [["LK1", "P1", "X1", "20260310", 1, 100], ["LK1", "P1", "X1", "20260310", 1, 100], ["LK2", "P2", "X2", "20260311", 2, 50]];
  it("hai dòng giống hệt nhau (cùng MA_LK+mã+ngày) vẫn có line_id khác nhau; không đổi theo cỡ lô", () => {
    const tagged = tagSourceRows([header, ...body], 0);
    const ids = (maxRows: number) => chunkRows(pruneUnusedColumns(tagged), { maxRows }).flatMap((c) => parseReviewLines(c).lines.map((l) => l.line_id)).sort();
    const a = ids(3), b = ids(1000);
    expect(new Set(a).size).toBe(3); expect(a).toEqual(b);
  });
  it("không có cột gắn dòng gốc: dùng thứ tự lần xuất hiện trong ca, vẫn phân biệt", () => {
    const ids = parseReviewLines([header, ...body]).lines.map((l) => l.line_id);
    expect(new Set(ids).size).toBe(3);
  });
});

import { runAdminChecks } from "./bhyt-admin-rules";
import { selectCrossRows } from "./bhyt-file-read";
describe("T03 – quy tắc liên người bệnh được đánh giá trên toàn file (lượt cross)", () => {
  const header = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL", "MA_NGUOI_THUC_HIEN"];
  // 40 người bệnh; BN001 và BN040 cùng được bác sĩ BS1 thực hiện lúc 08:30 (khác chunk khi chia nhỏ).
  const body: unknown[][] = [];
  for (let i = 1; i <= 40; i++) body.push([`LK${i}`, `BN${String(i).padStart(3, "0")}`, `S${i}`, "Siêu âm ổ bụng", i === 1 || i === 40 ? "202603010830" : `2026030113${String(i).padStart(2, "0")}`, i === 1 || i === 40 ? "BS1" : `BS${100 + i}`]);
  body.push(["LK99", "BN099", "XN1", "Định lượng Glucose", "202603010830", ""]); // không người thực hiện, không giường → không cần cho lượt cross
  const run = (rows: unknown[][]) => runAdminChecks(parseReviewLines(rows.map((r, i) => (i === 0 ? [...r, "NGAY_TH_YL"] : [...r, r[4]]))).lines).filter((f) => f.rule_code === "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT").length;
  it("chạy một lần thấy 1 phát hiện; chạy theo lô nhỏ BỎ SÓT; lượt cross toàn file khớp một lần", () => {
    const whole = run([header, ...body]);
    const chunks = chunkRows([header, ...body], { maxRows: 3 });
    const local = chunks.reduce((n, c) => n + run(c), 0);
    const cross = selectCrossRows(chunks);
    expect(whole).toBeGreaterThan(0);
    expect(local).toBeLessThan(whole); // lý do tồn tại của lượt cross
    expect(cross).not.toBeNull();
    expect(run(cross!)).toBe(whole);
    expect(cross!.length).toBeLessThan(body.length + 1); // dòng xét nghiệm không người thực hiện không được gửi
  });
  it("tập dòng quá lớn → null (phải báo chưa đánh giá toàn file, không giả vờ đã đánh giá)", () => {
    expect(selectCrossRows(chunkRows([header, ...body], { maxRows: 3 }), 50)).toBeNull();
  });
});

import { buildCrossRequests } from "./bhyt-file-read";
import { isCrossDraft } from "./bhyt-coverage";
describe("lượt liên người bệnh chia theo họ quy tắc — không còn giới hạn tổng 3,5 MB cho nhân sự trùng giờ", () => {
  const header = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL", "MA_NGUOI_THUC_HIEN"];
  const body: unknown[][] = [];
  // 60 người bệnh; 3 bác sĩ trùng giờ với hai người bệnh khác nhau ở các lô khác nhau
  for (let i = 1; i <= 60; i++) body.push([`LK${i}`, `BN${String(i).padStart(3, "0")}`, `S${i}`, "Siêu âm ổ bụng", `2026030108${String(i % 20).padStart(2, "0")}`, `BS${(i % 20) + 1}`]);
  const count = (rows: unknown[][]) => runAdminChecks(parseReviewLines(rows.map((r, i) => (i === 0 ? [...r, "NGAY_TH_YL"] : [...r, r[4]]))).lines).filter((f) => f.rule_code === "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT").map((f) => `${f.performing_staff}|${f.order_date}|${f.case_ref}`).sort();
  it("tổng các lượt chia theo người = một lần chạy toàn file, kể cả khi mỗi lượt rất nhỏ và khi đảo thứ tự dòng", () => {
    const whole = count([header, ...body]);
    expect(whole.length).toBeGreaterThan(0);
    // Ngân sách request tính cả tiêu đề; kích thước từng nhóm gồm dấu phân cách dòng.
    const encoder = new TextEncoder();
    const sizes = new Map<unknown, number>();
    for (const row of body) sizes.set(row[5], (sizes.get(row[5]) ?? 0) + encoder.encode(JSON.stringify(row)).byteLength + 1);
    const minimum = Math.max(...sizes.values());
    const headerBytes = encoder.encode(JSON.stringify([header])).byteLength;
    const bodyBudget = 200;
    const small = buildCrossRequests(chunkRows([header, ...body]), { maxBytes: bodyBudget + headerBytes });
    expect(minimum).toBeGreaterThan(bodyBudget);
    expect(small.requests.every(r => encoder.encode(JSON.stringify(r.rows)).byteLength <= bodyBudget + headerBytes)).toBe(true);
    expect(small.skipped.filter(r => r.family === "staff")).toHaveLength([...sizes.values()].filter(size => size > bodyBudget).length);
    const kept = small.requests.filter(r => r.family === "staff").flatMap(r => count(r.rows));
    expect(kept.sort()).toEqual(count([header, ...body.filter(row => sizes.get(row[5])! <= bodyBudget)]));
    for (const maxBytes of [minimum + headerBytes, 600, 5000, 3_500_000]) {
      for (const rows of [body, [...body].reverse()]) {
        const chunks = chunkRows([header, ...rows], { maxRows: 7 });
        const { requests, skipped } = buildCrossRequests(chunks, { maxBytes });
        expect(skipped).toEqual([]);
        const staffReqs = requests.filter((r) => r.family === "staff");
        expect(staffReqs.every(r => encoder.encode(JSON.stringify(r.rows)).byteLength <= maxBytes)).toBe(true);
        const union = staffReqs.flatMap((r) => count(r.rows));
        expect([...new Set(union)].sort()).toEqual(whole);
      }
    }
    expect(buildCrossRequests(chunkRows([header, ...body], { maxRows: 7 }), { maxBytes: 300 + headerBytes }).requests.filter((r) => r.family === "staff").length).toBeGreaterThan(1);
  });
  it("một người có quá nhiều dòng để gửi một lượt → skipped (không bỏ qua âm thầm)", () => {
    const many: unknown[][] = Array.from({ length: 40 }, (_, i) => [`LK${i}`, `BN${i}`, `S${i}`, "Siêu âm", "202603010830", "BS1"]);
    const r = buildCrossRequests(chunkRows([header, ...many], { maxRows: 5 }), { maxBytes: 300 });
    expect(r.skipped.some((s) => s.family === "staff")).toBe(true);
  });
  it("LIMIT_EXCEEDED: chỉ nhánh toàn viện là liên người bệnh; giới hạn theo ca nằm trong lô local", () => {
    expect(isCrossDraft({ rule_code: "LIMIT_EXCEEDED", cross: true })).toBe(true);
    expect(isCrossDraft({ rule_code: "LIMIT_EXCEEDED" })).toBe(false);
    expect(isCrossDraft({ rule_code: "BED_OVER_CAPACITY" })).toBe(true);
    expect(isCrossDraft({ rule_code: "DUPLICATE_ITEM" })).toBe(false);
    expect(isCrossDraft({ rule_code: "ADMIN_EXAM_OVER_65_PER_DESK" })).toBe(true); // bàn khám/ngày cần thấy mọi người bệnh của bàn
  });
});

describe("người thực hiện có quá nhiều dòng: cắt theo ngày thay vì bỏ qua", () => {
  const header = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL", "MA_NGUOI_THUC_HIEN"];
  // 1 bác sĩ, 12 ngày, mỗi ngày 6 dòng; có trùng giờ giữa 2 người bệnh trong cùng ngày
  const body: unknown[][] = [];
  for (let d = 1; d <= 12; d++) for (let k = 0; k < 6; k++) body.push([`LK${d}_${k}`, `BN${d}_${k}`, `S${d}${k}`, "Siêu âm ổ bụng", `202603${String(d).padStart(2, "0")}08${k % 3}0`, "BS1"]);
  const count = (rows: unknown[][]) => runAdminChecks(parseReviewLines(rows.map((r, i) => (i === 0 ? [...r, "NGAY_TH_YL"] : [...r, r[4]]))).lines).filter((f) => f.rule_code === "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT").map((f) => `${f.performing_staff}|${f.order_date}|${f.case_ref}`).sort();
  it("không skipped; hợp các phần = toàn file", () => {
    const whole = count([header, ...body]);
    expect(whole.length).toBeGreaterThan(0);
    const r = buildCrossRequests(chunkRows([header, ...body], { maxRows: 7 }), { maxBytes: 2500 });
    expect(r.skipped).toEqual([]);
    expect(r.requests.length).toBeGreaterThan(1);
    expect([...new Set(r.requests.flatMap((q) => count(q.rows)))].sort()).toEqual([...new Set(whole)].sort());
  });
});
