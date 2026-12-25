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
      <svg style={{ position: "relative" }} width="88" height="88" viewBox="0 0 128 128" role="img" aria-label="QARICA">
        <defs>
          <linearGradient id="qarica-splash-grad" x1="18" y1="14" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#0b1e46" />
            <stop offset="0.38" stopColor="#1450c9" />
            <stop offset="0.7" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#2dd4bf" />
          </linearGradient>
        </defs>
        <path d="M84 29.36 A40 40 0 1 1 44 29.36" fill="none" stroke="url(#qarica-splash-grad)" strokeWidth="16" strokeLinecap="round" />
        <path d="M75.31 75.31 L106.43 106.43" fill="none" stroke="url(#qarica-splash-grad)" strokeWidth="16" strokeLinecap="round" />
      </svg>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <strong style={{ fontSize: 26, fontWeight: 800, letterSpacing: "0.02em", color: "#0b1e46" }}>QARICA</strong>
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
