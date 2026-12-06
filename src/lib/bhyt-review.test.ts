import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { validateStatusChange } from "./bhyt-review";
import { equivToPl1, parseReviewLines, runChecks, type ResolverContext } from "./bhyt-review-engine";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const API = "src/app/api/bhyt-review";
const handler = (src: string, method: string) => {
  const start = src.indexOf(`export async function ${method}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = src.indexOf("export async function", start + 10);
  return src.slice(start, next === -1 ? undefined : next);
};

describe("Rà soát BHYT: ranh giới quyền view/manage", () => {
  const routes: [string, string[], string[]][] = [
    [`${API}/route.ts`, ["GET"], ["POST"]],
    [`${API}/[id]/route.ts`, [], ["PATCH"]],
    [`${API}/rules/route.ts`, ["GET"], ["PUT"]],
    [`${API}/import/route.ts`, [], ["POST"]],
  ];
  for (const [file, reads, writes] of routes) {
    it(`${file}: đọc dùng bhyt_review.view, ghi dùng bhyt_review.manage`, () => {
      const src = read(file);
      for (const m of reads) expect(handler(src, m)).toContain('bhytApiContext("bhyt_review.view")');
      for (const m of writes) expect(handler(src, m)).toContain('bhytApiContext("bhyt_review.manage")');
      expect(src).toContain("organizationId");
    });
  }
  it("trang kiểm quyền xem ở layout và truyền canManage", () => {
    expect(read("src/app/(app)/bhyt-review/layout.tsx")).toContain('requirePermission(user, "bhyt_review.view")');
    expect(read("src/app/(app)/bhyt-review/page.tsx")).toContain('hasPermission(user, "bhyt_review.manage")');
  });
  it("import không lưu dòng dữ liệu gốc, migration bật RLS và không có cột định danh người bệnh", () => {
    expect(read(`${API}/import/route.ts`)).not.toMatch(/from\("[a-z_]*lines?"\)\.insert/);
    const sql = read("supabase/migrations/20261206000018_bhyt_review_v1.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    expect(sql).toContain("alter table public.bhyt_review_findings enable row level security");
    expect(sql).toContain("alter table public.bhyt_review_rules enable row level security");
    expect(sql).toContain("bhyt_review.view");
    expect(sql).toContain("bhyt_review.manage");
    expect(sql).not.toMatch(/patient_name|national_id|cccd|date_of_birth/i);
  });
});

describe("Rà soát BHYT: chuyển trạng thái", () => {
  it("ca đã đóng không đổi; xuất toán/điều chỉnh/đóng cần ghi chú", () => {
    expect(validateStatusChange("CLOSED", "OPEN", "x")).toMatch(/đã đóng/);
    expect(validateStatusChange("OPEN", "REJECTED", "")).toMatch(/ghi chú/);
    expect(validateStatusChange("OPEN", "EXPLAINED", "")).toBeNull();
    expect(validateStatusChange("EXPLAINED", "CLOSED", "đã xong")).toBeNull();
  });
});

describe("Rà soát BHYT: đọc file HIS và quy tắc", () => {
  const rows = [
    ["Mã BA", "Khoa", "ICD", "Mã dịch vụ", "Tên dịch vụ", "Số lượng", "Đơn giá", "Thành tiền", "Ngày chỉ định"],
    ["BA001", "Khoa A", "j18.9", "01.0010.0001", "DV1", 1, 200000, 200000, "05/12/2026"],
    ["BA001", "Khoa A", "J18.9", "01.0010.0001", "DV1", 1, 200000, 200000, "05/12/2026"],
    ["BA002", "Khoa B", "", "02.0001.0001", "DV2", 2, 50000, 100000, "2026-12-05"],
    ["", "Khoa B", "", "", "", null, null, null, null],
  ];
  const ctx = (): ResolverContext => ({ priceCeiling: new Map([["01.0010.0001", 150000]]), icdRules: new Map([["02.0001.0001", ["E10"]]]), approvedDepartments: new Map([["01.0010.0001", new Set(["khoa b"])]]) });
  it("nhận cột, bỏ dòng thiếu mã ca/mã mục", () => {
    const p = parseReviewLines(rows);
    expect(p.missing).toEqual([]);
    expect(p.lines).toHaveLength(3);
    expect(p.skipped).toBe(1);
    expect(p.lines[0].icd).toBe("J18.9");
  });
  it("sinh đủ các loại phát hiện, mỗi ca + quy tắc + mã chỉ một dòng", () => {
    const f = runChecks(parseReviewLines(rows).lines.map((l) => ({ ...l, department: l.department?.toLowerCase() ?? null })), ctx());
    const rules = f.map((x) => x.rule_code).sort();
    expect(rules).toEqual(["DUPLICATE_ITEM", "ICD_MISSING", "PRICE_ABOVE_NQ", "TECHNIQUE_NOT_APPROVED_FOR_DEPT"]);
    expect(f.find((x) => x.rule_code === "PRICE_ABOVE_NQ")!.amount_at_risk).toBe(50000);
  });
  it("equivToPl1 đổi mã tương đương sang mã Phụ lục 1", () => {
    expect(equivToPl1("01.0010.0001")).toBe("1.10");
    expect(equivToPl1("abc")).toBeNull();
  });
});
