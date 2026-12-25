import Link from "next/link";

// Khuôn dùng chung (lấy từ Kho hóa chất) cho mọi cụm nghiệp vụ: các tab theo ĐÚNG LUỒNG VIỆC nằm ngay trong trang
// + 1 thanh "Cần xử lý" dạng chip (bấm là tới đúng danh sách cần làm). Chỉ hiển thị; mỗi cụm tự tính số và quyền xem.
// more: tab phụ (Phân tích, Thang điểm, Đã ngừng...) nằm trong nút "⋯ Thêm" cuối thanh (anh chọn 25/12: mỗi thanh chỉ 4–5 tab chính).
export type FlowTab = { key: string; label: string; href: string; count: number | null; more?: boolean };
export type FlowChip = { n: number; tone: "danger" | "warning" | "info"; text: string; href: string };

export function WorkspaceFlowBar({ ariaLabel, tabs, active, chips, emptyText }: { ariaLabel: string; tabs: FlowTab[]; active: string; chips: FlowChip[]; emptyText: string }) {
  void chips; void emptyText; // Dòng "Cần xử lý" đã bỏ: Dashboard đã có.
  return <div className="cw-bar">
    <style>{`
      .cw-bar{display:flex;flex-direction:column;gap:10px}
      .cw-bar .cw-tabs{display:flex;flex-wrap:wrap;gap:2px;padding:3px;background:#eef2f7;border-radius:10px}
      @media(max-width:760px){.cw-bar .cw-tabs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch}}
      .cw-bar .cw-tabs a{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;border-radius:10px;padding:5px 10px;font-weight:700;font-size:12px;color:#475569;white-space:nowrap}
      .cw-bar .cw-tabs a:hover{background:#f8fafc}
      .cw-bar .cw-tabs a.active{background:#fff;color:var(--brand-dark,#172554);box-shadow:0 1px 4px rgba(15,31,54,.14)}
      .cw-bar .cw-tabs .cw-step{font-size:10px;font-weight:800;color:#94a3b8}
      .cw-bar .cw-tabs .cw-count{font-size:11px;font-weight:800;background:#e2e8f0;color:#334155;border-radius:999px;padding:1px 7px}
      .cw-bar .cw-tabs a.active .cw-count{background:#dbeafe;color:#1d4ed8}
      .cw-bar .cw-more{position:relative;flex:0 0 auto}
      .cw-bar .cw-more>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;border-radius:10px;padding:5px 10px;font-weight:700;font-size:12px;color:#475569;white-space:nowrap}
      .cw-bar .cw-more>summary::-webkit-details-marker{display:none}
      .cw-bar .cw-more>summary:hover,.cw-bar .cw-more[open]>summary{background:#f8fafc}
      .cw-bar .cw-more-list{position:absolute;z-index:40;top:calc(100% + 4px);right:0;min-width:200px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 12px 32px rgba(15,31,54,.16);padding:4px;display:flex;flex-direction:column}
      .cw-bar .cw-more-list a{display:flex;align-items:center;justify-content:space-between;gap:8px;border-radius:7px;padding:8px 10px;font-size:13px;font-weight:600;color:#334155}
      .cw-bar .cw-more-list a:hover{background:#f1f5f9}
      @media(max-width:760px){.cw-bar .cw-more-list{position:fixed;left:12px;right:12px;top:auto}}
      .cw-bar .cw-attn{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:12px;padding:10px 14px}
      .cw-bar .cw-attn-title{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#475569}
      .cw-bar .cw-attn-items{display:flex;flex-wrap:wrap;gap:6px}
      .cw-bar .cw-attn-item{display:inline-flex;align-items:center;gap:7px;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:10px;padding:5px 12px;font-size:12px;font-weight:600}
      .cw-bar .cw-attn-item:before{content:"";width:8px;height:8px;border-radius:50%;background:#94a3b8}
      .cw-bar .cw-attn-item.danger:before{background:#dc2626}.cw-bar .cw-attn-item.warning:before{background:#f59e0b}.cw-bar .cw-attn-item.info:before{background:#3b82f6}
      .cw-bar .cw-attn-item:hover{background:#f1f5f9}
      .cw-bar .cw-attn-none{font-size:12px;color:var(--muted)}
      .cw-bar .cw-attn{flex-wrap:nowrap}
      .cw-bar .cw-attn-title{flex:0 0 auto}
      .cw-bar .at-view{flex:1 1 auto;min-width:0;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 24px),transparent 100%)}
      .cw-bar .at-track{display:flex;width:max-content;align-items:center}
      .cw-bar .at-group{display:flex;gap:8px;padding-right:8px;flex:0 0 auto}
      .cw-bar .at-item,.cw-bar .at-group .cw-attn-item{white-space:nowrap;flex:0 0 auto}
      .cw-bar .at-view.is-running .at-track{animation:at-scroll linear infinite}
      .cw-bar .at-view.is-running:hover .at-track,.cw-bar .at-view.is-running:focus-within .at-track,.cw-bar .at-view.is-running:active .at-track{animation-play-state:paused}
      @keyframes at-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
      @media(prefers-reduced-motion:reduce){.cw-bar .at-view{overflow-x:auto;-webkit-mask-image:none;mask-image:none}.cw-bar .at-view.is-running .at-track{animation:none}}
    `}</style>
    {tabs.length > 2 ? <nav className="cw-tabs" aria-label={ariaLabel}>
      {tabs.filter((t) => !t.more || t.key === active).map((t) => <Link key={t.key} href={t.href} className={t.key === active ? "active" : ""} aria-current={t.key === active ? "page" : undefined}>
        {t.label}{t.count !== null ? <span className="cw-count">{t.count}</span> : null}
      </Link>)}
      {tabs.some((t) => t.more && t.key !== active) ? <details className="cw-more">
        <summary aria-label="Thêm tab">⋯ Thêm</summary>
        <div className="cw-more-list" role="menu">
          {tabs.filter((t) => t.more && t.key !== active).map((t) => <Link key={t.key} href={t.href} role="menuitem">
            {t.label}{t.count !== null ? <span className="cw-count">{t.count}</span> : null}
          </Link>)}
        </div>
      </details> : null}
    </nav> : null}
  </div>;
}
