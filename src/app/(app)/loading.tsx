// Khung chờ trong vùng nội dung khi chuyển trang: menu/thanh trên giữ nguyên, người dùng thấy phản hồi ngay
// thay vì đứng yên cho tới khi máy chủ dựng xong trang (tránh cảm giác "treo"/màn hình chờ).
export default function AppContentLoading() {
  return (
    <div className="umc-skeleton" role="status" aria-label="Đang tải trang">
      <div className="umc-skel-bar umc-skel-title" />
      <div className="umc-skel-bar umc-skel-sub" />
      <div className="umc-skel-row">
        <div className="umc-skel-card" /><div className="umc-skel-card" /><div className="umc-skel-card" /><div className="umc-skel-card" />
      </div>
      <div className="umc-skel-panel" />
    </div>
  );
}
