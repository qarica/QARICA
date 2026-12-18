import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { icdCodesOf, icdEditionForVisitEnd, icdFlags2026, isIcdCancelled2026, isIcdInEdition, normalizeIcd } from "./bhyt-icd10-vn";
import { icdMatches } from "./bhyt-review-engine";

/**
 * Đối chiếu mã ICD trong logic các quy tắc với danh mục ICD-10 Việt Nam theo thời kỳ.
 * Nguồn 2026: Phụ lục TT 06/2026/TT-BYT (datafiles.chinhphu.vn/cpp/files/vbpq/2026/4/06-byt-kem.pdf), hiệu lực 01/07/2026;
 * Điều 6: xét theo NGÀY KẾT THÚC lượt KCB; mã đã ghi trong hồ sơ cũ vẫn có giá trị (không hồi tố).
 * Nguồn 2020 (QĐ 4469/QĐ-BYT + QĐ 98/2022): chưa tải được bản gốc, dùng bản đóng băng "2020-legacy" của FHIR VN Core (nguồn thứ cấp).
 */
// Mẫu không khớp mã nào của cả hai danh mục: vô hiệu về thực thi (prefix không khớp gì); ghi nhận lý do, KHÔNG tự đoán mã thay thế.
const DOCUMENTED_NO_MATCH: Record<string, string> = {
  "K51.1": "mã bị huỷ ở bản 2026 (cột trạng thái FHIR) và không có ở bản 2020 của Việt Nam; thuốc chống chỉ định đã có K51 nhóm cha → dữ liệu thuốc chờ khoa Dược",
  "I78.3": "không có trong cả hai danh mục (I78 chỉ có .0/.1/.8/.9)",
  "Z22.5": "không có trong danh mục 2020 và 2026 (đã bị huỷ ở 2026); điều kiện xét nghiệm HBsAg/HCV nhanh vẫn có B15~B19, K70~K77, C22, Z11.5, O98.4, Z20.5",
  "G56.4": "mã bị huỷ ở 2026, không có ở 2020; điều kiện bồn xoáy vẫn có M89.0, G90.5, T87.3, T87.6",
  "R19.7": "không có trong cả hai danh mục; điều kiện Clostridium vẫn có A04, A09, K52, K59.1",
  B14: "mã nguồn thuốc (atorvastatin) không phải nhóm ICD-10; chờ khoa Dược",
  G89: "không có trong ICD-10 Việt Nam (chỉ ICD-10-CM Hoa Kỳ); không tự đoán mã thay thế, chờ khoa Dược/chuyên môn",
  "D75.2": "mã bị huỷ ở 2026, không có ở 2020 → đã gỡ khỏi danh sách (thuần dọn, không đổi hành vi)",
};

const patterns = () => {
  const found = new Map<string, Set<string>>();
  for (const f of readdirSync("src/lib").filter((x) => x.startsWith("bhyt-") && x.endsWith(".ts") && !x.includes(".test.") && !x.includes("generated") && !x.includes("icd10"))) {
    const s = readFileSync(`src/lib/${f}`, "utf8");
    for (const m of s.matchAll(/"([A-Z]\d{1,2}(?:\.\d{1,2})?(?:~[A-Z]\d{2}(?:\.\d{1,2})?)?)"/g)) (found.get(m[1]) ?? found.set(m[1], new Set()).get(m[1])!).add(f);
  }
  return found;
};

describe("danh mục ICD-10 VN theo thời kỳ (TT 06/2026 Điều 5–6)", () => {
  it("chọn bản theo ngày KẾT THÚC lượt KCB, không hồi tố; thiếu ngày → không quyết định", () => {
    expect(icdEditionForVisitEnd("2026-06-30")).toBe("2020");
    expect(icdEditionForVisitEnd("2026-07-01")).toBe("2026");
    expect(icdEditionForVisitEnd("2026-07-01T08:00")).toBe("2026");
    expect(icdEditionForVisitEnd(null)).toBeNull();
    expect(icdEditionForVisitEnd("")).toBeNull();
  });
  it("quy mô danh mục khớp phụ lục (2026 có 15.844 mã hiệu lực, 208 huỷ; 2020: 15.617)", () => {
    expect(icdCodesOf("2026").size).toBe(15844);
    expect(icdCodesOf("2020").size).toBe(15617);
  });
  it("mã dùng trong ca kiểm thử nhạy cảm tồn tại đúng ở từng bản", () => {
    for (const c of ["R65.2", "R65.1", "R57.2", "A41.9", "U12", "I23.6", "M05", "M32", "M34"]) expect(isIcdInEdition(c, "2026"), c).toBe(true);
    expect(isIcdInEdition("A000", "2026")).toBe(true); // chuẩn hóa A000 → A00.0
    expect(normalizeIcd("g61.0†")).toBe("G61.0");
    for (const c of ["F96", "F97", "Z69.64", "Z69.65", "B14", "G89"]) expect(isIcdInEdition(c, "2026") || isIcdInEdition(c, "2020"), c).toBe(false);
    expect(isIcdCancelled2026("Z22.5")).toBe(true);
    expect(icdFlags2026("F32").supersededBySpecific).toBe(true);
  });
  it("mọi mẫu ICD trong logic khớp ≥1 mã của ít nhất một bản; mẫu không khớp phải có ghi chú", () => {
    const miss: string[] = [];
    const a26 = [...icdCodesOf("2026")], l20 = [...icdCodesOf("2020")];
    for (const [p, fs] of patterns()) {
      if (a26.some((c) => icdMatches(c, p)) || l20.some((c) => icdMatches(c, p))) continue;
      if (!(p in DOCUMENTED_NO_MATCH)) miss.push(`${p} (${[...fs].join(",")})`);
    }
    expect(miss).toEqual([]);
  });
  it("ghi chú không còn lỗi thời: mẫu đã ghi nhận 'không khớp' vẫn đúng là không khớp", () => {
    const a26 = [...icdCodesOf("2026")], l20 = [...icdCodesOf("2020")];
    for (const p of Object.keys(DOCUMENTED_NO_MATCH)) expect(a26.some((c) => icdMatches(c, p)) || l20.some((c) => icdMatches(c, p)), p).toBe(false);
  });
});
