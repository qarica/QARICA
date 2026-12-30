import { describe, expect, it } from "vitest";
import { itemCodeColumns, parseFlaggedLines, parseReviewLines } from "./bhyt-review-engine";

// File XML3 của BHXH: cột MA_VAT_TU có mặt nhưng rỗng hoàn toàn, mã thật nằm ở MA_CP (trước đây cả file bị bỏ: "Không có dòng hợp lệ").
const header = ["MA_LK", "MA_CP", "MA_VAT_TU", "TEN_CP", "SO_LUONG", "DON_GIA", "THANH_TIEN", "NGAY_YL", "MA_NHOM"];
const rows = [header, ["L1", "01.0175.0196", "", "Thận nhân tạo", "1", "588500", "588500", "2026-03-02", "1"], ["L2", "", "VT-9", "Vật tư", "2", "100", "200", "2026-03-02", "10"]];

describe("cột mã dịch vụ/thuốc/VTYT: lấy ô không rỗng đầu tiên trong các cột mã", () => {
  it("liệt kê mọi cột mã theo thứ tự ưu tiên bí danh (MA_VAT_TU trước MA_CP)", () => {
    expect(itemCodeColumns(header)).toEqual([2, 1]);
  });
  it("dòng có mã ở MA_CP vẫn đọc được dù MA_VAT_TU rỗng; dòng chỉ có MA_VAT_TU dùng MA_VAT_TU", () => {
    const r = parseReviewLines(rows);
    expect(r.skipped).toBe(0);
    expect(r.lines.map((l) => l.item_code)).toEqual(["01.0175.0196", "VT-9"]);
  });
  it("import file BHXH nêu sai sót giữ mã thật thay vì KHONG_MA", () => {
    expect(parseFlaggedLines(rows).lines.map((l) => l.item_code)).toEqual(["01.0175.0196", "VT-9"]);
  });
  it("dòng thiếu cả mã ca lẫn mã dịch vụ vẫn bị bỏ; thông báo lỗi nêu số dòng bị bỏ", async () => {
    expect(parseReviewLines([header, ["L3", "", "", "x", "1", "1", "1", "2026-03-02", "1"]]).skipped).toBe(1);
    const { readFileSync } = await import("node:fs");
    expect(importRouteSource()).toContain("dòng thiếu mã ca (MA_LK) hoặc mã dịch vụ/thuốc/VTYT");
  });
});

import { parseReviewLines as parseLinesForName, itemNameColumns } from "./bhyt-review-engine";
describe("tên dịch vụ lấy từ ô không rỗng đầu tiên (XML3: TEN_CP cho dịch vụ, TEN_VAT_TU trống)", () => {
  const header = ["MA_LK", "MA_CP", "MA_VAT_TU", "TEN_CP", "TEN_VAT_TU"];
  it("tên nằm ở TEN_CP khi TEN_VAT_TU trống; vật tư lấy TEN_VAT_TU", () => {
    expect(itemNameColumns(header)).toEqual([3, 4]); // thứ tự ưu tiên theo bảng bí danh; ô rỗng được bỏ qua
    const r = parseLinesForName([header, ["L1", "01.0001.0001", "", "Nội soi đại trực tràng ống mềm có sinh thiết", ""], ["L1", "", "VT01", "", "Kim sinh thiết"]]);
    expect(r.lines[0].item_name).toBe("Nội soi đại trực tràng ống mềm có sinh thiết");
    expect(r.lines[1].item_name).toBe("Kim sinh thiết");
  });
});

import { runDvktChecks } from "./bhyt-dvkt-rules";
import { importRouteSource } from "./bhyt-import-route-source";
describe("file XML3 thật: quy tắc theo tên dịch vụ chạy được (trước đây tên rỗng nên bị bỏ qua hoàn toàn)", () => {
  it("nội soi có sinh thiết + không sinh thiết cùng cơ quan, cùng ngày → bị bắt", () => {
    const h = ["MA_LK", "MA_CP", "MA_VAT_TU", "TEN_CP", "TEN_VAT_TU", "NGAY_YL", "MA_NHOM"];
    const parsed = parseLinesForName([h, ["L1", "A.1", "", "Nội soi thực quản dạ dày tá tràng ống mềm có sinh thiết", "", "202610100900", "3"], ["L1", "A.2", "", "Nội soi thực quản dạ dày tá tràng ống mềm không sinh thiết", "", "202610100930", "3"]]);
    expect(runDvktChecks(parsed.lines).map((f) => f.rule_code)).toContain("DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN");
  });
});
