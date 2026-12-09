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
    {menu ? <div role="menu" className="intake-menu-list">
      <style>{`.intake-menu-list{position:absolute;right:0;top:calc(100% + 6px);width:min(340px,calc(100vw - 32px));z-index:30;padding:6px;display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 12px 32px rgba(15,31,54,.16)}.intake-menu-list .im-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;border:0;background:transparent;border-radius:8px;padding:9px 12px;color:var(--text,#172126);cursor:pointer;font:inherit}.intake-menu-list .im-item:hover{background:#f1f5f9}.intake-menu-list .im-item strong{font-size:13px}.intake-menu-list .im-item span{font-size:11px;color:#64748b;line-height:1.4}`}</style>
      {canIncident ? <button type="button" role="menuitem" className="im-item" onClick={() => pick("INCIDENT")}><strong>Sự cố y khoa</strong><span>Có người bệnh bị ảnh hưởng hoặc suýt xảy ra</span></button> : null}
      {canFeedback ? <button type="button" role="menuitem" className="im-item" onClick={() => pick("FEEDBACK")}><strong>Phản ánh / Góp ý</strong><span>Từ người bệnh, thân nhân hoặc nhân viên</span></button> : null}
      {canIncident ? <Link role="menuitem" className="im-item" href="/incidents/quick" onClick={() => setMenu(false)}><strong>Báo cáo nhanh</strong><span>Điền tối thiểu, bổ sung sau</span></Link> : null}
    </div> : null}
    {canIncident ? <DomainCreateClient recordType="INCIDENT" workYear={year} controlledOpen={form === "INCIDENT"} onClosed={() => setForm(null)} /> : null}
    {canFeedback ? <DomainCreateClient recordType="FEEDBACK" workYear={year} controlledOpen={form === "FEEDBACK"} onClosed={() => setForm(null)} /> : null}
  </div>;
}
