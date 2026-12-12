import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { catalogKey, catalogToTenderItem, isFacilityCode, parseVtytCatalogRows } from "./bhyt-vtyt-catalog";
import { matchTender, normalizeTenderDate, parsePaymentRule, parseTenderRef, summarizeTender, tenderStatus, type TenderItem } from "./bhyt-vtyt-tender";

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
  it("tóm tắt cho giao diện giữ danh sách DVKT và tách các dòng MA_HIEU", () => {
    const s = summarizeTender({ ...g0, attrs: { ...g0.attrs, dvkt: ["a", "b", "c"], supplier: "Công ty A" } }, "2026-01-01");
    expect(s.dvkt_count).toBe(3); expect(s.dvkt_codes).toEqual(["a", "b", "c"]); expect(s.supplier).toBe("Công ty A"); expect(s.status).toBe("ACTIVE");
    expect(summarizeTender({ ...g0, attrs: { brand_codes: "X1\nX2" } }, "2026-01-01").ma_hieu_lines).toEqual(["X1", "X2"]);
  });
});

describe("nhập danh mục VTYT thầu vào bảng bhyt_vtyt_catalog", () => {
  const rows: unknown[][] = [
    HEADER,
    ...Array.from({ length: 9 }, (_, i) => row({ STT: i + 1, MA_VAT_TU: `N08.00.010.1712.${i}`, NHOM_VAT_TU: "Băng đạn", TEN_VAT_TU: `Băng ghim ${i}`, MA_HIEU: "EGIA45AVM", DON_GIA: 5500000, DON_GIA_BH: 5000000, TYLE_TT_BH: 100, NHA_THAU: "Công ty A", TT_THAU: "343/QĐ-BV.79037;G0;N0;2025", TU_NGAY: "20250903", DEN_NGAY: i === 0 ? "20260903" : "20270903.0", MA_CSKCB: "79463", DVKT: "03.2645.0441;03.2647.0446_GT", "Quy định thanh toán": 0 })),
    row({ STT: 10, MA_VAT_TU: "N08.00.010.1712.0", TEN_VAT_TU: "Trùng khóa", MA_HIEU: "EGIA45AVM", TT_THAU: "343/QĐ-BV.79037;G0;N0;2025", TU_NGAY: "20250903", MA_CSKCB: "79463" }),
    row({ STT: 11, MA_VAT_TU: "N06.04.051.3884.1", TEN_VAT_TU: "Khớp háng", MA_HIEU: "TRIEEA28MT\nTRIEEA31MT", DON_GIA: 92975000, DON_GIA_BH: 45000000, TU_NGAY: "20250101", DEN_NGAY: "20251231", MA_CSKCB: "79462", "Quy định thanh toán": "Mức thanh toán 45.000.000 đồng/1bộ." }),
    row({ STT: 12 }),
    row({ STT: 13, TU_NGAY: "20260101" }),
    row({ STT: 14, MA_VAT_TU: "N01", TEN_VAT_TU: "Lỗi ngày", TU_NGAY: "20261301", DEN_NGAY: "xyz" }),
  ];
  const p = parseVtytCatalogRows(rows, "2026-12-12");
  it("thống kê xem trước: hợp lệ, trùng khóa, lỗi ngày/định dạng, hết hạn; dòng chỉ có công thức không tính lỗi", () => {
    expect(p.missing).toEqual([]);
    expect(p.stats).toMatchObject({ valid: 10, duplicate_key: 1, bad_dates: 1, bad_format: 0, blank: 2, expired: 2 });
    expect(p.items.filter((i) => i.is_expired)).toHaveLength(2);
  });
  it("chuẩn hóa ngày kể cả số thực 20270903.0, nhóm = 10 ký tự đầu, số QĐ tách từ TT_THAU, TT_THAU giữ nguyên văn", () => {
    const a = p.items[1];
    expect(a).toMatchObject({ tu_ngay: "2025-09-03", den_ngay: "2027-09-03", nhom_vat_tu: "N08.00.010", so_qd_thau: "343/QĐ-BV.79037", tt_thau: "343/QĐ-BV.79037;G0;N0;2025", ten_nhom_vat_tu: "Băng đạn", don_gia: 5500000, don_gia_bh: 5000000, tyle_tt_bh: 100 });
    expect(a.dvkt_codes).toEqual(["03.2645.0441", "03.2647.0446_GT"]);
  });
  it("quy định thanh toán: 0 → NULL, chữ giữ nguyên văn; MA_HIEU nhiều dòng giữ nguyên một ô", () => {
    expect(p.items[0].quy_dinh_thanh_toan).toBeNull();
    const k = p.items.find((i) => i.ma_vat_tu === "N06.04.051.3884.1")!;
    expect(k.quy_dinh_thanh_toan).toBe("Mức thanh toán 45.000.000 đồng/1bộ."); expect(k.ma_hieu).toBe("TRIEEA28MT\nTRIEEA31MT");
  });
  it("mã cơ sở lệch một ký tự so với mã chiếm đa số được chuẩn hóa, mã gốc được ghi lại", () => {
    const k = p.items.find((i) => i.ma_vat_tu === "N06.04.051.3884.1")!;
    expect(k.ma_cskcb).toBe("79463"); expect(k.ma_cskcb_nguon).toBe("79462");
    expect(p.items.filter((i) => i.ma_cskcb === "79462")).toHaveLength(0);
    expect(p.facilities.normalized).toEqual([{ from: "79462", to: "79463", rows: 1 }]);
  });
  it("mã cơ sở lệch nhiều ký tự không bị tự đổi", () => {
    const r2: unknown[][] = [HEADER, ...Array.from({ length: 9 }, (_, i) => row({ MA_VAT_TU: `A${i}`, TU_NGAY: "20260101", MA_CSKCB: "79463" })), row({ MA_VAT_TU: "B1", TU_NGAY: "20260101", MA_CSKCB: "12345" })];
    const q = parseVtytCatalogRows(r2, "2026-12-12");
    expect(q.facilities.normalized).toEqual([]); expect(q.items.find((i) => i.ma_vat_tu === "B1")!.ma_cskcb).toBe("12345"); expect(q.items.find((i) => i.ma_vat_tu === "B1")!.ma_cskcb_nguon).toBeNull();
  });
  it("mã cơ sở nhập tay ghi đè mọi dòng và phải là 3–12 ký tự chữ/số", () => {
    expect(parseVtytCatalogRows(rows, "2026-12-12", "79463").items.every((i) => i.ma_cskcb === "79463" && i.ma_cskcb_nguon === null)).toBe(true);
    expect(isFacilityCode("79463")).toBe(true); expect(isFacilityCode("79 463")).toBe(false); expect(isFacilityCode("")).toBe(false);
  });
  it("khóa duy nhất gồm tổ chức/cơ sở/mã/mã hiệu/ngày bắt đầu/số QĐ: hai giai đoạn thầu khác khóa", () => {
    const base = { ma_cskcb: "79463", ma_vat_tu: "X", ma_hieu: "H", tu_ngay: "2025-01-01", so_qd_thau: "1/QĐ" };
    expect(catalogKey(base)).not.toBe(catalogKey({ ...base, tu_ngay: "2026-01-01" }));
    expect(catalogKey(base)).toBe(catalogKey({ ...base, ma_vat_tu: "x" }));
  });
  it("thiếu cột mã vật tư thì báo thiếu cột", () => {
    expect(parseVtytCatalogRows([["TEN_VAT_TU", "DON_GIA"], ["x", 1]], "2026-12-12").missing).toEqual(["ma_vat_tu"]);
  });
  it("dòng danh mục dùng chung matchTender/summarizeTender: ngày ngoài hiệu lực bị đánh dấu", () => {
    const items = p.items.map((i) => catalogToTenderItem(i));
    const m = matchTender(items, "N08.00.010.1712.0", "2026-12-12");
    expect(m.outside_validity).toBe(true);
    const sum = summarizeTender(m.matches[0], "2026-12-12");
    expect(sum).toMatchObject({ status: "EXPIRED", price: 5500000, price_bh: 5000000, tender_package: "G0", facility_code: "79463" });
  });
});

