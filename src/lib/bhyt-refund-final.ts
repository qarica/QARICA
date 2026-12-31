// Nạp FILE CHỐT của BHXH sau giải trình (18/12/2026): thay cho bấm Đồng ý / Không đồng ý từng dòng.
// Dòng của lô còn trong file chốt = BHXH vẫn xuất toán → "Đồng ý xuất toán", tiền lấy theo cột xuất toán của file chốt (nếu có).
// Dòng của lô không còn trong file chốt = BHXH đã chấp nhận giải trình → "Không đồng ý xuất toán".
// Dòng của file chốt không khớp dòng nào của lô → liệt kê để người dùng tự xem (BHXH bắt thêm, hoặc mã/ngày khác).
// Khớp theo mã liên kết (MA_LK) + mã dịch vụ/thuốc/VTYT; trùng nhiều dòng thì phân biệt bằng ngày (y lệnh, thực hiện, kết quả).
// Dùng chung giữa trình duyệt (đọc file, chỉ gửi khóa khớp), API và test.
import { groupByLine, type LineKeyFields } from "@/lib/bhyt-line-groups";
import { lineDecision, lineRefundAmount, type RefundRow } from "@/lib/bhyt-refund";

/** Một dòng của file chốt, chỉ gồm khóa khớp và số tiền (không gửi dữ liệu người bệnh khác lên máy chủ). */
export type FinalFileLine = { case_ref: string; item_code: string; dates: string[]; refused_amount: number | null; where?: string; /** Trùng một dòng của lô chỉ có cảnh báo dữ liệu (DQ_*), không có phát hiện quy tắc. */ dq_only?: boolean };

/** Giới hạn số dòng file chốt một lần nạp (file chốt sau giải trình thường nhỏ hơn nhiều file gốc). */
export const FINAL_FILE_MAX_LINES = 60_000;

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Làm sạch dữ liệu gửi lên: bỏ dòng thiếu mã, chuẩn hóa ngày về YYYY-MM-DD, tiền âm/không hợp lệ = null. */
export function cleanFinalLines(input: unknown): FinalFileLine[] {
  if (!Array.isArray(input)) return [];
  const out: FinalFileLine[] = [];
  for (const x of input.slice(0, FINAL_FILE_MAX_LINES)) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const case_ref = String(o.case_ref ?? "").trim().slice(0, 100), item_code = String(o.item_code ?? "").trim().slice(0, 100);
    if (!case_ref || !item_code) continue;
    const dates = (Array.isArray(o.dates) ? o.dates : []).map((d) => String(d ?? "").slice(0, 10)).filter((d) => DAY.test(d)).slice(0, 4);
    const a = typeof o.refused_amount === "number" && Number.isFinite(o.refused_amount) && o.refused_amount >= 0 ? o.refused_amount : null;
    out.push({ case_ref, item_code, dates, refused_amount: a, ...(typeof o.where === "string" ? { where: o.where.slice(0, 60) } : {}) });
  }
  return out;
}

export type FinalMatch<T extends LineKeyFields> = {
  /** Dòng của lô còn trong file chốt, kèm số tiền xuất toán theo file chốt (null = file không có cột/ô trống → giữ tiền cũ). */
  agree: { key: string; rows: T[]; amount: number | null }[];
  /** Dòng của lô không còn trong file chốt. */
  disagree: { key: string; rows: T[] }[];
  /** Dòng file chốt không khớp dòng nào của lô. */
  unmatched: FinalFileLine[];
};

/**
 * Khớp file chốt với các dòng của lô. Mỗi dòng của lô khớp tối đa một dòng file và ngược lại.
 * Cùng mã ca + mã mục có nhiều dòng: ưu tiên dòng có ngày trùng một trong các ngày của dòng file; còn nhiều thì lấy theo thứ tự file gốc.
 * Có nhiều ứng viên mà không ngày nào trùng → không đoán, đưa vào danh sách chưa khớp.
 */
