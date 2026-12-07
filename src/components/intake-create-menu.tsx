"use client";
import Link from "next/link";
import { useState } from "react";
import { DomainCreateClient } from "@/components/domain-create-client";

// Một nút "Ghi nhận mới" duy nhất cho màn Sự cố & Phản ánh: chọn loại hồ sơ rồi mở đúng biểu mẫu.
export function IntakeCreateMenu({ year, canIncident, canFeedback }: { year: number; canIncident: boolean; canFeedback: boolean }) {
  const [menu, setMenu] = useState(false);
  const [form, setForm] = useState<"INCIDENT" | "FEEDBACK" | null>(null);
  if (!canIncident && !canFeedback) return null;
  const pick = (t: "INCIDENT" | "FEEDBACK") => { setMenu(false); setForm(t); };
  return <div style={{ position: "relative", display: "inline-block" }}>
    <button type="button" className="button primary" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>+ Ghi nhận mới ▾</button>
    {menu ? <div role="menu" className="panel" style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", minWidth: 290, zIndex: 30, padding: 6, display: "grid", gap: 2 }}>
      {canIncident ? <button type="button" role="menuitem" className="button tertiary" style={{ justifyContent: "flex-start", textAlign: "left" }} onClick={() => pick("INCIDENT")}><strong>Sự cố y khoa</strong>&nbsp;· có người bệnh bị ảnh hưởng hoặc suýt xảy ra</button> : null}
      {canFeedback ? <button type="button" role="menuitem" className="button tertiary" style={{ justifyContent: "flex-start", textAlign: "left" }} onClick={() => pick("FEEDBACK")}><strong>Phản ánh / Góp ý</strong>&nbsp;· từ người bệnh, thân nhân hoặc nhân viên</button> : null}
      {canIncident ? <Link role="menuitem" className="button tertiary" style={{ justifyContent: "flex-start" }} href="/incidents/quick" onClick={() => setMenu(false)}><strong>Báo cáo nhanh</strong>&nbsp;· điền tối thiểu, bổ sung sau</Link> : null}
    </div> : null}
    {canIncident ? <DomainCreateClient recordType="INCIDENT" workYear={year} controlledOpen={form === "INCIDENT"} onClosed={() => setForm(null)} /> : null}
    {canFeedback ? <DomainCreateClient recordType="FEEDBACK" workYear={year} controlledOpen={form === "FEEDBACK"} onClosed={() => setForm(null)} /> : null}
  </div>;
}
