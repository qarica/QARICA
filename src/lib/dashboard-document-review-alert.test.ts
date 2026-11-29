import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Báo cáo thực tế: "Dashboard mình thiếu văn bản cần xem xét lại" — Kiểm
// soát tài liệu (document_publications) đã có review_date + badge "Quá hạn
// rà soát" ngay trong trang riêng (document-publications-client.tsx), nhưng
// chưa từng xuất hiện ở Dashboard tổng (Cảnh báo & công việc cần chú ý)
// như CAPA quá hạn/chỉ số vượt ngưỡng/Audit sắp đến hạn ngay bên cạnh —
// đồng thời "Kiểm soát tài liệu" cũng thiếu hẳn trong "Truy cập nhanh".
describe("Dashboard — thêm cảnh báo 'văn bản cần xem xét lại' (document_publications quá hạn rà soát)", () => {
  const dashboard = readFileSync("src/app/(app)/dashboard/page.tsx", "utf8");

  it("truy vấn document_publications PUBLISHED qua supabase (client RLS đúng tổ chức), không qua recordIdList vì không gắn work_year", () => {
    expect(dashboard).toContain('supabase.from("document_publications").select("id,review_date,drafting_department_id").eq("stage","PUBLISHED")');
  });

  it("đếm quá hạn rà soát đúng luật ngưỡng (review_date < today), tôn trọng bộ lọc khoa/phòng đã chọn trên Dashboard giống các nguồn khác", () => {
    expect(dashboard).toContain(
      "const docReviewOverdue = ((docPublicationsRes.data ?? []) as any[]).filter((d: any) => d.review_date && d.review_date < today && (!selectedDept || d.drafting_department_id === selectedDept)).length;",
    );
  });

  // 2026-11-13: mảng "alerts" cũ được promote thành buildQualityAlertItems
  // (src/lib/quality-alert-strip.ts, test riêng ở quality-alert-strip.test.ts
  // đã khẳng định đúng tone đỏ/title/href cho văn bản quá hạn) — ở đây chỉ
  // cần xác nhận Dashboard truyền đúng docReviewOverdue vào hàm đó.
  it("văn bản quá hạn rà soát nằm trong khối gộp 'Ưu tiên điều hành hôm nay' (thẻ cảnh báo cũ đã gộp vào Priority Board)", () => {
    expect(dashboard).toContain('{ label: "Văn bản quá hạn rà soát", value: docReviewOverdue, href: "/document-publications?filter=review_overdue"');
    expect(dashboard).toContain("extraItems={priorityExtra}");
  });

  it("docPublicationsRes được gộp vào firstError để không nuốt lỗi truy vấn", () => {
    expect(dashboard).toContain("const firstError = [recordsRes, docPublicationsRes, incidentsAllRes,");
  });

  it("'Truy cập nhanh' gộp vào sidebar (không còn lưới lối tắt lặp trên Dashboard); Kiểm soát tài liệu vẫn có lối vào từ khối ưu tiên", () => {
    expect(dashboard).not.toContain('className="quick-link"');
    expect(dashboard).toContain('href: "/document-publications?filter=review_overdue"');
  });
});
