// Splash hiển thị trong lúc route/layout gốc đang tải (Next.js Suspense fallback tự
// động bọc children của app/layout.tsx). Đây KHÔNG phải màn hình splash gốc của hệ
// điều hành khi mở PWA đã cài đặt - màn hình đó do Android/Chrome tự dựng từ
// icon + tên + background_color trong manifest (xem src/app/manifest.ts), không thể
// nhúng wordmark/tagline/wave vào đó bằng web tech thuần. Component này phủ trải
// nghiệm splash đầy đủ cho các lượt tải trong trình duyệt/PWA sau khi JS đã chạy.
export default function RootLoading() {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 22,
        background: "#ffffff",
        position: "relative",
        overflow: "hidden",
        padding: "24px",
      }}
    >
      {/* Biểu tượng QARICA mới: 2 cá koi đỏ cam lội vòng thành chữ Q (anh chốt 25/12/2026); tự dừng khi máy bật giảm chuyển động. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/qarica-koi-animated.svg" alt="QARICA" width={128} height={128} style={{ position: "relative" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <strong style={{ fontSize: 26, fontWeight: 800, letterSpacing: "0.02em", color: "#0a4d40" }}>QARICA</strong>
        <span style={{ fontSize:12, fontWeight: 700, letterSpacing: "0.22em", color: "#5b6b82", textTransform: "uppercase" }}>
          Quality · Safety · Improvement
        </span>
      </div>
      {/* Sóng nước cùng ảnh với khung QARICA (anh yêu cầu 25/12/2026), thay 2 dải sóng vẽ tay cũ. */}
      <div
        aria-hidden="true"
        className="qarica-splash-wave"
        style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "url(/brand/water-wave-header.jpg) right -8vw top -6vh / min(1100px, 120vw) auto no-repeat, url(/brand/water-wave-sidebar.jpg) left -4vw bottom -10vh / min(560px, 70vw) auto no-repeat", opacity: 0.9 }}
      />
    </div>
  );
}
