import { describe, expect, it } from "vitest";
import { isBedDayLine, normDeptKey, runChecks, type ReviewLine } from "./bhyt-review-engine";
import { runNoticeChecks } from "./bhyt-notice-rules";

const line = (o: Partial<ReviewLine>): ReviewLine => ({ case_ref: "C1", department: null, icd: null, item_code: "X", item_name: null, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-01-01", ...o });
const ctx = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() };

describe("chỉ định lặp: không báo dòng giường theo ngày, tiền nguy cơ chỉ là phần lặp thêm", () => {
  it("giường nằm theo ngày lặp nhiều lần trong ca không bị báo", () => {
    const beds = Array.from({ length: 7 }, () => line({ item_code: "K03.NO1", group_code: "15", amount: 500 }));
    expect(runChecks(beds, ctx).filter((f) => f.rule_code === "DUPLICATE_ITEM")).toHaveLength(0);
    expect(isBedDayLine(line({ item_code: "K48.NO1", group_code: "15" }))).toBe(true);
    // mã dạng K48.NO1 KHÔNG tự nó là giường (K01/K48 là mã khoa/dịch vụ do từng cơ sở đặt); nhóm xác định không phải giường thì không phải giường dù tên có "giường"
    expect(isBedDayLine(line({ item_code: "K48.NO1" }))).toBe(false);
    expect(isBedDayLine(line({ item_code: "X", item_name: "Giường bệnh", group_code: "4" }))).toBe(false); expect(isBedDayLine(line({ item_code: "03.0001.0001", item_name: "Ngày giường bệnh nội khoa" }))).toBe(true);
    expect(isBedDayLine(line({ item_code: "24.0001.1714" }))).toBe(false);
  });
  it("dịch vụ khác lặp 3 lần: tiền nguy cơ = tổng trừ dòng đầu (không phải cả dòng đầu)", () => {
    const f = runChecks([line({ item_code: "02.0085.1778", amount: 200 }), line({ item_code: "02.0085.1778", amount: 200 }), line({ item_code: "02.0085.1778", amount: 200 })], ctx).filter((x) => x.rule_code === "DUPLICATE_ITEM");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBe(400);
  });
  it("dịch vụ răng (chương 16 hoặc tên trám/nhổ răng) lặp cùng buổi: vẫn cảnh báo nhưng không tính tiền, vì tính theo từng răng", () => {
    const at = { order_at: "2026-01-01T09:00" };
    const byCode = runChecks([line({ item_code: "16.0068.1031", amount: 200, ...at }), line({ item_code: "16.0068.1031", amount: 200, ...at })], ctx).filter((x) => x.rule_code === "DUPLICATE_ITEM");
    expect(byCode).toHaveLength(1); expect(byCode[0].amount_at_risk).toBeNull(); expect(byCode[0].description).toContain("từng răng");
    const byName = runChecks([line({ item_code: "RHM01", item_name: "Nhổ răng vĩnh viễn", amount: 200, ...at }), line({ item_code: "RHM01", item_name: "Nhổ răng vĩnh viễn", amount: 200, ...at })], ctx).filter((x) => x.rule_code === "DUPLICATE_ITEM");
    expect(byName[0].amount_at_risk).toBeNull();
    const other = runChecks([line({ item_code: "02.0085.1778", item_name: "Điện tim thường", amount: 200, ...at }), line({ item_code: "02.0085.1778", item_name: "Điện tim thường", amount: 200, ...at })], ctx).filter((x) => x.rule_code === "DUPLICATE_ITEM");
    expect(other[0].amount_at_risk).toBe(200);
  });
});
describe("siêu âm vùng cổ: 'cơ' không bị nhầm thành 'cổ'", () => {
  const us = (name: string) => line({ item_code: "18.0044.0001", item_name: name });
  const thyroid = line({ item_code: "18.0001.0001", item_name: "Siêu âm tuyến giáp" });
  it("phần mềm (da, tổ chức dưới da, cơ) cùng siêu âm giáp → không báo", () => {
    expect(runNoticeChecks([thyroid, us("Siêu âm phần mềm (da, tổ chức dưới da, cơ….)")]).filter((f) => f.rule_code === "THYROID_US_WITH_NECK_US")).toHaveLength(0);
  });
  it("hạch vùng cổ cùng siêu âm giáp → vẫn báo", () => {
    expect(runNoticeChecks([thyroid, us("Siêu âm hạch vùng cổ")]).filter((f) => f.rule_code === "THYROID_US_WITH_NECK_US")).toHaveLength(1);
    expect(runNoticeChecks([thyroid, us("Siêu âm phần mềm vùng cổ")]).filter((f) => f.rule_code === "THYROID_US_WITH_NECK_US")).toHaveLength(1);
  });
});
describe("HD + HDF cùng ngày không ước tính tiền (v2.1: bỏ quy tắc cùng tháng)", () => {
  it("cùng ngày không xác định tiền (chưa có căn cứ gốc); khác ngày cùng hồ sơ chỉ cảnh báo thấp, không tiền", () => {
    const hd = line({ item_code: "01.0175.0196", item_name: "Thận nhân tạo thường quy", order_date: "2026-06-01", amount: 588500 });
    const hdf = line({ item_code: "02.0209.0194", item_name: "Lọc máu HDF-Online (Hemodiafiltration Online)", order_date: "2026-06-12", amount: 1570000 });
    // 24/12/2026: khác ngày cùng hồ sơ chỉ còn cảnh báo thấp HD_WITH_HDF_SAME_CASE (BHXH có xuất toán dạng này), không tính tiền.
    expect(runNoticeChecks([hd, hdf]).map((f) => [f.rule_code, f.risk_level, f.amount_at_risk])).toEqual([["HD_WITH_HDF_SAME_CASE", "LOW", null]]);
    const d = runNoticeChecks([hd, { ...hdf, order_date: "2026-06-01" }]).filter((f) => f.rule_code === "HD_WITH_HDF_SAME_DAY");
    expect(d[0].amount_at_risk).toBeNull(); // W1-g1a: căn cứ "HDF thay một buổi HD" chưa đối chiếu được bản gốc → không tiền
  });
});
describe("khớp tên khoa", () => {
  it("bỏ dấu, bỏ tiền tố Khoa/Phòng/Đơn vị", () => {
    expect(normDeptKey("Khoa Ung bướu")).toBe(normDeptKey("ung bướu"));
    expect(normDeptKey("Đơn vị Lọc máu")).toBe("loc mau");
    expect(normDeptKey("Khoa Nội tổng quát")).not.toBe(normDeptKey("Khoa Ngoại tổng quát"));
  });
});
