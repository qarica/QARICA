// Danh mục kỹ thuật (DMKT): hằng số/nhãn dùng chung giữa API, trang và test. Không chứa dữ liệu theo bệnh viện nào.
export const TT23_STATUSES = ["NOT_CONVERTED", "CONVERTED", "NOT_APPLICABLE"] as const;
export type Tt23Status = (typeof TT23_STATUSES)[number];
export const TT23_STATUS_LABEL: Record<Tt23Status, string> = {
  NOT_CONVERTED: "Chưa chuyển đổi",
  CONVERTED: "Đã chuyển đổi Phụ lục 2",
  NOT_APPLICABLE: "Không áp dụng",
};

export const APPROVAL_STATUSES = ["PROPOSED", "APPROVED", "SUSPENDED", "REVOKED"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
export const APPROVAL_STATUS_LABEL: Record<ApprovalStatus, string> = {
  PROPOSED: "Chờ phê duyệt",
  APPROVED: "Đã phê duyệt",
  SUSPENDED: "Tạm dừng",
  REVOKED: "Đã thu hồi / từ chối",
};

export type TechniqueItem = {
  id: string;
  code: string;
  name: string;
  group_name: string | null;
  technique_class: string | null;
  tt23_code: string | null;
  tt23_status: Tt23Status;
  tt23_note: string | null;
  is_active: boolean;
  note: string | null;
  // Tra cứu (không lưu trong bảng danh mục): mã tương đương, giá thanh toán BHYT theo NQ và giá BHYT trên HIS.
  equiv_code?: string | null;
  needs_device?: boolean;
  equiv_count?: number;
  price_bhyt?: number | null;
  nq_price_min?: number | null;
  nq_price_max?: number | null;
  nq_price_count?: number;
  icd?: import("./technique-icd").TechniqueIcd | null;
  /** Mục Danh mục 1, 2 TT 35/2016 (sửa bởi TT 39/2024) áp cho kỹ thuật, ghép theo tên. */
  pay_conditions?: import("./bhyt-pay-conditions-meta").DvktPayView[];
  /** VTYT thanh toán riêng đi kèm (danh mục thầu của bệnh viện ghi mã kỹ thuật). */
  companions?: import("./bhyt-pay-sheet").CompanionVtyt[];
  /** ICD gợi ý kèm điều kiện thanh toán từ file của phòng (Drive BHYT_EXCEL). */
  icd_hints?: import("./bhyt-icd-guidance").IcdHint[];
  // Mỗi hệ thống có thể dùng mã và tên khác nhau cho cùng một DVKT: mã/tên nội bộ (HIS), tên Phụ lục 1, mã/tên Phụ lục 2 (qua ánh xạ).
  his_code?: string | null;
  his_name?: string | null;
  pl1_name?: string | null;
  pl2_code?: string | null;
  pl2_name?: string | null;
  pl2_count?: number;
};
export type TechniqueApproval = {
  id: string;
  technique_id: string;
  department_id: string;
  status: ApprovalStatus;
  approval_ref: string | null;
  effective_date: string | null;
  proposed_at: string;
  decided_at: string | null;
  note: string | null;
};
export type TechniquePrivilege = {
  id: string;
  technique_id: string;
  credential_id: string;
  status: "GRANTED" | "REVOKED";
  decision_ref: string | null;
  granted_at: string;
  note: string | null;
};

// Phân loại phẫu thuật, thủ thuật theo TT50 (cấu trúc nghiệp vụ chung); "NONE" là bộ lọc chưa phân loại.
export const TECHNIQUE_CLASSES = ["PĐB", "P1", "P2", "P3", "TĐB", "T1", "T2", "T3"] as const;
export const TECHNIQUE_CLASS_NONE = "NONE";

export const TECHNIQUE_ITEM_SELECT = "id,code,name,group_name,technique_class,tt23_code,tt23_status,tt23_note,is_active,note";
export const TECHNIQUE_APPROVAL_SELECT = "id,technique_id,department_id,status,approval_ref,effective_date,proposed_at,decided_at,note";
export const TECHNIQUE_PRIVILEGE_SELECT = "id,technique_id,credential_id,status,decision_ref,granted_at,note";

export const clean = (value: unknown) => String(value ?? "").trim();
export const cleanOrNull = (value: unknown) => clean(value) || null;
export const dateOrNull = (value: unknown) => {
  const raw = clean(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
};

// Cột file import (CSV): nhận cả tiêu đề tiếng Việt và tiếng Anh, không phân biệt dấu/hoa thường.
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const HEADER_ALIASES: Record<string, string[]> = {
  code: ["ma", "ma ky thuat", "ma dich vu", "code"],
  name: ["ten", "ten ky thuat", "ten dich vu", "name"],
  group_name: ["nhom", "chuyen khoa", "chuong", "nhom ky thuat", "group"],
  technique_class: ["loai", "phan loai", "loai ky thuat", "class"],
  tt23_code: ["ma tt23", "ma phu luc 2", "ma tt 23", "tt23"],
};
export function mapImportRows(rows: unknown[][]): { items: { code: string; name: string; group_name: string | null; technique_class: string | null; tt23_code: string | null }[]; skipped: number } {
  if (!rows.length) return { items: [], skipped: 0 };
  const header = rows[0].map((c) => norm(String(c ?? "")));
  const col: Record<string, number> = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const idx = header.findIndex((h) => aliases.includes(h));
    if (idx >= 0) col[field] = idx;
  }
  if (col.code === undefined || col.name === undefined) return { items: [], skipped: rows.length };
  const items: { code: string; name: string; group_name: string | null; technique_class: string | null; tt23_code: string | null }[] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const code = clean(row[col.code]);
    const name = clean(row[col.name]);
    if (!code || !name) { skipped++; continue; }
    items.push({
      code,
      name,
      group_name: col.group_name !== undefined ? cleanOrNull(row[col.group_name]) : null,
      technique_class: col.technique_class !== undefined ? cleanOrNull(row[col.technique_class]) : null,
      tt23_code: col.tt23_code !== undefined ? cleanOrNull(row[col.tt23_code]) : null,
    });
  }
  return { items, skipped };
}

// Nhóm văn bản trong Kiểm soát tài liệu được coi là QTKT/phác đồ/hướng dẫn gắn với kỹ thuật (không gồm quy trình vận hành).
export const QTKT_DOC_TYPES = ["CLINICAL_PROCEDURE", "CLINICAL_PROTOCOL", "CLINICAL_GUIDELINE", "NURSING"] as const;
