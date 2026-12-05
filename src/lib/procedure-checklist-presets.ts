// Danh mục bảng kiểm "quy trình kỹ thuật" dựng sẵn. Đây là cấu trúc nghiệp vụ chung (không gắn với
// một bệnh viện/năm cụ thể): thêm quy trình mới = thêm một phần tử vào PROCEDURE_CHECKLIST_PRESETS.
// Nội dung là BẢN NHÁP chuẩn hoá từ thực hành điều dưỡng - kỹ thuật phổ biến; API chỉ tạo phiên bản
// DRAFT để khoa chuyên môn thẩm định/chỉnh theo quy trình nội bộ rồi mới phát hành.

export type ProcedureChecklistItem = { content: string; critical?: boolean; findingOnFail?: boolean };
export type ProcedureChecklistSection = { title: string; description?: string; items: ProcedureChecklistItem[] };
export type ProcedureChecklistPreset = {
  key: string;
  sourceCode: string;
  name: string;
  summary: string;
  description: string;
  sections: ProcedureChecklistSection[];
};

export const HEMODIALYSIS_PRESET: ProcedureChecklistPreset = {
  key: "HEMODIALYSIS",
  sourceCode: "PRESET:QTKT-LOC-THAN:V1",
  name: "Bảng kiểm quy trình kỹ thuật lọc máu (thận nhân tạo)",
  summary: "Một buổi lọc máu chu kỳ: chuẩn bị – bắt đầu – theo dõi – kết thúc – kiểm soát nhiễm khuẩn.",
  description:
    "Bảng kiểm quan sát việc thực hiện quy trình kỹ thuật lọc máu chu kỳ. Nội dung là bản nháp chuẩn hoá từ thực hành kỹ thuật phổ biến, " +
    "cần được Đơn vị Lọc máu/Khoa chuyên môn thẩm định và điều chỉnh theo quy trình nội bộ trước khi phát hành. " +
    "Mục đánh dấu 'then chốt' là mục ảnh hưởng trực tiếp đến an toàn người bệnh.",
  sections: [
    {
      title: "1. Chuẩn bị máy và hệ thống",
      description: "Trước khi tiếp nhận người bệnh vào buổi lọc.",
      items: [
        { content: "Máy lọc đã khử khuẩn/súc rửa và hoàn tất tự kiểm tra (self-test) theo hướng dẫn nhà sản xuất", critical: true },
        { content: "Kiểm tra chất lượng nước và dịch lọc đạt yêu cầu trước khi sử dụng (ghi nhận kết quả theo sổ theo dõi)" },
        { content: "Quả lọc và bộ dây còn hạn, bao gói nguyên vẹn, đúng loại theo chỉ định", critical: true },
        { content: "Lắp bộ dây và quả lọc đúng chiều, mồi và đuổi khí đầy đủ theo quy trình", critical: true },
        { content: "Các thông số cảnh báo/báo động của máy được bật và đặt đúng", critical: true },
      ],
    },
    {
      title: "2. Chuẩn bị người bệnh",
      description: "Nhận diện, đối chiếu y lệnh và đánh giá trước lọc.",
      items: [
        { content: "Nhận diện đúng người bệnh bằng tối thiểu 2 thông tin (họ tên, ngày sinh/mã người bệnh)", critical: true },
        { content: "Đối chiếu y lệnh lọc máu: thời gian, tốc độ máu, dịch lọc, chống đông, cân nặng khô mục tiêu", critical: true },
        { content: "Cân người bệnh và tính lượng dịch cần rút; ghi hồ sơ" },
        { content: "Đo và ghi dấu hiệu sinh tồn trước lọc (mạch, huyết áp, nhiệt độ)", critical: true, findingOnFail: true },
        { content: "Đánh giá đường vào mạch máu (cầu nối/FAV hoặc catheter): sờ rung, nghe thổi, dấu hiệu viêm, chảy máu" },
        { content: "Hỏi tiền sử dị ứng, triệu chứng bất thường và tuân thủ điều trị của người bệnh" },
      ],
    },
    {
      title: "3. Bắt đầu buổi lọc",
      description: "Tiếp cận mạch máu và kết nối hệ thống.",
      items: [
        { content: "Vệ sinh tay và mang phương tiện phòng hộ phù hợp trước khi tiếp cận đường vào mạch máu", critical: true },
        { content: "Sát khuẩn vùng chọc/đầu nối đúng kỹ thuật vô khuẩn, đủ thời gian tiếp xúc", critical: true },
        { content: "Đặt kim/kết nối catheter đúng kỹ thuật, cố định chắc chắn", critical: true },
        { content: "Cho chống đông theo y lệnh (hoặc ghi rõ lý do không dùng)" },
        { content: "Kiểm tra mọi điểm nối khoá chặt, kẹp mở đúng; bẫy khí và đầu dò áp lực hoạt động", critical: true },
        { content: "Tăng tốc độ máu từ từ về mức theo y lệnh; kiểm tra lại thông số trước khi để máy chạy" },
      ],
    },
    {
      title: "4. Theo dõi trong buổi lọc",
      items: [
        { content: "Theo dõi và ghi dấu hiệu sinh tồn đúng tần suất quy định trong buổi lọc", critical: true },
        { content: "Theo dõi áp lực tĩnh mạch/áp lực xuyên màng, tốc độ siêu lọc và ghi vào phiếu theo dõi" },
        { content: "Quan sát người bệnh: chuột rút, hạ huyết áp, buồn nôn, đau ngực, sốt/rét run; xử trí đúng phác đồ và báo bác sĩ khi cần", critical: true, findingOnFail: true },
        { content: "Mọi báo động của máy được xử lý kịp thời và ghi nhận" },
        { content: "Điều dưỡng ở vị trí có thể quan sát được người bệnh và máy trong suốt buổi lọc" },
      ],
    },
    {
      title: "5. Kết thúc buổi lọc",
      items: [
        { content: "Trả máu đúng quy trình, không để tồn máu trong dây và quả lọc không có chỉ định", critical: true },
        { content: "Rút kim/ngắt kết nối và cầm máu đủ thời gian; băng ép đúng kỹ thuật; catheter được khoá/đóng đúng quy định", critical: true },
        { content: "Cân người bệnh và đo dấu hiệu sinh tồn sau lọc; ghi hồ sơ" },
        { content: "Người bệnh ổn định trước khi rời đơn vị; được dặn dò chăm sóc đường vào mạch máu và chế độ ăn uống/nước" },
        { content: "Hoàn tất ghi chép buổi lọc (thông số, sự cố, người thực hiện) vào hồ sơ/sổ theo dõi" },
      ],
    },
    {
      title: "6. Kiểm soát nhiễm khuẩn và xử lý sau buổi lọc",
      items: [
        { content: "Vệ sinh tay đủ 5 thời điểm khi chăm sóc người bệnh lọc máu", critical: true },
        { content: "Thay găng giữa các người bệnh; không dùng chung vật dụng dễ lây chéo giữa các người bệnh", critical: true },
        { content: "Xử lý chất thải sắc nhọn và chất thải lây nhiễm đúng quy định, thùng không đầy quá mức quy định" },
        { content: "Khử khuẩn bề mặt máy, giường/ghế sau mỗi buổi lọc theo quy trình" },
        { content: "Người bệnh có nguy cơ lây nhiễm (viêm gan, HIV...) được bố trí theo quy định của đơn vị" },
      ],
    },
  ],
};

export const PROCEDURE_CHECKLIST_PRESETS: ProcedureChecklistPreset[] = [HEMODIALYSIS_PRESET];

export function findProcedureChecklistPreset(key: string) {
  return PROCEDURE_CHECKLIST_PRESETS.find((preset) => preset.key === key) ?? null;
}
