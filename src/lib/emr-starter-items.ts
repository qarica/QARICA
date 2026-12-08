// Bộ hạng mục khởi đầu chung cho mọi khoa lâm sàng (cấu trúc nghiệp vụ chung, không gắn tổ chức/năm).
export const EMR_STARTER_ITEMS: { category: string; title: string; description: string }[] = [
  { category: "QUY_TRINH", title: "Rà soát quy trình khi dùng EMR", description: "Rà soát quy trình nghiệp vụ của khoa cần điều chỉnh khi chuyển sang bệnh án điện tử." },
  { category: "DAO_TAO", title: "Đào tạo sử dụng EMR cho nhân viên", description: "Lập danh sách và lịch đào tạo sử dụng EMR cho nhân viên của khoa." },
  { category: "CHU_KY_SO", title: "Cấp và kiểm tra chữ ký số", description: "Rà soát nhân sự cần chữ ký số và hiệu lực chữ ký." },
  { category: "THIET_BI_CNTT", title: "Rà soát thiết bị CNTT tại khoa", description: "Kiểm tra máy tính, mạng, máy in phục vụ EMR." },
  { category: "TAI_LIEU_HUONG_DAN", title: "Tài liệu hướng dẫn sử dụng EMR", description: "Chuẩn bị tài liệu hướng dẫn thao tác cho khoa." },
];
