import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { legalStatusOf } from "./bhyt-rule-legal";

const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
const rulesPanel = readFileSync("src/components/bhyt-rules-panel.tsx", "utf8");

// Luồng đơn giản (17/12): nhân viên chỉ rà file, tra, ghi giải trình; tiền, tên bác sĩ, xuất toán ở “Tổng hợp cho quản lý”.
describe("màn Rà và giải trình gọn theo luồng đơn giản", () => {
  it("không hiện tên bác sĩ chỉ định/thực hiện trong sổ", () => {
    expect(ui).not.toContain("Chỉ định: {person}");
    expect(ui).not.toContain("Thực hiện: {performer}");
  });
  it("không cho chọn Xuất toán trong sổ (xử lý từng dòng và đổi trạng thái hàng loạt)", () => {
    expect(ui).toContain('FINDING_STATUSES.filter((s) => s !== "OPEN" && s !== "REJECTED")');
    expect(ui).toContain('.filter((s) => s !== "REJECTED" || handle.status === "REJECTED")');
  });
  it("ghi nhận xuất toán nằm ở Tổng hợp cho quản lý, có xem trước và lý do bắt buộc", () => {
    expect(ui).toContain('{tab === "dashboard" && canManage && !deptView ? <details className="tc-details panel"><summary>Ghi nhận xuất toán theo file BHXH sau giám định</summary>');
    expect(ui).toContain('status: "REJECTED", note: xt.note');
    expect(ui).toContain("Ghi lý do xuất toán theo file BHXH (bắt buộc).");
  });
  it("cấu hình là tab riêng; thư viện chuyên đề đã bỏ (18/12/2026)", () => {
    expect(ui).not.toContain('setTab("topics")'); expect(ui).not.toContain("BhytTopicsPanel");
    expect(ui).toContain('onClick={() => setTab("config")}>Cấu hình</button>');
  });
});

describe("nhãn căn cứ pháp lý theo bảng đối chiếu văn bản", () => {
  it("danh mục quy tắc mang trạng thái căn cứ từ RULE_LEGAL", () => {
    const cat = buildRuleCatalog();
    expect(cat.length).toBeGreaterThan(0);
    for (const e of cat) expect(e.legal).toBe(legalStatusOf(e.code));
    const verified = cat.filter((e) => e.legal === "VERIFIED" && e.assurance.verification === "NEEDS_VERIFICATION");
    expect(verified.length).toBeGreaterThan(0); // trước đây các quy tắc này bị ghi nhầm “chưa xác minh căn cứ”
  });
  it("bảng quy tắc không còn nhãn gộp “chưa xác minh căn cứ” theo cờ cũ", () => {
    expect(rulesPanel).not.toContain("Cần đối chiếu — chưa xác minh căn cứ");
    expect(rulesPanel).toContain("Căn cứ: đã đối chiếu văn bản gốc");
    expect(ui).not.toContain('a.verification === "NEEDS_VERIFICATION" ? "; căn cứ pháp lý chưa xác minh trong hệ thống"');
  });
});
