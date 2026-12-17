import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { isKnownIcdCategory } from "./bhyt-icd10-categories";

/**
 * Mã ICD dùng trong logic quy tắc phải thuộc danh mục ICD-10 đã có (WHO 2010 + bổ sung trong `bhyt-icd10-categories.ts`).
 * LƯU Ý: danh mục chính thức áp dụng tại Việt Nam là ICD-10 theo QĐ 4469/QĐ-BYT (28/10/2020); file danh mục 4 ký tự của quyết định này
 * KHÔNG tải được từ nguồn được phép (trang kcb.vn trả 404; icd10.kcb.vn từ chối công cụ tự động — không vượt qua), nên kiểm tra ở đây chỉ ở mức nhóm 3 ký tự.
 * Mã 4 ký tự (vd G61.0, R04.2) và ý nghĩa lâm sàng của từng mã trong từng quy tắc CHƯA đối chiếu với bản Việt Nam — quy tắc dùng mã ICD luôn chỉ là chỉ báo, thiếu/không khớp → "cần đối chiếu".
 * Các nhóm dưới đây KHÔNG có trong tập 3 ký tự nhưng đang nằm trong danh sách của quy tắc; ghi nhận minh bạch, không tự sửa khi chưa có bản Việt Nam.
 */
const KNOWN_OUTSIDE_SET: Record<string, string> = {
  F96: "không có trong ICD-10 WHO 2010 (bản mở rộng?) — chưa xác minh với QĐ 4469",
  F97: "không có trong ICD-10 WHO 2010 — chưa xác minh với QĐ 4469",
  "Z69.64": "không có trong ICD-10 WHO 2010 — chưa xác minh với QĐ 4469",
  "Z69.65": "không có trong ICD-10 WHO 2010 — chưa xác minh với QĐ 4469",
  B14: "mã nguồn thuốc (atorvastatin) không phải nhóm ICD-10 có thật; đã loại khỏi dữ liệu, chờ khoa Dược",
  U12: "ICD-10 WHO cập nhật 2020+ (tác dụng ngoại ý vắc xin COVID-19); chưa xác minh với QĐ 4469",
  G89: "chỉ có trong ICD-10-CM (Hoa Kỳ), không có trong ICD-10 WHO/Việt Nam; không khớp dữ liệu Việt Nam, cần khoa Dược/chuyên môn xác nhận",
};

describe("mã ICD trong logic quy tắc", () => {
  const found = new Map<string, Set<string>>();
  for (const f of readdirSync("src/lib").filter((x) => x.startsWith("bhyt-") && x.endsWith(".ts") && !x.includes(".test.") && !x.includes("generated") && x !== "bhyt-icd10-categories.ts")) {
    const s = readFileSync(`src/lib/${f}`, "utf8");
    for (const m of s.matchAll(/"([A-Z]\d{2}(?:\.\d{1,2})?(?:~[A-Z]\d{2}(?:\.\d{1,2})?)?)"/g)) for (const c of m[1].split("~")) if (!isKnownIcdCategory(c)) (found.get(c) ?? found.set(c, new Set()).get(c)!).add(f);
  }
  it("mọi nhóm ICD không có trong tập đã biết phải được ghi nhận có lý do (không được thêm mã lạ im lặng)", () => {
    const unknown = [...found.keys()].filter((c) => !(c in KNOWN_OUTSIDE_SET) && !(c.slice(0, 3) in KNOWN_OUTSIDE_SET));
    expect(unknown).toEqual([]);
  });
});
