import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { WaterSplash } from "@/components/water-splash";

export default function LoginPage(){
  return <main className="login-page lx">
    <div className="lx-bg" aria-hidden="true"><WaterSplash className="lx-splash" target=".login-hero .lx-logo" every={9} /></div>
    <section className="login-hero">
      <div className="login-hero-inner">
        <div className="login-brand-row">
          <Image className="lx-logo" src="/brand/qarica-q-xanh.svg" alt="" width={96} height={96} priority aria-hidden="true" />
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
