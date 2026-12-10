// Diễn giải một ca rà soát BHYT bằng ngôn ngữ nghiệp vụ: "vì sao" và "cần làm gì".
// Thuần hàm, không phụ thuộc tổ chức/năm; mã quy tắc lạ rơi về hướng dẫn chung.

export type CaseGuide = { title: string; todo: string };

const GENERIC_TODO = "Đối chiếu hồ sơ theo mô tả, rồi giải trình (nếu đúng) hoặc điều chỉnh trên HIS.";

const GUIDES: Record<string, CaseGuide> = {
  DUPLICATE_ITEM: { title: "Chỉ định lặp trong cùng ca", todo: "Kiểm tra có chỉ định 2 lần thật không; nếu nhập trùng thì điều chỉnh bỏ dòng thừa trên HIS." },
  HD_AND_HDF_SAME_MONTH: { title: "Tháng có cả HD và HDF Online", todo: "Rà log máy, y lệnh, giờ lọc để bảo đảm mỗi buổi chỉ tính một công." },
  HD_WITH_HDF_SAME_DAY: { title: "HD và HDF Online cùng ngày", todo: "HDF thay một buổi HD: bỏ dòng HD cùng buổi, hoặc giải trình có 2 buổi riêng." },
  ENT_ENDOSCOPY_WITH_EAR_WAX: { title: "Nội soi TMH tính cùng lấy nút biểu bì", todo: "Chỉ tính 01 công lấy nút biểu bì; bỏ công nội soi hoặc giải trình có chỉ định riêng." },
  ENDOSCOPY_DIAG_WITH_INTERVENTION: { title: "Nội soi chẩn đoán cùng ngày với nội soi can thiệp", todo: "Chỉ tính riêng nếu là lần độc lập, có chỉ định, thời điểm, kết quả riêng; nếu không thì bỏ dòng chẩn đoán." },
  EXAM_WITH_ENT_ENDOSCOPY: { title: "Công khám TMH cùng ngày nội soi TMH", todo: "Nếu bác sĩ dùng máy nội soi để khám thì chỉ thanh toán tiền khám, không tính nội soi." },
  SINUS_SURGERY_WITH_NASAL_POLYP: { title: "Cắt polyp mũi cùng ngày mở xoang", todo: "Chỉ tính thêm khi polyp mũi là tổn thương độc lập, có ghi nhận riêng trong hồ sơ." },
  THYROID_US_WITH_NECK_US: { title: "Siêu âm hạch cổ cùng ngày siêu âm tuyến giáp", todo: "Chỉ giữ khi có hội chẩn và lý do rõ trong hồ sơ; nếu không thì bỏ dòng siêu âm hạch." },
  TECHNIQUE_NOT_APPROVED_FOR_DEPT: { title: "Kỹ thuật chưa được duyệt cho khoa chỉ định", todo: "Khoa xin duyệt kỹ thuật (QLCL cập nhật danh mục) hoặc giải trình." },
};

// Nhóm lỗi BHXH có hướng dẫn riêng (theo tên sheet/chuyên đề của phần mềm Giám sát).
const BHXH_GUIDES: { re: RegExp; guide: CaseGuide }[] = [
  { re: /^KT251/, guide: {
    title: "Giường nằm ghép thanh toán sai tỷ lệ (KT251)",
    todo: "Giường dùng chung từ 4 giờ trở lên chỉ được thanh toán 50% (ghép 2 người) hoặc 33% (ghép 3 người trở lên). Đối chiếu giờ vào/ra từng người trên cùng mã giường; nếu thực tế không ghép thì giải trình kèm sơ đồ giường, nếu đúng ghép thì điều chỉnh tỷ lệ trên HIS.",
  } },
];

export function caseGuide(ruleCode: string | null | undefined, sourceFile?: string | null): CaseGuide | null {
  if (!ruleCode) return null;
  if (GUIDES[ruleCode]) return GUIDES[ruleCode];
  const m = /^BHXH_(.+?)(?:_RESULTS)?$/.exec(ruleCode);
  if (m) {
    const sheet = m[1];
    const special = BHXH_GUIDES.find((g) => g.re.test(sheet));
    if (special) return special.guide;
    return {
      title: `BHXH báo lỗi nhóm ${sheet}`,
      todo: `Mở sheet "${sheet} Results"${sourceFile ? ` trong file ${sourceFile}` : " trong file BHXH gửi"} để xem lý do chi tiết, rồi giải trình hoặc điều chỉnh hồ sơ.`,
    };
  }
  return { title: ruleCode, todo: GENERIC_TODO };
}

export const RISK_ICON: Record<string, string> = { HIGH: "🔴", MEDIUM: "🟡", LOW: "⚪" };
