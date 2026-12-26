import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { WaterMark } from "@/components/water-mark";

export default function LoginPage(){
  return <main className="login-page lx">
    <section className="login-hero">
      <div className="login-hero-inner">
        <div className="login-brand-row">
          <WaterMark size={96} />
          <strong className="login-brand-word lx-word">QARICA</strong>
        </div>
        <span className="lx-streak" aria-hidden="true" />
        <p className="login-tagline lx-word">QUALITY · RISK · INCIDENT · COMPLIANCE</p>
      </div>
    </section>
    <section className="login-panel">
      <div className="login-lang-select" aria-hidden="true">🌐 Tiếng Việt</div>
      <Suspense fallback={<div className="login-card"><div className="empty-state">Đang tải...</div></div>}><LoginForm/></Suspense>
    </section>
  </main>;
}
