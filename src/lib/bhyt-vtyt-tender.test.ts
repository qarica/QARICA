import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseReferenceRows } from "./bhyt-reference-data";
import { matchTender, normalizeTenderDate, parsePaymentRule, parseTenderRef, splitBrandCodes, summarizeTender, tenderPreviewStats, tenderStatus, type TenderItem } from "./bhyt-vtyt-tender";

const HEADER = ["STT", "MA_VAT_TU", "NHOM_VAT_TU", "TEN_VAT_TU", "MA_HIEU", "QUY_CACH", "HANG_SX", "NUOC_SX", "DON_VI_TINH", "DON_GIA", "DON_GIA_BH", "TYLE_TT_BH", "SO_LUONG", "DINH_MUC", "NHA_THAU", "TT_THAU", "TU_NGAY", "DEN_NGAY", "MA_CSKCB", "LOAI_THAU", "SỐ LƯỢNG TRÚNG THẦU", "DVKT", "Mã nhóm", "STT Thông tư 04", "Quy định thanh toán"];
const row = (o: Record<string, unknown>) => HEADER.map((h) => (h in o ? o[h] : null));

describe("chuẩn hóa ngày thầu", () => {
  it("nhận YYYYMMDD ở dạng chuỗi, số, số thực lưu dạng chuỗi và ngày hiển thị", () => {
    expect(normalizeTenderDate("20260804")).toBe("2026-08-04");
    expect(normalizeTenderDate(20260804)).toBe("2026-08-04");
    expect(normalizeTenderDate("20260804.0")).toBe("2026-08-04");
    expect(normalizeTenderDate("2026-08-04")).toBe("2026-08-04");
    expect(normalizeTenderDate("04/08/2026")).toBe("2026-08-04");
  });
  it("từ chối ngày không tồn tại hoặc rỗng", () => {
    expect(normalizeTenderDate("20260231")).toBeNull();
    expect(normalizeTenderDate("20261301")).toBeNull();
    expect(normalizeTenderDate("abc")).toBeNull();
    expect(normalizeTenderDate("")).toBeNull();
    expect(normalizeTenderDate(null)).toBeNull();
  });
});

describe("thông tin thầu và quy định thanh toán", () => {
  it("tách số quyết định, gói, nhóm, năm và giữ chuỗi gốc", () => {
    expect(parseTenderRef("343/QĐ-BV.79037;G0;N0;2025")).toEqual({ tender_ref: "343/QĐ-BV.79037;G0;N0;2025", tender_decision: "343/QĐ-BV.79037", tender_package: "G0", tender_lot: "N0", tender_year: "2025" });
  });
  it("giá trị 0/trống = không có quy định; khuôn Mức thanh toán tách được mức trần, vẫn giữ nguyên văn", () => {
    expect(parsePaymentRule(0).payment_rule).toBeNull();
    expect(parsePaymentRule("0.0").payment_rule).toBeNull();
    expect(parsePaymentRule("").payment_rule).toBeNull();
    expect(parsePaymentRule("Mức thanh toán 45.000.000 đồng/1bộ.")).toEqual({ payment_rule: "Mức thanh toán 45.000.000 đồng/1bộ.", payment_cap: 45000000, payment_cap_unit: "1bộ" });
    expect(parsePaymentRule("Không thanh toán riêng khi dùng cùng gói")).toEqual({ payment_rule: "Không thanh toán riêng khi dùng cùng gói", payment_cap: null, payment_cap_unit: null });
  });
  it("MA_HIEU nhiều giá trị được tách để tìm kiếm nhưng giữ nguyên ô gốc", () => {
    expect(splitBrandCodes("TRIEEA28MT\nTRIEEA31MT\nTRIEEA33MT")).toEqual(["TRIEEA28MT", "TRIEEA31MT", "TRIEEA33MT"]);
  });
});

