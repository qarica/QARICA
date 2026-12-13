import { describe, expect, it } from "vitest";
import { isFoldingBedCode, parseBedCode, physicalBedKey, splitBedCodes } from "./bhyt-bed-code";

describe("MA_GIUONG theo QĐ 3556 (X.Y.ZZZ) và chuẩn cũ (H/T/C/K + 3 số)", () => {
  it("chuẩn cũ H/T/C/K###", () => {
    expect(parseBedCode("H001")).toMatchObject({ format: "LEGACY", plan: "H", seq: "001", bedType: null });
    expect(parseBedCode("k012")).toMatchObject({ plan: "K" });
    expect(isFoldingBedCode("K001")).toBe(true);
    expect(isFoldingBedCode("H001")).toBe(false);
  });
  it("chuẩn 3556: loại giường 1–4, hậu tố khoa mượn giường", () => {
    expect(parseBedCode("H.4.020")).toMatchObject({ format: "V3556", plan: "H", bedType: 4, seq: "020", lendingDept: null });
    expect(parseBedCode("H.4.020.K03")).toMatchObject({ lendingDept: "K03" });
    expect(parseBedCode("T.1.001")).toMatchObject({ plan: "T", bedType: 1 });
    expect(parseBedCode("C.4.001")).toBeNull(); // C không còn trong chuẩn 3556
    expect(parseBedCode("H.5.001")).toBeNull();
    // băng ca/giường gấp theo 3556 không nhận diện bằng mã
    expect(isFoldingBedCode("H.4.001")).toBe(false);
  });
  it("nhiều giường / rỗng", () => {
    expect(splitBedCodes("H001;H002")).toEqual(["H001", "H002"]);
    expect(parseBedCode("H001;H002")).toBeNull();
    expect(parseBedCode("")).toBeNull();
  });
  it("khóa giường vật lý: khoa mượn giường là khoa sở hữu; nhiều giường/thiếu khoa → null", () => {
    expect(physicalBedKey("H.4.020.K03", "K05")).toBe(physicalBedKey("H.4.020", "K03"));
    expect(physicalBedKey("H001", "A")).not.toBe(physicalBedKey("H001", "B")); // cùng mã giường khác khoa là hai giường khác nhau
    expect(physicalBedKey("H001;H002", "A")).toBeNull();
    expect(physicalBedKey("H001", null)).toBeNull();
  });
});
