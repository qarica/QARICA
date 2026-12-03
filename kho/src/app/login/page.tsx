import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return <main className="login-page">
    <section className="login-hero">
      <div className="login-hero-decor" aria-hidden="true"></div>
      <div className="login-hero-inner">
        <div className="login-brand-row"><strong className="login-brand-word">KHO XÉT NGHIỆM</strong></div>
        <p className="login-tagline">HÓA CHẤT · VẬT TƯ Y TẾ · NHẬP – XUẤT – TỒN</p>
      </div>
    </section>
    <section className="login-panel">
      <div className="login-hero-decor login-panel-decor" aria-hidden="true"></div>
      <Suspense fallback={<div className="login-card"><div className="empty-state">Đang tải...</div></div>}><LoginForm /></Suspense>
    </section>
  </main>;
}