describe("hiệu lực thầu và đối chiếu theo ngày", () => {
  const g0: TenderItem = { code: "N08.1", valid_from: "2025-09-03", valid_to: "2026-09-03", attrs: { price: 9800000 } };
  const g1: TenderItem = { code: "N08.1", valid_from: "2026-05-09", valid_to: "2027-06-18", attrs: { price: 9500000 } };
  it("trạng thái theo ngày", () => {
    expect(tenderStatus(g0, "2026-01-01")).toBe("ACTIVE");
    expect(tenderStatus(g0, "2026-12-12")).toBe("EXPIRED");
    expect(tenderStatus(g0, "2025-01-01")).toBe("UPCOMING");
    expect(tenderStatus({ valid_from: null, valid_to: null }, "2026-01-01")).toBe("UNKNOWN");
  });
  it("một giai đoạn còn hiệu lực: chọn đúng dòng đó", () => {
    const m = matchTender([g0, g1], "n08.1", "2026-01-01");
    expect(m.matches).toEqual([g0]); expect(m.outside_validity).toBe(false); expect(m.multiple_prices).toBe(false);
  });
  it("hiệu lực chồng lấn và đơn giá khác nhau: trả cả hai và báo nhiều giá, không tự chọn một giá", () => {
    const m = matchTender([g0, g1], "N08.1", "2026-06-01");
    expect(m.matches).toHaveLength(2); expect(m.multiple_prices).toBe(true);
  });
  it("ngày ngoài mọi khoảng thầu: trả dòng gần nhất và đánh dấu ngoài hiệu lực", () => {
    const m = matchTender([g0, g1], "N08.1", "2028-01-01");
    expect(m.outside_validity).toBe(true); expect(m.matches).toEqual([g1]);
  });
  it("mã không có trong danh mục thầu thì không kết luận gì", () => {
    expect(matchTender([g0], "KHAC", "2026-01-01").found).toBe(false);
  });
  it("tóm tắt cho giao diện bỏ danh sách DVKT dài, chỉ giữ số lượng", () => {
    const s = summarizeTender({ ...g0, attrs: { ...g0.attrs, dvkt: ["a", "b", "c"], supplier: "Công ty A" } }, "2026-01-01");
    expect(s.dvkt_count).toBe(3); expect(s.supplier).toBe("Công ty A"); expect(s.status).toBe("ACTIVE");
    expect(JSON.stringify(s)).not.toContain('"dvkt"');
  });
});

describe("nhập danh mục VTYT trúng thầu từ file Excel", () => {
  const rows: unknown[][] = [
    HEADER,
    row({ STT: 1, MA_VAT_TU: "N08.00.010.1712.175.0021", NHOM_VAT_TU: "Băng đạn", TEN_VAT_TU: "Băng ghim nội soi", MA_HIEU: "EGIA45AVM", DON_GIA: 5500000, DON_GIA_BH: 5500000, TYLE_TT_BH: 100, NHA_THAU: "Công ty A", TT_THAU: "343/QĐ-BV.79037;G0;N0;2025", TU_NGAY: "20250903", DEN_NGAY: "20260903", MA_CSKCB: "79463", DVKT: "03.2645.0441;03.2647.0446", "Quy định thanh toán": 0 }),
    row({ STT: 2, MA_VAT_TU: "N08.00.010.1712.175.0021", NHOM_VAT_TU: "Băng đạn", TEN_VAT_TU: "Băng ghim nội soi", MA_HIEU: "EGIA45AVM", DON_GIA: 5500000, DON_GIA_BH: 5500000, TYLE_TT_BH: 100, NHA_THAU: "Công ty A", TT_THAU: "3455/QĐ-BVĐHYD.79431;G1;N0;2025", TU_NGAY: "20260509", DEN_NGAY: "20270618.0", MA_CSKCB: "79463" }),
    row({ STT: 3, MA_VAT_TU: "N06.04.051.3884.1", TEN_VAT_TU: "Khớp háng", MA_HIEU: "TRIEEA28MT\nTRIEEA31MT", DON_GIA: 92975000, DON_GIA_BH: 45000000, TYLE_TT_BH: 100, TU_NGAY: "20250101", DEN_NGAY: "20251231", MA_CSKCB: "79462", "Quy định thanh toán": "Mức thanh toán 45.000.000 đồng/1bộ." }),
    row({ STT: 4 }),
    row({ STT: 5, TU_NGAY: "20260101" }),
    row({ STT: 6, MA_VAT_TU: "N01", TEN_VAT_TU: "Lỗi ngày", TU_NGAY: "20261301", DEN_NGAY: "xyz" }),
  ];
  const p = parseReferenceRows("VTYT_TENDER", rows);
  it("đọc đúng số dòng, bỏ dòng trống chỉ có công thức/số thứ tự và không tính là lỗi", () => {
    expect(p.missing).toEqual([]); expect(p.items).toHaveLength(4); expect(p.blank).toBe(2); expect(p.skipped).toBe(0);
  });
  it("chuẩn hóa ngày (kể cả số thực 20270618.0) vào valid_from/valid_to và đếm ngày lỗi", () => {
    expect(p.items[0].valid_from).toBe("2025-09-03"); expect(p.items[1].valid_to).toBe("2027-06-18");
    expect(p.bad_dates).toBe(1); expect(p.items[3].valid_from).toBeNull();
  });
  it("lưu đủ thông tin thầu, giá thầu khác giá BHYT, mã cơ sở từng dòng và nguyên văn quy định thanh toán", () => {
    const a = p.items[0].attrs;
    expect(a).toMatchObject({ price: 5500000, price_bh: 5500000, pay_ratio: 100, supplier: "Công ty A", tender_package: "G0", facility_code: "79463", dvkt: ["03.2645.0441", "03.2647.0446"] });
    expect(a.payment_rule).toBeUndefined();
    const c = p.items[2].attrs;
    expect(c).toMatchObject({ price: 92975000, price_bh: 45000000, facility_code: "79462", payment_cap: 45000000, payment_rule: "Mức thanh toán 45.000.000 đồng/1bộ." });
    expect(c.brand_codes).toBe("TRIEEA28MT\nTRIEEA31MT"); expect(c.brand_list).toEqual(["TRIEEA28MT", "TRIEEA31MT"]);
  });
  it("cùng một mã ở hai giai đoạn thầu là hai dòng khác khóa (mã + tên + ngày bắt đầu)", () => {
    const keys = new Set(p.items.map((i) => `${i.code}|${i.name_key}|${i.valid_from}`));
    expect(keys.size).toBe(p.items.length);
  });
  it("số liệu xem trước: còn hiệu lực / hết hạn / mã trùng", () => {
    const st = tenderPreviewStats(p.items, "2026-12-12", { blank: p.blank ?? 0, bad_dates: p.bad_dates ?? 0 });
    expect(st).toMatchObject({ total: 4, active: 1, expired: 2, unknown: 1, distinct_codes: 3, duplicate_codes: 1, duplicate_rows: 2, blank_rows: 2, bad_dates: 1 });
  });
  it("thiếu cột mã vật tư thì báo thiếu cột", () => {
    expect(parseReferenceRows("VTYT_TENDER", [["TEN_VAT_TU", "DON_GIA"], ["x", 1]]).missing).toEqual(["code"]);
  });
});

