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
  // Luồng 18/12/2026 thay luồng 17/12: không còn đổi trạng thái hay ghi xuất toán theo trạng thái REJECTED; xuất toán chọn theo dòng rồi duyệt cả lô.
  it("không còn đổi trạng thái hàng loạt hay hộp ghi nhận xuất toán kiểu cũ", () => {
    expect(ui).not.toContain("Đổi trạng thái hàng loạt");
    expect(ui).not.toContain("Ghi nhận xuất toán theo file BHXH sau giám định");
    expect(ui).not.toContain('status: "REJECTED"');
  });
  it("cấu hình là tab riêng; thư viện chuyên đề là tab riêng theo file (18/12/2026)", () => {
    expect(ui).toContain('onClick={() => setTab("topics")}>Chuyên đề</button>'); expect(ui).toMatch(/<BhytTopicsPanel [^>]*canManage=\{canManage\}[ />]/);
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
