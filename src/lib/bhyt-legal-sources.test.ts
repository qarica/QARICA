import { describe, expect, it } from "vitest";
import { LEGAL_SOURCES, canSupportDeduction, sourceById } from "./bhyt-legal-sources";
import { TT24_2025_EFFECTIVE } from "./bhyt-legal-versions";
import { RULE_LEGAL } from "./bhyt-rule-legal";

describe("kho nguồn tham chiếu BHYT", () => {
  it("mã nguồn duy nhất; có số hiệu và tên", () => {
    expect(new Set(LEGAL_SOURCES.map((s) => s.id)).size).toBe(LEGAL_SOURCES.length);
    for (const s of LEGAL_SOURCES) { expect(s.number.length).toBeGreaterThan(0); expect(s.title.length).toBeGreaterThan(0); }
  });
  it("không đánh đồng nguồn: chỉ LAW đã đọc bản gốc có điều khoản mới đủ làm căn cứ kết luận xuất toán", () => {
    for (const s of LEGAL_SOURCES) {
      if (canSupportDeduction(s)) { expect(s.kind).toBe("LAW"); expect(s.status).toBe("READ_ORIGINAL"); expect(s.clauses_read.length).toBeGreaterThan(0); }
      if (s.kind !== "LAW") expect(canSupportDeduction(s)).toBe(false);
      if (s.status === "NOT_ACCESSED" || s.status === "IDENTIFIED_ONLY") expect(canSupportDeduction(s)).toBe(false);
    }
  });
  it("hai công văn tiền giường chưa xác thực KHÔNG được dùng làm căn cứ", () => {
    for (const id of ["CV_8216", "CV_4262", "CV_644"]) { const s = sourceById(id)!; expect(s.kind).toBe("UNVERIFIED"); expect(canSupportDeduction(s)).toBe(false); }
  });
  it("không bịa ngày: ngày ban hành/hiệu lực có mặt phải đúng định dạng ISO", () => {
    for (const s of LEGAL_SOURCES) for (const d of [s.issued, s.effective_from, s.effective_to, s.checked_on]) if (d) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("mọi văn bản được dẫn trong bhyt-rule-legal đều có mặt trong kho (theo số hiệu)", () => {
    const nums = ["39/2024", "17/VBHN", "3556", "1804", "25/2026"];
    const all = Object.values(RULE_LEGAL).flat().map((b) => b.source).join(" ");
    for (const n of nums) if (all.includes(n)) expect(LEGAL_SOURCES.some((s) => s.number.includes(n))).toBe(true);
  });
  it("chuẩn dữ liệu (QĐ 130/3176/4750/3556/1804/5937) không mặc nhiên là căn cứ xuất toán dù đã đọc bản gốc", () => {
    for (const id of ["QD_130", "QD_4750", "QD_3176", "QD_3556", "QD_1804", "QD_5937"]) expect(canSupportDeduction(sourceById(id)!)).toBe(false);
    expect(sourceById("QD_3556")!.status).toBe("READ_ORIGINAL");
  });
  it("chỉ văn bản vai trò điều kiện thanh toán, đã đọc bản gốc mới đủ làm căn cứ: NĐ 188/2025, TT 39/2024, TT 24/2025, VBHN 14", () => {
    expect(LEGAL_SOURCES.filter(canSupportDeduction).map((s) => s.id).sort()).toEqual(["ND_188_2025", "TT_24_2025", "TT_39_2024", "VBHN_14"]);
  });
  it("TT 24/2025: hiệu lực 01/9/2025 theo Điều 2 (VBHN 14 phần mở đầu ghi 30/6 — mâu thuẫn được ghi nhận), có điều khoản chuyển tiếp", () => {
    const t = sourceById("TT_24_2025")!;
    expect(t.effective_from).toBe(TT24_2025_EFFECTIVE);
    expect(t.transition).toMatch(/TOÀN BỘ đợt điều trị/);
    expect(sourceById("VBHN_14")!.transition).toMatch(/30\/6\/2025/);
  });
});
