import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { findPayCap, vtytPayConditions, IOL_PAY_CAP } from "./bhyt-vtyt-pay-caps";
import { normHeader } from "./technique-sources";

describe("điều kiện thanh toán VTYT", () => {
  it("nhận mức trần Phụ lục 01 theo tên vật tư", () => {
    expect(findPayCap(normHeader("Khớp háng toàn phần không xi măng QUATTRO"))?.cap).toBe(45_000_000);
    expect(findPayCap(normHeader("Stent động mạch vành phủ thuốc Xience"))?.stt).toBe(144);
    expect(findPayCap(normHeader("Xi măng cột sống Spinefix"))).toBeNull();
  });
  it("gộp phần riêng của danh mục thầu và phần chung theo văn bản", () => {
    const lines = vtytPayConditions({ name: "Stent động mạch vành phủ thuốc", status: "ACTIVE", valid_to: "2027-08-14", payment_rule: "Thanh toán theo giá trúng thầu", pay_ratio: 50, dvkt_codes: ["02.0123.0001"] });
    const labels = lines.map((l) => l.label);
    expect(labels).toEqual(["Thầu", "Quy định trong danh mục thầu", "Tỷ lệ thanh toán", "Kỹ thuật đi kèm", "Mức quỹ thanh toán tối đa", "Đặt nhiều stent", "Trần chung"]);
    expect(lines[0].text).toContain("14/08/2027");
    expect(lines.every((l) => l.source.length > 0)).toBe(true);
  });
  it("thủy tinh thể nhân tạo có mức 3 triệu, vật tư thường chỉ có trần chung", () => {
    expect(vtytPayConditions({ name: "Thủy tinh thể nhân tạo đơn tiêu" }).some((l) => l.text.includes(IOL_PAY_CAP.toLocaleString("vi-VN")))).toBe(true);
    expect(vtytPayConditions({ name: "Bơm tiêm 5ml" }).map((l) => l.label)).toEqual(["Trần chung"]);
  });
  it("quy tắc rà soát và màn tra cứu dùng chung một bảng mức trần", () => {
    const rules = readFileSync(new URL("./bhyt-lab-drug-rules.ts", import.meta.url), "utf8");
    expect(rules).toContain('from "./bhyt-vtyt-pay-caps"');
    expect(rules).not.toMatch(/const STENT_PAY_CAPS/);
    const sheet = readFileSync(new URL("../components/pay-sheet.tsx", import.meta.url), "utf8");
    expect(sheet).toContain("<VtytPayDetail item={c.vtyt} />");
    const look = readFileSync(new URL("../components/bhyt-check-case-panel.tsx", import.meta.url), "utf8");
    expect(look).toContain('{ kind: "VTYT", code: r.code, name: r.name ?? r.code, tender: r.vtyt ?? null }');
  });
});
