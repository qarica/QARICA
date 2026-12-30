import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BATCH_KINDS, COUNTS_TOWARD_TOTAL, batchTitle, isPeriod } from "./bhyt-batches";
import { importRouteSource } from "./bhyt-import-route-source";

describe("lô nhập sổ rà soát BHYT", () => {
  it("tự kiểm tra không cộng vào tiền; quý/chuyên đề có cộng", () => {
    expect(COUNTS_TOWARD_TOTAL.SELF_CHECK).toBe(false);
    expect(COUNTS_TOWARD_TOTAL.QUARTERLY).toBe(true);
    expect(COUNTS_TOWARD_TOTAL.TOPIC).toBe(true);
    expect(COUNTS_TOWARD_TOTAL.INSPECTION).toBe(true);
    expect(BATCH_KINDS).toHaveLength(6);
    expect(COUNTS_TOWARD_TOTAL.PRE_NOTICE).toBe(false);
  });
  it("thanh tra là loại riêng, bắt buộc chọn quý (để vào tổng hợp theo kỳ), có trong ràng buộc cơ sở dữ liệu", () => {
    expect(batchTitle({ kind: "INSPECTION", label: "Thanh tra BHXH TP" })).toBe("Thanh tra · Thanh tra BHXH TP");
    const route = readFileSync("src/app/api/bhyt-review/batches/route.ts", "utf8");
    expect(route).toContain('!(PERIOD_OPTIONAL as readonly string[]).includes(kind) && !period');
    expect(readFileSync("supabase/migrations/20261211000004_bhyt_batch_kind_inspection_v1.sql", "utf8")).toContain("'INSPECTION'");
  });
  it("kiểm tra quý và nhãn", () => {
    expect(isPeriod("2026-Q3")).toBe(true);
    expect(isPeriod("2026-Q5")).toBe(false);
    expect(batchTitle({ kind: "TOPIC", label: "Chuyên đề Q3", source_file: "a.xlsx" })).toBe("Giám định chuyên đề · Chuyên đề Q3 · a.xlsx");
  });
  it("API nhập bắt buộc lô khi ghi; số dòng nối tiếp; chống trùng theo lô", () => {
    const imp = importRouteSource();
    expect(imp).toContain("Cần chọn loại và tạo lô nhập trước khi ghi.");
    expect(imp).toContain("source_row_no: row_no");
    expect(imp).toContain('.eq("batch_id", batchId)');
    const sql = readFileSync("supabase/migrations/20261210000005_bhyt_import_batches_v1.sql", "utf8");
    expect(sql).toContain("drop index if exists public.bhyt_review_import_uidx");
    expect(sql).toContain("(batch_id, lower(case_ref), rule_code");
  });
  it("API lô chỉ cho quản lý ghi (tạo, cập nhật, xóa); xem theo lô sắp theo dòng gốc; xuất file có lỗi gì + cần làm", () => {
    const b = readFileSync("src/app/api/bhyt-review/batches/route.ts", "utf8");
    expect(b.match(/bhytApiContext\("bhyt_review\.manage"\)/g)).toHaveLength(3);
    expect(readFileSync("src/app/api/bhyt-review/route.ts", "utf8")).toContain('order("source_row_no"');
    const ex = readFileSync("src/app/api/bhyt-review/export/route.ts", "utf8");
    expect(ex).toContain('"Dòng trong file", "Lỗi gì", "Cần làm"');
  });
});

describe("hàm KPI toàn viện", () => {
  it("migration loại lô tự kiểm tra và BHXH gửi trước khỏi số tiền, giữ số ca", () => {
    const sql = readFileSync("supabase/migrations/20261212000002_bhyt_summary_exclude_noncounting_batches_v1.sql", "utf8");
    expect(sql).toContain("kind in ('SELF_CHECK','PRE_NOTICE')");
    expect(sql).toContain("counts_money");
    expect(sql).toContain("'open', (select count(*) from f where status = 'OPEN')");
  });
});
