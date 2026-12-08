import Link from "next/link";

type Props = { openFindings: number; overdueFindings: number; capaDue: number; projectPct: number };

export function TqmInterventionLoop({ openFindings, overdueFindings, capaDue, projectPct }: Props) {
  const statusText = { good: "Ổn định", watch: "Cần theo dõi", risk: "Ưu tiên xử lý" } as const;
  const stages = [
    { label: "Điểm chưa đạt & RCA", value: `${openFindings} đang mở`, note: overdueFindings ? `${overdueFindings} quá hạn xử lý` : "Không có điểm chưa đạt quá hạn", href: "/findings", tone: overdueFindings ? "risk" : "watch" },
    { label: "CAPA & đánh giá hiệu lực", value: `${capaDue} cần đánh giá`, note: "Không đóng nếu chưa có bằng chứng hiệu lực", href: "/capa", tone: capaDue ? "risk" : "good" },
    { label: "Cải tiến & duy trì", value: `${projectPct}% tiến độ`, note: "Theo dõi kết quả, duy trì và nhân rộng", href: "/improvement/projects", tone: projectPct >= 85 ? "good" : "watch" },
  ] as const;

  return (
    <section className="tqm-intervention-loop panel">
      <style>{`
        .tqm-intervention-loop{padding:18px}
        .tqm-loop-head{margin-bottom:13px}.tqm-loop-head h2{margin:0;font-size:16px}.tqm-loop-head p{margin:4px 0 0;color:#74838a;font-size:11px}
        .tqm-loop-grid{display:flex;align-items:stretch;gap:0;overflow-x:auto}
        .tqm-loop-card{display:block;flex:1;min-width:170px;border:1px solid #e1eaec;border-radius:14px;padding:14px;text-decoration:none;background:#fbfdfd;transition:.2s}
        .tqm-loop-card:hover{border-color:#9fc4eb;box-shadow:0 8px 18px rgba(16,40,72,.08);transform:translateY(-1px)}
        .tqm-loop-card header{display:flex;justify-content:space-between;gap:8px;align-items:center}.tqm-loop-card header strong{color:#244148;font-size:12px}
        .tqm-loop-status{display:inline-flex;align-items:center;gap:4px;font-size:9px;font-weight:800;color:#166534}
        .tqm-loop-status i{width:9px;height:9px;border-radius:50%;background:#16a34a;flex:none}.tqm-loop-card.watch .tqm-loop-status{color:#9a5a05}.tqm-loop-card.watch .tqm-loop-status i{background:#d97706}.tqm-loop-card.risk .tqm-loop-status{color:#a72b35}.tqm-loop-card.risk .tqm-loop-status i{background:#dc2626}
        .tqm-loop-value{display:block;margin-top:12px;color:#173f45;font-size:16px;font-weight:800;line-height:1.3}
        .tqm-loop-note{display:block;margin-top:5px;color:#74868a;font-size:10px;line-height:1.4}
        .tqm-loop-connector{flex:0 0 auto;width:26px;display:flex;align-items:center;justify-content:center;color:#94a3b8}
        @media(max-width:680px){.tqm-loop-grid{flex-direction:column}.tqm-loop-connector{width:100%;height:20px;transform:rotate(90deg)}}
      `}</style>
      <div className="tqm-loop-head"><h2>Vòng can thiệp chất lượng</h2><p>Điểm chưa đạt → RCA/việc khắc phục → CAPA → đánh giá hiệu lực → cải tiến duy trì.</p></div>
      <div className="tqm-loop-grid">
        {stages.map((stage, i) => <>
          <Link href={stage.href} className={`tqm-loop-card ${stage.tone}`} key={stage.label}>
            <header><strong>{stage.label}</strong><span className="tqm-loop-status"><i />{statusText[stage.tone]}</span></header>
            <span className="tqm-loop-value">{stage.value}</span>
            <span className="tqm-loop-note">{stage.note}</span>
          </Link>
          {i < stages.length - 1 ? <span className="tqm-loop-connector" key={`c-${stage.label}`} aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6"/></svg></span> : null}
        </>)}
      </div>
    </section>
  );
}