describe("danh mục thầu nối vào hệ thống (kiểm tra mã nguồn)", () => {
  const read = (x: string) => readFileSync(x, "utf8");
  it("migration tạo bảng riêng theo tổ chức, khóa duy nhất đúng spec và RLS; gỡ kind tạm VTYT_TENDER", () => {
    const m = read("supabase/migrations/20261212000004_bhyt_vtyt_catalog_v1.sql");
    expect(m).toContain("create table if not exists public.bhyt_vtyt_catalog"); expect(m).toContain("organization_id uuid not null");
    expect(m).toContain("enable row level security"); expect(m).toContain("coalesce(so_qd_thau, '')");
    expect(m).not.toMatch(/check \(kind in \([^)]*VTYT_TENDER/);
    expect(read("src/lib/bhyt-reference-rules.ts")).toContain('by("VTYT_CATALOG")');
  });
  it("không còn kind VTYT_TENDER trong mã nguồn ứng dụng", () => {
    for (const f of ["src/lib/bhyt-reference-data.ts", "src/lib/bhyt-cost-type.ts", "src/app/api/bhyt-review/lookup/route.ts", "src/app/api/bhyt-review/route.ts", "src/app/api/bhyt-review/reference/route.ts"]) expect(read(f)).not.toContain("VTYT_TENDER");
  });
  it("tra cứu nhanh tìm theo mã, tên và mã hiệu trong bảng riêng", () => {
    const r = read("src/app/api/bhyt-review/lookup/route.ts");
    expect(r).toContain('from("bhyt_vtyt_catalog")'); expect(r).toContain("ma_vat_tu.ilike"); expect(r).toContain("ten_vat_tu.ilike"); expect(r).toContain("ma_hieu.ilike");
  });
  it("sổ rà soát chỉ gắn thông tin thầu cho người xem toàn viện", () => {
    const r = read("src/app/api/bhyt-review/route.ts");
    expect(r).toContain("if (ctx.scope.all) {\n    const codes"); expect(r).toContain("matchTender"); expect(r).toContain('from("bhyt_vtyt_catalog")');
  });
  it("API danh mục: xem trước không ghi, đọc = view, nhập/xóa = manage", () => {
    const r = read("src/app/api/bhyt-review/vtyt-catalog/route.ts");
    expect(r).toContain('bhytApiContext("bhyt_review.view")'); expect(r.match(/bhytApiContext\("bhyt_review\.manage"\)/g)?.length).toBe(2);
    expect(r.indexOf('form?.get("commit") !== "1"')).toBeGreaterThan(0); expect(r.indexOf('form?.get("commit") !== "1"')).toBeLessThan(r.indexOf(".delete()"));
  });
  it("phân loại loại chi phí đối chiếu bảng danh mục VTYT thầu", () => {
    expect(read("src/lib/bhyt-cost-type.ts")).toContain('from("bhyt_vtyt_catalog")');
  });
});
