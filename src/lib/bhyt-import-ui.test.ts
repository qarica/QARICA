import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Luồng nhập file BHYT: kết quả xem trước phải đọc được, nút ghi không trùng tên với ghi nhận thủ công,
// trường chỉ bắt buộc khi ghi không được đánh dấu như bắt buộc cho cả bước kiểm tra thử.
const src = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("Giao diện nhập file BHYT", () => {
  it("xem trước có tiêu đề kết quả, bảng theo quy tắc và phần chi tiết kỹ thuật gấp lại", () => {
    expect(src).toContain("Kết quả kiểm tra thử:");
    expect(src).toContain("<th>Quy tắc</th><th>Số ca</th>");
    expect(src).toContain("Chi tiết kỹ thuật của lần đọc file");
    expect(src).toContain("chưa phải kết luận");
  });
  it("nút ghi từ file và nút ghi nhận thủ công có tên khác nhau", () => {
    expect(src).toContain("ca từ file vào sổ");
    expect(src).toContain("Ghi nhận ca thủ công");
    expect(src).not.toMatch(/>Ghi nhận ca<\/button>/);
    expect(src).not.toContain("ca mới vào sổ</button>");
  });
  it("loại nhập và tên lô ghi rõ chỉ bắt buộc khi ghi, và báo thiếu ngay trước khi bấm ghi", () => {
    expect(src).toContain("Loại nhập (bắt buộc khi ghi)");
    expect(src).toContain("Tên lô (bắt buộc khi ghi)");
    expect(src).not.toContain("<span>Loại nhập *</span>");
    expect(src).toContain("Để ghi vào sổ còn thiếu:");
  });
  it("màn rà và giải trình không hiện tiền (tiền chỉ ở Tổng hợp cho quản lý); API vẫn trả tổng theo bộ lọc", () => {
    expect(src).toContain("setFilteredTotals(");
    expect(src).not.toContain("Tiền nguy cơ của");
    expect(src).not.toContain("<th>Mức / số tiền</th>");
    expect(src).toContain("<th>Mức nguy cơ</th>");
    expect(src).toContain("không đổi theo bộ lọc");
    const api = readFileSync("src/app/api/bhyt-review/route.ts", "utf8");
    expect(api).toContain("filtered: filteredTotals");
    expect(api).toContain("riskTotals(allRows)");
    expect(readFileSync("src/app/api/bhyt-review/export/route.ts", "utf8")).toContain("Chồng lấn BHXH/hệ thống");
    expect(api).toMatch(/applyFilters\(ctx\.admin\.from\("bhyt_review_findings"\)\.select\("department_id,amount_at_risk,case_ref,rule_code(,[a-z_,]+)?"\)\)/);
  });
});

import { parseFlaggedLines } from "./bhyt-review-engine";
import { importRouteSource } from "./bhyt-import-route-source";
describe("ca BHXH nêu: lưu ngày trả kết quả để gộp trùng", () => {
  it("đọc cột ngày trả kết quả và route ghi result_date", () => {
    const r = parseFlaggedLines([["Mã LK", "Mã dịch vụ", "Ngày y lệnh", "Ngày trả kết quả"], ["L1", "X1", "2026-08-01", "2026-08-03"]]);
    expect(r.lines[0].result_date).toBe("2026-08-03");
    const src = importRouteSource();
    expect(src).toContain("result_date: l.result_date ?? null");
  });
});

describe("bảng tổng hợp hiển thị ca BHXH gửi trước", () => {
  it("có thẻ riêng, không cộng vào tiền BHXH nêu", () => {
    const p = readFileSync("src/components/bhyt-dashboard-panel.tsx", "utf8");
    expect(p).toContain("BHXH gửi trước (chưa tính tiền)");
    expect(p).toContain("cur.pre_notice_confirmed");
  });
});

describe("bảng tổng hợp giai đoạn 2", () => {
  it("có bộ lọc nguồn/khoa, hạn xử lý, xu hướng và xem ca theo khoa", () => {
    const p = readFileSync("src/components/bhyt-dashboard-panel.tsx", "utf8");
    for (const t of ["Nguồn dữ liệu", "Quá hạn xử lý", "Xu hướng theo quý", "onOpenDepartment", "Chưa có hồ sơ CCHN"]) expect(p).toContain(t);
    const api = readFileSync("src/app/api/bhyt-review/dashboard/route.ts", "utf8");
    for (const t of ["sources", "department", "soon_days", "deadlineSummary", "trend"]) expect(api).toContain(t);
  });
});

describe("hạn xử lý theo bộ lọc nguồn", () => {
  it("API lọc các ca tính hạn theo nguồn đã chọn", () => {
    expect(readFileSync("src/app/api/bhyt-review/dashboard/route.ts", "utf8")).toContain("sources.includes(sourceGroupOf(b.kind))");
  });
});

describe("thanh tab Rà soát chi phí BHYT trên mobile", () => {
  it("tab xuống dòng, không cuộn ngang bị cắt chữ", () => {
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".workspace-app .bhyt-review .module-tabs{flex-wrap:wrap;overflow-x:visible}");
  });
});

describe("khối <details> thu gọn của BHYT không sát mép", () => {
  it("có padding cho nội dung, tiêu đề kéo hết chiều ngang", () => {
    const css = readFileSync("src/app/umc-theme.css", "utf8");
    expect(css).toContain(".workspace-app .bhyt-review details.tc-details{padding:0 14px 14px}");
    expect(css).toContain(".workspace-app .bhyt-review details.tc-details>summary{margin:0 -14px 12px;padding:10px 14px}");
  });
});

describe("báo cáo kết quả không tự chọn quý hiện tại", () => {
  it("mặc định Mọi quý", () => {
    const c = readFileSync("src/components/bhyt-report-panel.tsx", "utf8");
    expect(c).toContain('const [quarter, setQuarter] = useState("")');
    expect(c).not.toContain("quarters[0]");
  });
});

describe("dashboard cho tài khoản khoa", () => {
  it("API giới hạn theo khoa và ca đã gửi, chỉ nguồn chính thức, bỏ bảng bác sĩ", () => {
    const api = readFileSync("src/app/api/bhyt-review/dashboard/route.ts", "utf8");
    expect(api).not.toContain("Chỉ người xem toàn viện được xem");
    for (const t of ["const restricted = !ctx.scope.all", "!!r.sent_at", "ctx.scope.departmentIds.includes(r.department_id)", '["post_audit", "thematic_inspection"]', "current.by_doctor = []", "restricted,"]) expect(api).toContain(t);
  });
  it("giao diện khoa có tab Số liệu của khoa và ẩn phần toàn viện", () => {
    const c = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(c).toContain("Số liệu của khoa");
    const p = readFileSync("src/components/bhyt-dashboard-panel.tsx", "utf8");
    expect(p.match(/data\?\.restricted \? null|data && !data\.restricted \?/g)!.length).toBeGreaterThanOrEqual(4);
    // Góc nhìn khoa: ô lọc nguồn/khoa không hiện thoáng lúc đang tải; xu hướng không nói về tự kiểm tra.
    expect(p).toContain("{data && !data.restricted ? <select value={source}");
    expect(p).toContain("{data && !data.restricted ? <select value={department}");
    expect(p).toContain('data.restricted ? "Xu hướng theo quý: tiền BHXH nêu"');
    expect(p).toContain("{data.restricted ? null : <span className=\"subline\">Tự KT:");
  });
});
