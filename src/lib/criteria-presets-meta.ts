// Bộ tiêu chí chuẩn đóng gói sẵn (dữ liệu nằm ở src/data/criteria-presets/*.json).
// Generic: mỗi tổ chức tự nhập vào danh mục của mình; không gắn cứng tổ chức/năm.
export type PresetKey = "bv20-2026" | "tccs-01-2026" | "ksnk-lao-2026";

export type PresetParent = {
  code: string; title: string; description: string | null; seq: number;
  chapter_code: string | null; chapter_name: string | null; part_name: string | null; group_name: string | null;
  standard_code: string | null; standard_name: string | null; level_descriptions: Record<string, string> | null;
};
export type PresetChild = {
  parent: string; code: string; title: string; seq: number; level: number | null; item_no: number | null;
  method: string | null; evidence: string | null; flag: string | null; page: number | null;
  lead?: string | null; support?: string[];
};
export type PresetData = { parents: PresetParent[]; children: PresetChild[] };

export type PresetMeta = {
  key: PresetKey; code: string; name: string; description: string; source_note: string;
  scoring_model: "SCORE" | "LEVELED_PASS_FAIL" | "LADDER_1_5"; is_reference: boolean; effective_from: string;
  parent_count: number; child_count: number;
};

export const PRESETS: PresetMeta[] = [
  {
    key: "tccs-01-2026", code: "TCCS-01-2026-BYT",
    name: "Tiêu chuẩn chất lượng nâng cao TCCS 01:2026/BYT (QĐ 3757/QĐ-BYT)",
    description: "112 tiêu chuẩn / 8 chương / 3 phần; 2.026 tiêu chí theo 3 mức (Cấu trúc – Quy trình – Kết quả).",
    source_note: "Nguồn: TCCS 01:2026/BYT ban hành kèm QĐ 3757/QĐ-BYT. Xếp hạng Tiêu chuẩn/Nâng cao/Xuất sắc theo mục 5.4.",
    scoring_model: "LEVELED_PASS_FAIL", is_reference: false, effective_from: "2026-12-01", parent_count: 112, child_count: 2026,
  },
  {
    key: "bv20-2026", code: "BV2.0-2026",
    name: "Bộ tiêu chí chất lượng bệnh viện 2.0 (bản update 2026, bậc thang 1–5)",
    description: "80 tiêu chí (mã A1.1…E2.1 theo QĐ 6858) chia 1.604 tiểu mục bậc thang Mức 1–5, kèm phương pháp đánh giá và gợi ý minh chứng.",
    source_note: "Tài liệu do tác giả biên soạn, không phải văn bản ban hành của Bộ Y tế. Mỗi tiểu mục chấm Đạt/Không đạt; mức 1–5 của tiêu chí suy ra từ bậc thang (Mức 1 là lỗi loại trừ). Cờ \"Update mới 2026\" chỉ mang tính tham khảo.",
    scoring_model: "LADDER_1_5", is_reference: false, effective_from: "2026-01-01", parent_count: 80, child_count: 1604,
  },
  {
    key: "ksnk-lao-2026", code: "KSNK-LAO-2026",
    name: "Bộ công cụ đánh giá phòng ngừa lây nhiễm Lao (QĐ 3021/QĐ-BYT)",
    description: "3 trụ cột (Hành chính – Kỹ thuật/môi trường – Bảo vệ hô hấp), 15 nhóm, 76 tiểu mục; chấm Đạt / Không đạt / Không áp dụng, kèm minh chứng tối thiểu và phương pháp đánh giá.",
    source_note: "Nguồn: bảng phân công thực hiện bộ phiếu theo QĐ 3021/QĐ-BYT (hiệu lực 28/9/2026). Dấu * ở mã mục được giữ dưới dạng cờ; khoa/phòng phụ trách được ánh xạ theo tên khoa/phòng của tổ chức, mục nào không khớp để trống.",
    scoring_model: "LEVELED_PASS_FAIL", is_reference: false, effective_from: "2026-09-28", parent_count: 15, child_count: 76,
  },
];

export const presetByKey = (key: unknown) => PRESETS.find(p => p.key === key) ?? null;

