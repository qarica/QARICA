import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { aggregateRisk } from "./bhyt-risk-aggregate";

const rows = (file: string) => readFileSync("docs/bhyt/" + file + ".md", "utf8")
  .split("\n").filter(l => l.startsWith("| ")).map(l => l.split("|").slice(1,-1).map(s => s.trim()));
const matrix = rows("acceptance-matrix");
const topics = matrix.filter(r => /^\d+$/.test(r[0]));
const codes = matrix.filter(r => r.length === 6 && r[0] !== "Mã");
const list = (s: string) => s === "—" ? [] : s.split(", ");

it("103 dòng khớp thứ tự kiểm kê và DM2 gốc", () => {
  const source = rows("legal-audit-dvkt-103-mapping").filter(r => /^\d+$/.test(r[0]));
  expect(topics.map(r => r.slice(0,3))).toEqual(source.map(r => [r[0],r[3],r[1].replace(/^DVKT có điều kiện: /,"")]));
  expect(topics).toHaveLength(103);
  expect(new Set(topics.map(r => r[1])).size).toBe(103);
});
it("399 mã khớp runtime (v2.1 + cảnh báo ánh xạ khoa + phác đồ BYT 12/2026), 12 mã giường có phiếu rà và liên kết hai chiều đồng nhất", () => {
  const catalog = buildRuleCatalog().map(r => r.code).sort();
  expect(catalog).toHaveLength(399);
  expect(codes.map(r => r[0])).toEqual(catalog);
  const beds = matrix.filter(r => r.length === 5 && r[0].startsWith("BED_")).map(r => r[0]);
  expect(beds).toHaveLength(12);
  expect(beds.sort()).toEqual(catalog.filter(c => c.startsWith("BED_")));
  // Kết quả rà chỉ là đề xuất; ký nghiệm thu do người duyệt ghi vào nhật ký.
  const results = matrix.filter(r => r.length === 5 && r[0].startsWith("BED_")).map(r => r[3]);
  expect(results.every(v => ["Đạt", "Đạt sau sửa", "Chờ quyết định", "Chưa rõ căn cứ"].includes(v))).toBe(true);
  expect(codes.filter(r => r[0].startsWith("BED_")).every(r => ["Sẵn sàng ký", "Chờ quyết định", "Chưa rõ căn cứ"].includes(r[5]))).toBe(true);
  const pairs = topics.flatMap(r => list(r[3]).map(c => r[1]+"|"+c));
  expect(new Set(pairs).size).toBe(pairs.length);
  expect(pairs.sort()).toEqual(codes.flatMap(r => list(r[2]).map(k => k+"|"+r[0])).sort());
});
it("tiền giường trên cùng XML3 không được coi là tổng chính xác", () => {
  const row = { line_id: "xml3-1", case_ref: "A", item_code: "BED", order_date: "2026-12-10" };
  const a = aggregateRisk([
    { ...row, rule_code: "BED_SHARED_UNDERPAID_RATIO", amount_at_risk: 120000 },
    { ...row, rule_code: "BED_MULTI_DEPT_DAY_OVER", amount_at_risk: 80000 },
    { ...row, rule_code: "BED_STATISTICAL_EXCESS", amount_at_risk: null },
  ]);
  expect(a).toMatchObject({ sum_all: 200000, lower_bound: 120000, overlap_lines: 1, undetermined: 1, exact: false });
});
