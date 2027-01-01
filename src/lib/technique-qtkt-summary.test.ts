import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import qd201 from "@/data/qtkt/qd201-2014.json";
import { QTKT_LINKS, qtktKey, qtktSummariesFor } from "./technique-qtkt-summary";
import { buildPaySheet } from "./bhyt-pay-sheet";

describe("Tóm tắt QTKT QĐ 201/QĐ-BYT gắn vào DVKT trong Tra cứu", () => {
  it("đủ 53 quy trình, mỗi quy trình có chỉ định, chống chỉ định và các bước", () => {
    expect(qd201.procedures.map((p) => p.no)).toEqual(Array.from({ length: 53 }, (_, i) => i + 1));
    for (const p of qd201.procedures) {
      expect(p.title.length).toBeGreaterThan(5);
      expect(p.indications.length).toBeGreaterThan(0);
      expect(p.contraindications.length).toBeGreaterThan(0);
      expect(p.steps.length).toBeGreaterThan(2);
    }
  });
  it("chuẩn hóa mã tương đương, mã _GT và mã PL1 về cùng khóa", () => {
    expect(qtktKey("10.0507.0459_GT")).toBe("10.507");
    expect(qtktKey("03.3297.0491")).toBe("3.3297");
    expect(qtktKey("27.185")).toBe("27.185");
  });
  it("PTNS cắt đoạn ruột non lấy quy trình nội soi số 51, không lẫn quy trình mổ mở", () => {
    const s = qtktSummariesFor("27.0185.0457");
    expect(s.map((x) => x.no)).toEqual([51]);
    expect(s[0].qd).toBe("201/QĐ-BYT");
    expect(s[0].title).toMatch(/nội soi/i);
  });
  it("mổ mở không có quy trình cùng tên thì không gắn quy trình nội soi", () => {
    expect(qtktSummariesFor("10.506")).toEqual([]); // cắt ruột thừa đơn thuần (mổ mở)
    expect(qtktSummariesFor("10.621")).toEqual([]); // cắt túi mật (mổ mở)
    expect(qtktSummariesFor("99.999")).toEqual([]);
  });
  it("DVKT gồm hai phương pháp thì hiện cả hai quy trình", () => {
    expect(qtktSummariesFor("10.549").map((x) => x.no)).toEqual([7, 8]);
  });
  it("mọi số quy trình trong bảng liên kết đều có trong tài liệu", () => {
    const nos = new Set(qd201.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS)) for (const n of l.nos) expect(nos.has(n)).toBe(true);
  });
  it("phiếu DVKT mang quy trình sang thẻ hiển thị; thuốc không có", () => {
    const sheet = buildPaySheet({ kind: "DVKT", code: "27.0193.0457", name: "PTNS cắt đại tràng phải", approved: ["Khoa Ngoại"], qtkt: qtktSummariesFor("27.193") });
    expect(sheet.qtkt?.[0].no).toBe(36);
    expect(buildPaySheet({ kind: "THUOC", code: "40.1", name: "x" }).qtkt).toBeUndefined();
  });
  it("Tra cứu trả quy trình cho từng DVKT và thẻ phiếu hiện chỉ định, chống chỉ định, các bước", () => {
    const route = readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8");
    expect(route).toContain("qtkt: qtktSummariesFor(String(t.code))");
    const card = readFileSync("src/components/pay-sheet.tsx", "utf8");
    for (const t of ["Chỉ định", "Chống chỉ định", "Các bước tiến hành", "Quy trình kỹ thuật số"]) expect(card).toContain(t);
  });
  it("mọi quy trình đang gắn vào DVKT đều có số trang bản gốc đã đối chiếu, và thẻ hiện số trang", () => {
    const byNo = new Map(qd201.procedures.map((p) => [p.no, p as { no: number; page?: number }]));
    for (const l of Object.values(QTKT_LINKS)) for (const n of l.nos) expect(byNo.get(n)?.page, `quy trình ${n}`).toBeGreaterThan(5);
    expect(qtktSummariesFor("10.536")[0].page).toBe(12);
    expect(qtktSummariesFor("10.555")[0].title).toBe("Phẫu thuật áp xe cạnh hậu môn");
    expect(readFileSync("src/components/pay-sheet.tsx", "utf8")).toContain("trang ${p.page}");
  });
});
