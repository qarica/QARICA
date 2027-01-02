// Thuần hàm, chỉ nhập kiểu: dùng được ở màn soạn bảng kiểm mà không kéo dữ liệu QTKT vào trình duyệt.
import type { QtktSummary } from "./technique-qtkt-summary";

/** Tiêu chí bảng kiểm tuân thủ QTKT dựng từ tóm tắt của Bộ Y tế: chỉ định, chống chỉ định, ê kíp, nơi làm, thời gian, từng bước.
 * Chỉ là bản nháp để người soạn bảng kiểm sửa lại trước khi phát hành. */
export function qtktCriteria(p: QtktSummary): { content: string; category: string }[] {
  const category = `QĐ ${p.qd.split("/")[0]} · QT ${p.no}`;
  const real = (xs: string[]) => xs.filter((x) => !/^Quy trình gốc/i.test(x));
  const cci = real(p.contraindications).filter((x) => !/^Thận trọng/i.test(x));
  const rows = [
    real(p.indications).length ? `Có chỉ định phù hợp: ${real(p.indications).join("; ")}` : "",
    cci.length ? `Không có chống chỉ định: ${cci.join("; ")}` : "",
    p.performers ? `Đủ người thực hiện: ${p.performers}` : "",
    p.place ? `Thực hiện đúng nơi: ${p.place}` : "",
    p.duration ? `Thời gian thực hiện phù hợp: ${p.duration}` : "",
    ...p.steps.map((x, i) => (/^(Bước|Thì)\s/i.test(x) ? x : `Bước ${i + 1}: ${x}`)),
  ];
  return rows.filter(Boolean).map((content) => ({ content, category }));
}
