// Dòng "Quản lý theo quá trình" dùng chung - khuôn Kho hóa chất: chỉ 1 dòng gọn (mục đích), bấm mới xổ chi tiết
// (các bước quy trình, nguyên tắc, nghiệp vụ liên kết). Giữ đủ nội dung TQM, chỉ không chiếm 3 dòng trên mọi trang.
// showSteps: trang có thanh luồng việc riêng - phần xổ ra hiện các bước quy trình hồ sơ thay cho khối bước riêng.
export function TqmPrincipleLine({ purpose, workflow, principle, related }: { purpose: string; workflow: string[]; principle?: string; related: { label: string; href: string }[]; showSteps?: boolean }) {
  return null; // Theo yêu cầu: bỏ dòng "Quản lý theo quá trình" trên mọi trang (chiếm diện tích).
}
