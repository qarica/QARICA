// 5 điều kiện thanh toán BHYT của một DVKT (TT 35/2016/TT-BYT Điều 3, đã sửa bởi TT 39/2024/TT-BYT) cho ô Tra cứu nhanh: thuần hàm, dựng từ dữ liệu QARICA đã nạp.
export type PaymentConditionEquiv = { code: string; name: string | null; price_bhyt: number | null; needs_device: boolean };
export type PaymentConditionInfo = { dm3: string | null; robot: boolean; equivs: PaymentConditionEquiv[]; icd_allow: number; icd_deny: number; credentials: number };
export type PaymentConditionTech = { code: string; name: string; group_name: string | null; price_bhyt: number | null; price_bhyt_max?: number | null; approved: string[]; proposed: string[]; conditions?: PaymentConditionInfo;
  /** Mục Danh mục 1, 2 TT 35/2016 (sửa bởi TT 39/2024) ghép theo tên; chữ đầy đủ hiện ở bảng điều kiện bên dưới. */
  pay_conditions?: { dm: 1 | 2; stt: number; name: string }[] };
const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
export type PayTone = "success" | "warning" | "danger" | "neutral";
export const PAY_TONE_LABEL: Record<PayTone, string> = { success: "Đã đáp ứng", warning: "Cần đối chiếu", danger: "Chưa đáp ứng", neutral: "Kiểm khi nạp file" };

export function paymentConditionRows(t: PaymentConditionTech): { title: string; tone: PayTone; detail: string }[] {
  const c = t.conditions;
  const equivs = c?.equivs ?? [];
  const priced = equivs.filter((e) => e.price_bhyt !== null);
  const device = equivs.some((e) => e.needs_device);
  return [
    { title: "1. Thuộc danh mục BHYT, đúng điều kiện và tỷ lệ",
      tone: c?.dm3 ? "danger" : c?.robot || t.pay_conditions?.length ? "warning" : "neutral",
      detail: c?.dm3 ? `Thuộc Danh mục 3 (${c.dm3}): quỹ BHYT tạm thời chưa thanh toán (TT 35/2016 Điều 4 khoản 6).`
        : c?.robot ? "Danh mục 1 mục 15: quỹ thanh toán 40% giá DVKT với nhóm đối tượng ưu tiên, 30% với đối tượng khác, chỉ cho các bệnh lý được liệt kê và có cam kết tự lựa chọn."
        : t.pay_conditions?.length ? `Không thuộc Danh mục 3. Có điều kiện riêng tại ${t.pay_conditions.map((p) => `Danh mục ${p.dm} mục ${p.stt} (${p.name})`).join("; ")}: xem đủ chữ bên dưới; số lần, không thanh toán đồng thời được kiểm theo quy tắc khi nạp file.`
        : t.pay_conditions ? "Không thuộc Danh mục 1, 2, 3: không có điều kiện bệnh, số lần hay tỷ lệ riêng theo TT 35/2016 (sửa bởi TT 39/2024)."
        : "Không thuộc Danh mục 3. Điều kiện riêng của Danh mục 1, 2 (bệnh, số lần, không thanh toán đồng thời) được kiểm theo quy tắc khi nạp file." },
    { title: "2. Bệnh viện được phép thực hiện",
      tone: t.approved.length ? "success" : "danger",
      detail: t.approved.length ? `Đã duyệt cho: ${t.approved.join(", ")}.` : t.proposed.length ? `Chưa khoa nào được duyệt; đang đề xuất: ${t.proposed.join(", ")}.` : "Chưa khoa nào được duyệt trong danh mục kỹ thuật của bệnh viện." },
    { title: "3. Có mã tương đương và giá BHYT được duyệt",
      tone: !equivs.length ? (t.price_bhyt !== null ? "success" : "danger") : priced.length === equivs.length ? "success" : priced.length ? "warning" : "danger",
      detail: equivs.length ? equivs.map((e) => `${e.code}: ${e.price_bhyt === null ? "chưa có giá BHYT trong bảng giá đã nạp" : money(e.price_bhyt)}`).join("; ") + "." : t.price_bhyt !== null ? `Giá BHYT ${money(t.price_bhyt)}.` : "Chưa tìm thấy mã tương đương trong danh mục mã dùng chung đã nạp." },
    { title: "4. Chỉ định, quy trình, người thực hiện, máy",
      tone: c && c.credentials === 0 ? "warning" : "neutral",
      detail: [
        c ? (c.icd_allow || c.icd_deny ? `Có ${c.icd_allow} quy tắc ICD chỉ định và ${c.icd_deny} quy tắc chống chỉ định (xem bảng ICD bên dưới).` : "Chưa có quy tắc ICD riêng cho dịch vụ này.") : "",
        device ? "Phải ghi mã máy thực hiện (MA_MAY) trên XML3." : "",
        "Quy trình kỹ thuật tra ở Thư viện QTKT theo mã kỹ thuật.",
        c && c.credentials === 0 ? "Chưa nạp hồ sơ hành nghề nên chưa kiểm được phạm vi hành nghề của người chỉ định, người thực hiện." : "",
      ].filter(Boolean).join(" ") },
    { title: "5. Hồ sơ bệnh án và dữ liệu XML",
      tone: "neutral",
      detail: "Chuẩn dữ liệu XML được kiểm khi nạp file. Nội dung bệnh án (y lệnh, tường trình, kết quả) không có trong XML nên đối chiếu trên hồ sơ." },
  ];
}

