import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { applyRuleSettings, buildRuleCatalog } from "./bhyt-rule-catalog";

const d = (rule_code: string, risk_level = "MEDIUM") => ({ case_ref: "A", rule_code, risk_level, item_code: "X" }) as never;

describe("danh mục quy tắc rà soát BHYT", () => {
  const cat = buildRuleCatalog();
  it("không trùng mã, mọi dòng có nhãn và nhóm, gồm các quy tắc mới", () => {
    expect(new Set(cat.map((r) => r.code)).size).toBe(cat.length);
    expect(cat.every((r) => r.label && r.group)).toBe(true);
    const codes = new Set(cat.map((r) => r.code));
    for (const c of ["PRICE_ABOVE_NQ", "XML_TOTAL_BALANCE", "BED_SHARED_UNDERPAID_RATIO", "BED_DAILY_TURNOVER_OVER_6", "VTYT_TOTAL_OVER_45_SALARY", "DQ_TREAT_DAYS_MISMATCH", "ADMIN_DRUG_DAYS_OVER_LIMIT"]) expect(codes.has(c)).toBe(true);
    expect(cat.length).toBeGreaterThan(100);
  });
  it("quy tắc có hướng dẫn thì hiện hướng dẫn", () => {
    expect(cat.find((r) => r.code === "BED_SHARED_UNDERPAID_RATIO")?.guide).toContain("50");
  });
});

describe("áp cấu hình quy tắc theo tổ chức", () => {
  it("không có cấu hình thì giữ nguyên", () => {
    const x = [d("A"), d("B")];
    expect(applyRuleSettings(x, [])).toBe(x);
  });
  it("tắt quy tắc loại phát hiện, đổi mức nguy cơ, quy tắc khác giữ nguyên", () => {
    const out = applyRuleSettings([d("A"), d("B"), d("C", "LOW")], [{ rule_code: "A", enabled: false, risk_override: null }, { rule_code: "B", enabled: true, risk_override: "HIGH" }]);
    expect(out.map((f) => `${f.rule_code}:${f.risk_level}`)).toEqual(["B:HIGH", "C:LOW"]);
  });
});

describe("ranh giới quyền route cấu hình quy tắc", () => {
  const src = readFileSync("src/app/api/bhyt-review/rule-settings/route.ts", "utf8");
  it("đọc dùng bhyt_review.view, ghi dùng bhyt_review.manage", () => {
    const get = src.slice(src.indexOf("export async function GET"), src.indexOf("export async function PUT"));
    const put = src.slice(src.indexOf("export async function PUT"));
    expect(get).toContain('bhytApiContext("bhyt_review.view")');
    expect(put).toContain('bhytApiContext("bhyt_review.manage")');
  });
});

describe("nhóm quy tắc", () => {
  it("không nhóm nào trống (nhóm cụ thể đứng trước nhóm DVKT chung)", () => {
    const n: Record<string, number> = {};
    for (const r of buildRuleCatalog()) n[r.group] = (n[r.group] ?? 0) + 1;
    for (const g of ["labdrug", "pttt", "ref", "admin", "dvkt", "notice"]) expect(n[g] ?? 0).toBeGreaterThan(0);
  });
});