describe("danh mục thầu nối vào hệ thống (kiểm tra mã nguồn)", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("dùng chung bảng tham chiếu, kind riêng để không bật nhầm REF_VTYT_NOT_IN_CATALOG", () => {
    const m = read("supabase/migrations/20261212000003_bhyt_vtyt_tender_cost_type_v1.sql");
    expect(m).toContain("'VTYT_TENDER'"); expect(m).toContain("cost_type");
    expect(m).not.toContain("create table");
    expect(read("src/lib/bhyt-reference-rules.ts")).toContain('by("VTYT_CATALOG")');
  });
  it("tra cứu nhanh tìm theo mã, tên và mã hiệu", () => {
    const r = read("src/app/api/bhyt-review/lookup/route.ts");
    expect(r).toContain('"VTYT_TENDER"'); expect(r).toContain("attrs->>brand_codes.ilike");
  });
  it("sổ rà soát chỉ gắn thông tin thầu cho người xem toàn viện", () => {
    const r = read("src/app/api/bhyt-review/route.ts");
    expect(r).toContain("if (ctx.scope.all) {\n    const codes"); expect(r).toContain("matchTender");
  });
  it("quyền nhập/xóa danh mục vẫn là bhyt_review.manage, đọc là view", () => {
    const r = read("src/app/api/bhyt-review/reference/route.ts");
    expect(r.match(/bhytApiContext\("bhyt_review\.manage"\)/g)?.length).toBeGreaterThanOrEqual(3);
    expect(r).toContain('bhytApiContext("bhyt_review.view")');
  });
});

import { facilityCodeStats, isFacilityCode } from "./bhyt-vtyt-tender";
describe("mã cơ sở KCB lệch trong file", () => {
  it("thống kê theo từng mã để người nhập phát hiện mã gõ sai, không tự sửa", () => {
    const items = [{ attrs: { facility_code: "79463" } }, { attrs: { facility_code: "79463" } }, { attrs: { facility_code: "79462" } }, { attrs: {} }];
    expect(facilityCodeStats(items)).toEqual([{ code: "79463", rows: 2 }, { code: "79462", rows: 1 }, { code: "(trống)", rows: 1 }]);
  });
  it("mã cơ sở nhập tay phải là 3–12 ký tự chữ/số", () => {
    expect(isFacilityCode("79463")).toBe(true); expect(isFacilityCode("79 463")).toBe(false); expect(isFacilityCode("")).toBe(false);
  });
  it("API và panel nối xem trước + mã cơ sở chung", () => {
    const r = readFileSync("src/app/api/bhyt-review/reference/route.ts", "utf8");
    expect(r).toContain("tenderPreviewStats"); expect(r).toContain('form?.get("facility_code")');
    const p = readFileSync("src/components/bhyt-reference-panel.tsx", "utf8");
    expect(p).toContain("Mã cơ sở KCB chung"); expect(p).toContain("preview.tender");
  });
});
