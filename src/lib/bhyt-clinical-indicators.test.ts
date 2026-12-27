import { describe, expect, it } from "vitest";
import { computeClinicalIndicators, sanitizeClinicalIndicators } from "./bhyt-clinical-indicators";
import type { ReviewLine } from "./bhyt-review-engine";

const L = (case_ref: string, icd: string, item_name: string, extra: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref, icd, item_name, item_code: "x", department: null, quantity: 1, unit_price: null, amount: null, order_date: null, ...extra });
const get = (s: ReturnType<typeof computeClinicalIndicators>, id: string) => s.items.find((x) => x.id === id);

describe("chỉ số quản trị lâm sàng theo phác đồ", () => {
  it("đếm hồ sơ ĐTĐ có HbA1c theo mã bệnh chính, không theo mã kèm theo", () => {
    const s = computeClinicalIndicators([
      L("A", "E11;I10", "Định lượng HbA1c [Máu]"), L("A", "E11;I10", "Định lượng Creatinin (máu)"),
      L("B", "E11.9", "Định lượng Glucose [Máu]"),
      L("C", "I10;E11", "Định lượng HbA1c [Máu]"),
    ]);
    expect(get(s, "dtd_hba1c")).toMatchObject({ denom: 2, num: 1 });
    expect(get(s, "dtd_creat")).toMatchObject({ denom: 2, num: 1 });
    expect(s.cases).toBe(3);
  });
  it("cấy máu trước kháng sinh: so giờ y lệnh, thiếu giờ thì không đánh giá được", () => {
    const drug = { dose_text: "1 lọ" };
    const s = computeClinicalIndicators([
      L("A", "A41.9", "Vi khuẩn nuôi cấy và định danh (mẫu máu)", { order_at: "2026-03-01 08:00" }), L("A", "A41.9", "Ceftriaxon 1g", { ...drug, order_at: "2026-03-01 08:30" }),
      L("B", "A41.9", "Cấy máu tự động", { order_at: "2026-03-01 10:00" }), L("B", "A41.9", "Meropenem 1g", { ...drug, order_at: "2026-03-01 09:00" }),
      L("C", "A41", "Cấy máu tự động"), L("C", "A41", "Vancomycin 500mg", drug),
    ]);
    expect(get(s, "nkh_culture_first")).toMatchObject({ denom: 2, num: 1, unassessable: 1 });
    expect(get(s, "nkh_culture")).toMatchObject({ denom: 3, num: 3 });
  });
  it("viêm phổi chỉ tính nội trú; số liệu gửi lên được làm sạch", () => {
    const drug = { dose_text: "1 lọ" };
    const s = computeClinicalIndicators([
      L("A", "J18.9", "Cấy máu", { order_at: "2026-03-01 08:00", visit_type: "3" }), L("A", "J18.9", "Levofloxacin", { ...drug, order_at: "2026-03-01 09:00", visit_type: "3" }),
      L("B", "J18.9", "Cấy máu", { order_at: "2026-03-01 08:00", visit_type: "1" }), L("B", "J18.9", "Levofloxacin", { ...drug, order_at: "2026-03-01 07:00", visit_type: "1" }),
    ]);
    expect(get(s, "vp_culture_first")).toMatchObject({ denom: 1, num: 1 });
    const clean = sanitizeClinicalIndicators({ cases: 2, items: [{ id: "vp_culture_first", label: "<b>x</b>", denom: 1, num: 9 }, { id: "bad", denom: 3 }] });
    expect(clean?.items).toHaveLength(1);
    expect(clean?.items[0]).toMatchObject({ num: 1, label: "Cấy máu trước liều kháng sinh đầu tiên" });
  });
});

import { tagSourceRows } from "./bhyt-file-read";
import { parseReviewLines } from "./bhyt-review-engine";
import { planLineSheets } from "./bhyt-sheet-merge";

describe("chỉ số từ file XML1 + XML2 + XML3 thật (qua bộ gộp theo MA_LK)", () => {
  it("lấy mã bệnh chính, loại KCB từ XML1; thuốc theo MA_NHOM; giờ theo NGAY_YL", () => {
    const xml1 = [["MA_LK", "MA_BN", "MA_BENH_CHINH", "MA_BENH_KT", "MA_LOAI_KCB", "NGAY_VAO", "NGAY_RA"], ["LK1", "BN1", "A41.9", "", "3", "202603010700", "202603051000"], ["LK2", "BN2", "J18.9", "I10", "3", "202603010700", "202603051000"], ["LK3", "BN3", "E11", "", "1", "202603010700", "202603010900"]];
    const xml2 = [["MA_LK", "STT", "MA_THUOC", "MA_NHOM", "TEN_THUOC", "LIEU_DUNG", "SO_LUONG", "DON_GIA", "THANH_TIEN_BH", "NGAY_YL"], ["LK1", "1", "40.1", "4", "Ceftriaxon 1g", "2 lọ/ngày", "2", "20000", "40000", "202603010830"], ["LK2", "1", "40.2", "4", "Levofloxacin 500mg", "1 chai/ngày", "1", "50000", "50000", "202603010800"]];
    const xml3 = [["MA_LK", "STT", "MA_DICH_VU", "MA_NHOM", "TEN_DICH_VU", "SO_LUONG", "DON_GIA_BH", "THANH_TIEN_BH", "NGAY_YL", "NGAY_TH_YL"], ["LK1", "1", "24.0001", "1", "Vi khuẩn nuôi cấy và định danh hệ thống tự động (máu)", "1", "300000", "300000", "202603010800", "202603010810"], ["LK2", "1", "24.0001", "1", "Vi khuẩn nuôi cấy và định danh hệ thống tự động (máu)", "1", "300000", "300000", "202603010900", "202603010910"], ["LK3", "1", "23.0083", "1", "Định lượng HbA1c [Máu]", "1", "100000", "100000", "202603010730", ""]];
    const tag = (s: { sheet: string; rows: unknown[][] }[]) => s.map((x, i) => ({ sheet: x.sheet, rows: tagSourceRows(x.rows, i) }));
    const plan = planLineSheets(tag([{ sheet: "XML1", rows: xml1 }, { sheet: "XML2", rows: xml2 }, { sheet: "XML3", rows: xml3 }]));
    const s = computeClinicalIndicators(plan.tables.flatMap((t) => parseReviewLines(t).lines));
    expect(s.cases).toBe(3);
    expect(get(s, "nkh_culture_first")).toMatchObject({ denom: 1, num: 1 });
    expect(get(s, "vp_culture_first")).toMatchObject({ denom: 1, num: 0 });
    expect(get(s, "dtd_hba1c")).toMatchObject({ denom: 1, num: 1 });
  });
});
