// Thuần hàm, chỉ nhập kiểu: dùng được ở màn soạn bảng kiểm mà không kéo dữ liệu QTKT vào trình duyệt.
import type { QtktSummary } from "./technique-qtkt-summary";

/** Tên nhóm theo cách bảng kiểm QTKT của bệnh viện đang chia (chỉ định, chống chỉ định, nhân sự, trình tự kỹ thuật, theo dõi). */
export const QTKT_CRITERIA_GROUPS = ["Chỉ định phù hợp", "Đã loại trừ chống chỉ định", "Nhân sự, nơi thực hiện, thời gian", "Trình tự kỹ thuật", "Theo dõi, xử trí tai biến"] as const;
export type QtktCriteriaGroup = (typeof QTKT_CRITERIA_GROUPS)[number];

/** Tiêu chí bảng kiểm tuân thủ QTKT dựng từ tóm tắt của Bộ Y tế, mỗi tiêu chí kèm nhóm để xếp như bảng kiểm đang dùng.
 * Chỉ là bản nháp để người soạn bảng kiểm sửa lại trước khi phát hành; category ghi QĐ và số quy trình làm căn cứ. */
export function qtktCriteria(p: QtktSummary): { content: string; category: string; group: QtktCriteriaGroup }[] {
  const category = `QĐ ${p.qd.split("/")[0]} · QT ${p.no}`;
  const real = (xs: string[]) => xs.filter((x) => !/^Quy trình gốc/i.test(x));
  const ci = real(p.indications);
  const cci = real(p.contraindications).filter((x) => !/^Thận trọng/i.test(x));
  const staff = "Nhân sự, nơi thực hiện, thời gian" as const;
  const rows: { content: string; group: QtktCriteriaGroup }[] = [
    ...(ci.length ? [{ content: `${ci.length > 1 ? "Có một trong các chỉ định" : "Có chỉ định phù hợp"}: ${ci.join("; ")}`, group: "Chỉ định phù hợp" as const }] : []),
    ...cci.map((x) => ({ content: `Không có: ${x}`, group: "Đã loại trừ chống chỉ định" as const })),
    ...(p.performers ? [{ content: `Đủ người thực hiện: ${p.performers}`, group: staff }] : []),
    ...(p.place ? [{ content: `Thực hiện đúng nơi: ${p.place}`, group: staff }] : []),
    ...(p.duration ? [{ content: `Thời gian thực hiện phù hợp: ${p.duration}`, group: staff }] : []),
    ...p.steps.map((x) => ({ content: x, group: (/^(Theo dõi|Tai biến|Xử trí|Biến chứng)/i.test(x) ? "Theo dõi, xử trí tai biến" : "Trình tự kỹ thuật") as QtktCriteriaGroup })),
  ];
  return rows.map((r) => ({ ...r, category }));
}

/** Căn cứ mà tiêu chí lấy từ QTKT Bộ Y tế ghi ở cột phân loại ("QĐ 1296 · QT 190"). Mẫu bảng kiểm có tiêu chí như vậy là mẫu
 * xây từ QTKT Bộ Y tế; dùng để gắn dấu phân biệt với mẫu bệnh viện tự soạn (anh Vinh 2/1). */
const BYT_REF = /^QĐ \d+ · QT \d+$/;
export function bytQtktRefs(categories: Array<string | null | undefined>): string[] {
  return Array.from(new Set(categories.map((c) => String(c || "").trim()).filter((c) => BYT_REF.test(c))));
}
export const BYT_QTKT_BADGE = "Theo QTKT Bộ Y tế";
