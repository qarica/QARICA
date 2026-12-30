// Nhãn, nguồn văn bản và kiểu dữ liệu của điều kiện thanh toán: tách khỏi bảng dữ liệu để trang chỉ tải phần chữ cần hiện.
import type { DrugPayItem } from "./bhyt-drug-pay-conditions.generated";
import type { DvktPayItem } from "./bhyt-dvkt-pay-conditions.generated";

/** Một mục Danh mục 1, 2 gửi xuống trình duyệt (bỏ trường nội bộ). */
export type DvktPayView = Pick<DvktPayItem, "dm" | "stt" | "name" | "parts" | "doc">;
export const toDvktPayView = (items: DvktPayItem[]): DvktPayView[] => items.map(({ dm, stt, name, parts, doc }) => ({ dm, stt, name, parts, doc }));

export const DVKT_PAY_SOURCE = "TT 35/2016/TT-BYT, hợp nhất tại 17/VBHN-BYT (đã sửa bởi TT 50/2017, TT 13/2020, TT 39/2024). Đang áp dụng: TT 35/2016 từ 01/12/2016, phần sửa của TT 39/2024 từ 01/01/2025. Đây không phải Phụ lục 2 TT 23/2024 (danh mục kỹ thuật, áp dụng từ 01/01/2028)";
export const DVKT_PAY_DM_LABEL: Record<1 | 2, string> = { 1: "Danh mục 1 TT 35/2016: điều kiện, tỷ lệ và mức giá thanh toán", 2: "Danh mục 2 TT 35/2016: điều kiện thanh toán" };
export const DRUG_PAY_SOURCE: Record<DrugPayItem["list"], string> = {
  TT20: "Phụ lục I TT 20/2022/TT-BYT, cột Ghi chú (TT 37/2024, TT 01/2025 không sửa cột này)",
  YDCT: "Danh mục thuốc đông y, thuốc từ dược liệu TT 05/2015/TT-BYT (văn bản hợp nhất 2025), cột Ghi chú",
};
/** TT 37/2024/TT-BYT Điều 10 khoản 5: thuốc có dấu (*) sau tên trong danh mục. */
export const STAR_DRUG_NOTE = "Thuốc có dấu (*) trong danh mục phải được hội chẩn trước khi sử dụng, trừ trường hợp cấp cứu. Kháng sinh có dấu (*): quỹ BHYT thanh toán khi kê đơn đúng quy trình theo hướng dẫn quản lý sử dụng kháng sinh của Bộ Y tế (TT 37/2024/TT-BYT Điều 10 khoản 5).";
export type DrugPayHit = DrugPayItem & { route_note: string | null };
