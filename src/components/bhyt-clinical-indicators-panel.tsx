"use client";

import { useEffect, useMemo, useState } from "react";
import { sanitizeClinicalIndicators, type ClinicalIndicatorSummary } from "@/lib/bhyt-clinical-indicators";
import { useGuidelineData } from "@/components/bhyt-guideline-data";

const pct = (num: number, denom: number) => (denom ? `${Math.round((num / denom) * 1000) / 10}%`.replace(".", ",") : "—");

/** Bảng chỉ số quản trị lâm sàng của một file (hiện ở Rà soát khi kiểm tra thử và ở Tổng hợp cho quản lý theo lô). */
export function ClinicalIndicatorTable({ summary, onOpenGuideline }: { summary: ClinicalIndicatorSummary; onOpenGuideline?: (q: string) => void }) {
  const { lib } = useGuidelineData();
  const groups = useMemo(() => new Map((lib?.groups ?? []).map((g) => [g.id, g])), [lib]);
  if (!summary.items.length) return <p className="tiny muted">File không có hồ sơ thuộc các nhóm bệnh có chỉ số (đái tháo đường, nhiễm khuẩn huyết, viêm phổi nội trú, suy tim, Dengue, tuyến giáp, loãng xương, tổn thương thận cấp).</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Nhóm hồ sơ</th><th>Chỉ số</th><th>Đạt / đánh giá được</th><th>Tỷ lệ</th><th>Căn cứ và cách đếm</th></tr></thead>
        <tbody>
          {summary.items.map((it) => {
            const g = groups.get(it.group);
            return (
              <tr key={it.id}>
                <td>{it.population}</td>
                <td><strong>{it.label}</strong></td>
                <td>{it.num.toLocaleString("vi-VN")} / {it.denom.toLocaleString("vi-VN")}{it.unassessable ? <span className="subline">{it.unassessable.toLocaleString("vi-VN")} hồ sơ thiếu giờ y lệnh, chưa đánh giá</span> : null}</td>
                <td><strong>{pct(it.num, it.denom)}</strong></td>
                <td>{g ? <><b>{g.current.split(";")[0]}</b>. </> : null}{it.note}{g && onOpenGuideline ? <> <button type="button" className="link-button" onClick={() => onOpenGuideline(g.name)}>Xem phác đồ</button></> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

type BatchRow = { id: string; label: string; period: string | null; created_at: string; run_report?: { clinical?: unknown } | null };

/** Tổng hợp cho quản lý: chỉ số quản trị lâm sàng của các lô đã ghi vào sổ (mỗi lô một bảng, mới nhất trước). */
export function BhytClinicalIndicatorsPanel({ onOpenGuideline }: { onOpenGuideline?: (q: string) => void }) {
  const [rows, setRows] = useState<BatchRow[] | null>(null);
  const [err, setErr] = useState("");
  const [pick, setPick] = useState("");
  useEffect(() => {
    fetch("/api/bhyt-review/batches", { cache: "no-store" }).then(async (r) => { if (!r.ok) throw Error(); setRows(((await r.json()).batches ?? []) as BatchRow[]); }).catch(() => setErr("Không tải được danh sách lô."));
  }, []);
  const withData = useMemo(() => (rows ?? []).map((b) => ({ b, s: sanitizeClinicalIndicators(b.run_report?.clinical) })).filter((x): x is { b: BatchRow; s: ClinicalIndicatorSummary } => !!x.s), [rows]);
  const cur = withData.find((x) => x.b.id === pick) ?? withData[0];
  return (
    <section className="panel">
      <div className="panel-title"><div><h2>Chỉ số quản trị lâm sàng theo phác đồ Bộ Y tế</h2><p>Tính từ file XML khi ghi vào sổ, đếm theo hồ sơ và mã bệnh chính. Đây là số liệu theo dõi chất lượng điều trị, không phải cảnh báo xuất toán.</p></div></div>
      {err ? <p className="tiny">{err}</p> : !rows ? <p className="tiny">Đang tải…</p> : !cur ? <p className="tiny muted">Chưa có lô nào có chỉ số. Chỉ số được tính cho các file ghi vào sổ từ bản cập nhật này; file đã ghi trước đó cần nạp lại để có chỉ số.</p> : <>
        {withData.length > 1 ? <label className="tiny">Lô: <select value={cur.b.id} onChange={(e) => setPick(e.target.value)}>{withData.map(({ b }) => <option key={b.id} value={b.id}>{b.label}{b.period ? ` · ${b.period}` : ""} · {new Date(b.created_at).toLocaleDateString("vi-VN")}</option>)}</select></label> : <p className="tiny">Lô: <strong>{cur.b.label}</strong></p>}
        <p className="tiny muted">{cur.s.cases.toLocaleString("vi-VN")} hồ sơ trong file. Hồ sơ thiếu xét nghiệm trong file có thể đã làm ở đợt khám trước; khi rà, mở hồ sơ để xem.</p>
        <ClinicalIndicatorTable summary={cur.s} onOpenGuideline={onOpenGuideline} />
      </>}
    </section>
  );
}