export function matchFinalFile<T extends LineKeyFields>(rows: readonly T[], file: readonly FinalFileLine[]): FinalMatch<T> {
  const groups = groupByLine(rows);
  const byItem = new Map<string, typeof groups>();
  for (const g of groups) {
    const r = g.rows[0];
    const k = `${norm(r.case_ref)}|${norm(r.item_code)}`;
    (byItem.get(k) ?? byItem.set(k, []).get(k)!).push(g);
  }
  const taken = new Map<string, number | null>();
  const unmatched: FinalFileLine[] = [];
  for (const l of file) {
    const all = (byItem.get(`${norm(l.case_ref)}|${norm(l.item_code)}`) ?? []).filter((g) => !taken.has(g.key));
    let pick = all.length === 1 ? all[0] : undefined;
    if (!pick && all.length > 1) {
      const days = new Set(l.dates);
      pick = all.find((g) => g.rows.some((r) => r.review_date && days.has(String(r.review_date).slice(0, 10))));
    }
    if (pick) taken.set(pick.key, l.refused_amount); else unmatched.push(l);
  }
  return {
    agree: groups.filter((g) => taken.has(g.key)).map((g) => ({ key: g.key, rows: g.rows, amount: taken.get(g.key) ?? null })),
    disagree: groups.filter((g) => !taken.has(g.key)).map((g) => ({ key: g.key, rows: g.rows })),
    unmatched,
  };
}

// ---- Quy tiền xuất toán cho đối tượng: khoa, bác sĩ chỉ định, người thực hiện ----

export const REFUND_OWNER_KINDS = ["department", "ordering", "performing"] as const;
export type RefundOwnerKind = (typeof REFUND_OWNER_KINDS)[number];
export const REFUND_OWNER_LABEL: Record<RefundOwnerKind, string> = { department: "Khoa", ordering: "Bác sĩ chỉ định", performing: "Người thực hiện" };

export type OwnerRow = RefundRow & { department_id?: string | null; ordering_staff_code?: string | null; ordering_practitioner_id?: string | null; performing_staff_code?: string | null; performing_practitioner_id?: string | null };
/** key = id khoa / mã nhân viên (chữ thường); null = dòng không có thông tin đối tượng. */
export type OwnerTotal = { key: string | null; code: string | null; practitioner_id: string | null; lines: number; amount: number; no_amount_lines: number };

const ownerOf = (rows: readonly OwnerRow[], kind: RefundOwnerKind): { key: string | null; code: string | null; practitioner_id: string | null } => {
  for (const r of rows) {
    if (kind === "department" && r.department_id) return { key: r.department_id, code: null, practitioner_id: null };
    if (kind === "ordering" && r.ordering_staff_code) return { key: norm(r.ordering_staff_code), code: r.ordering_staff_code.trim(), practitioner_id: r.ordering_practitioner_id ?? null };
    if (kind === "performing" && r.performing_staff_code) return { key: norm(r.performing_staff_code), code: r.performing_staff_code.trim(), practitioner_id: r.performing_practitioner_id ?? null };
  }
  return { key: null, code: null, practitioner_id: null };
};

/** Cộng tiền các dòng "Đồng ý xuất toán" theo đối tượng (mỗi dòng file gốc tính một lần), tiền giảm dần, dòng không rõ đối tượng ở cuối. */
export function refundByOwner(rows: readonly OwnerRow[], kind: RefundOwnerKind): OwnerTotal[] {
  const m = new Map<string, OwnerTotal>();
  for (const g of groupByLine(rows)) {
    if (lineDecision(g.rows) !== "AGREE") continue;
    const o = ownerOf(g.rows, kind);
    const k = o.key ?? "";
    const t = m.get(k) ?? m.set(k, { ...o, lines: 0, amount: 0, no_amount_lines: 0 }).get(k)!;
    t.lines++;
    const a = lineRefundAmount(g.rows);
    if (a === null) t.no_amount_lines++; else t.amount += Math.round(a);
    if (!t.practitioner_id && o.practitioner_id) t.practitioner_id = o.practitioner_id;
  }
  return [...m.values()].sort((a, b) => Number(a.key === null) - Number(b.key === null) || b.amount - a.amount || b.lines - a.lines);
}
