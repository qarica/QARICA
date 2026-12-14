import { describe, it, expect } from "vitest";
import { pruneUnusedColumns } from "./bhyt-file-read";
import { locateColumns, parseReviewLines } from "./bhyt-review-engine";

describe("cột thành tiền: ưu tiên THANH_TIEN_BH hơn THANH_TIEN_BV", () => {
  it("file có cả BV và BH → chọn BH", () => {
    const h = ["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BV", "THANH_TIEN_BH"];
    expect(locateColumns(h).amount).toBe(3);
  });
  it("file chỉ có BV → vẫn dùng BV (không có cột tốt hơn)", () => {
    expect(locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BV"]).amount).toBe(2);
  });
  it("thành tiền trần + BH → chọn BH", () => {
    expect(locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN", "THANH_TIEN_BH"]).amount).toBe(3);
  });
  it("nhận cột MA_PTTT và T_TRANTT", () => {
    const c = locateColumns(["MA_LK", "TEN_DICH_VU", "THANH_TIEN_BH", "MA_PTTT", "MA_PTTT_QT", "T_TRANTT"]);
    expect(c.pay_method).toBe(3);
    expect(c.max_pay).toBe(5);
  });
});

describe("XML chi phí – tách đơn giá và nguồn thanh toán", () => {
  function parse(values: Record<string, string | number>) {
    const result = parseReviewLines(pruneUnusedColumns([
      ["MA_LK", "MA_DICH_VU", ...Object.keys(values)],
      ["C1", "DV1", ...Object.values(values)],
    ]));
    expect(result.missing).toEqual([]);
    expect(result.lines).toHaveLength(1);
    return result.lines[0];
  }

  it.each(["DON_GIA_BH", "DON_GIA_BHYT"])("ưu tiên %s khi đổi thứ tự cột", (key) => {
    const prices = { DON_GIA_BV: 180, DON_GIA: 130, [key]: 100 };
    for (const input of [prices, Object.fromEntries(Object.entries(prices).reverse())]) {
      expect(parse(input)).toMatchObject({ unit_price: 100, unit_price_basis: "BH" });
    }
  });
  it("không dùng giá BV thay ô BH trống hoặc bằng 0", () => {
    expect(parse({ DON_GIA_BV: 90, DON_GIA_BH: "" }).unit_price).toBeNull();
    expect(parse({ DON_GIA_BV: 90, DON_GIA_BH: 0 }).unit_price).toBe(0);
    expect(parse({ DON_GIA_BV: 90 })).toMatchObject({ unit_price: 90, unit_price_basis: "BV" });
  });
  const detail = { T_NGUONKHAC_NSNN: 2, T_NGUONKHAC_VTNN: 3, T_NGUONKHAC_VTTN: 4,
    T_NGUONKHAC_CL: 0, MA_PTTT_QT: "2", T_BHTT_GDV: 55 };
  it("chỉ có mã chi tiết thì để trống tổng và MA_PTTT", () => {
    expect(parse(detail)).toMatchObject({ other_source: null, fund_paid: null, pay_method: null,
      other_source_nsnn: 2, other_source_vtnn: 3, other_source_vttn: 4, other_source_cl: 0,
      payment_qt: "2", fund_paid_gdv: 55 });
  });
  it("đọc độc lập tổng, chi tiết và mã có số 0 đầu", () => {
    expect(parse({ ...detail, T_NGUONKHAC: 12, T_BHTT: 50, MA_PTTT: 1, MA_PTTT_QT: "001" }))
      .toMatchObject({ other_source: 12, fund_paid: 50, pay_method: "1", payment_qt: "001", fund_paid_gdv: 55 });
  });
});
