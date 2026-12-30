"use client";

import { useEffect, useState } from "react";
import { NumberedPager as Pager } from "@/components/numbered-pager";
import { askAddRule } from "./pay-sheet";

type TechRow = { id: string; code: string; name: string; group_name: string | null; technique_class: string | null; lines: number };
type Res = {
  techniques: { approved: number; missing: number; filtered: number; page: number; pageSize: number; dropped: number; rows: TechRow[]; groups: { name: string; count: number }[] };
  drugs: { with_condition: number; missing: number; rows: { code: string; active: string; brands: string[]; star: boolean; conditions: number }[] };
  vtyt: { active: number; missing: number; rows: { code: string; name: string | null }[] };
};
const n = (x: number) => x.toLocaleString("vi-VN");

/** Chỗ còn thiếu căn cứ: những mục mà phiếu điều kiện thanh toán sẽ báo "Chưa có căn cứ", để phòng KHTH bổ sung quy tắc theo thứ tự ưu tiên. */
export function BhytGapsPanel({ canManage }: { canManage: boolean }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { setPage(1); }, [q, group]);
  useEffect(() => {
    const t = setTimeout(async () => {
      setBusy(true); setErr("");
      try {
        const r = await fetch(`/api/bhyt-review/gaps?q=${encodeURIComponent(q.trim())}&group=${encodeURIComponent(group)}&page=${page}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không đọc được dữ liệu.");
        setRes(j);
      } catch (e: any) { setErr(e.message); }
      setBusy(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, group, page]);

  const t = res?.techniques;
  const addLabel = canManage ? "Thêm quy tắc ICD" : "Báo cần bổ sung";
  return (
    <section className="panel bhyt-gaps">
      <div className="panel-head"><h2>Chỗ còn thiếu căn cứ</h2></div>
      <div className="panel-body bhyt-case-result">
        <p className="scope-note">Những mục này khi tra cứu hoặc kiểm một ca sẽ hiện “Chưa có căn cứ” (phần mềm không tự kết luận đúng hay sai). Bổ sung quy tắc ICD theo quy trình kỹ thuật, hướng dẫn chẩn đoán điều trị của Bộ Y tế hoặc ghi chú thanh toán của danh mục; mục nào đã xuất hiện trong sổ rà soát được xếp lên đầu.</p>
        {err ? <div className="alert error">{err}</div> : null}
        {!res && busy ? <div className="empty-state compact">Đang đối chiếu danh mục với bộ quy tắc...</div> : null}
        {res ? (
          <div className="tc-kpis">
            <div className="tc-kpi"><span>Kỹ thuật đã duyệt chưa có quy tắc ICD</span><strong>{n(res.techniques.missing)} / {n(res.techniques.approved)}</strong></div>
            <div className="tc-kpi"><span>Thuốc có điều kiện thanh toán chưa có ICD</span><strong>{n(res.drugs.missing)} / {n(res.drugs.with_condition)}</strong></div>
            <div className="tc-kpi"><span>VTYT thầu còn hiệu lực chưa gắn kỹ thuật</span><strong>{n(res.vtyt.missing)} / {n(res.vtyt.active)}</strong></div>
          </div>
        ) : null}

        {t ? (
          <>
            <h3>Kỹ thuật đã duyệt cho khoa nhưng chưa có quy tắc ICD chỉ định</h3>
            <div className="tc-actions bhyt-drug-filters">
              <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mã hoặc tên kỹ thuật…" aria-label="Tìm kỹ thuật" /></label>
              <label className="bhyt-gaps-group"><select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm kỹ thuật">
                <option value="">Tất cả nhóm ({n(t.missing)})</option>
                {t.groups.map((g) => <option key={g.name} value={g.name}>{g.name} ({n(g.count)})</option>)}
              </select></label>
            </div>
            <p className="subline">{n(t.filtered)} kỹ thuật khớp bộ lọc.{t.dropped ? ` ${t.dropped} kỹ thuật trên trang này đã có quy tắc qua mã tương đương nên không hiện.` : ""}</p>
            <div className="table-wrap"><table className="bhyt-case-rules">
              <thead><tr><th>STT</th><th>Kỹ thuật</th><th>Nhóm</th><th>Đã gặp trong sổ rà soát</th><th>Việc cần làm</th></tr></thead>
              <tbody>{t.rows.map((r, i) => (
                <tr key={r.id}>
                  <td data-label="STT">{(t.page - 1) * t.pageSize + i + 1}</td>
                  <td data-label="Kỹ thuật"><span className="code-pill">{r.code}</span> {r.name}</td>
                  <td data-label="Nhóm">{r.group_name || "—"}{r.technique_class ? <span className="subline">{r.technique_class}</span> : null}</td>
                  <td data-label="Đã gặp trong sổ">{r.lines ? `${n(r.lines)} dòng` : "—"}</td>
                  <td data-label="Việc cần làm"><button type="button" className="button small secondary" onClick={() => askAddRule(r.code, r.name)}>{addLabel}</button></td>
                </tr>
              ))}</tbody>
            </table></div>
            {!busy && !t.rows.length ? <div className="empty-state compact">{t.missing ? "Không có kỹ thuật nào khớp bộ lọc." : "Mọi kỹ thuật đã duyệt đều có quy tắc ICD."}</div> : null}
            <Pager page={page} total={t.filtered} pageSize={t.pageSize} onPage={setPage} />

            <h3>Thuốc có điều kiện thanh toán nhưng chưa có mẫu ICD</h3>
            <p className="subline">Thuốc có ghi chú điều kiện ở danh mục thuốc BHYT hoặc dấu (*) phải hội chẩn. Không có mẫu ICD thì khi kiểm một ca phần mềm chỉ nhắc đọc điều kiện, không đối chiếu được chẩn đoán.</p>
            <div className="table-wrap"><table className="bhyt-case-rules">
              <thead><tr><th>STT</th><th>Hoạt chất</th><th>Điều kiện</th><th>Việc cần làm</th></tr></thead>
              <tbody>{res.drugs.rows.map((d, i) => (
                <tr key={`${d.code}|${d.active}`}>
                  <td data-label="STT">{i + 1}</td>
                  <td data-label="Hoạt chất">{d.active}{d.brands.length ? <span className="subline">{d.brands.join(", ")}</span> : null}</td>
                  <td data-label="Điều kiện">{d.conditions ? `${d.conditions} ghi chú điều kiện` : ""}{d.star ? <span className="status-badge info">Hội chẩn (*)</span> : null}</td>
                  <td data-label="Việc cần làm"><button type="button" className="button small secondary" onClick={() => askAddRule(d.code || d.active, d.active)}>{addLabel}</button></td>
                </tr>
              ))}</tbody>
            </table></div>
            {!res.drugs.rows.length ? <div className="empty-state compact">Mọi thuốc có điều kiện thanh toán đều đã có mẫu ICD.</div> : null}

            <h3>VTYT thầu còn hiệu lực chưa gắn mã kỹ thuật</h3>
            <p className="subline">VTYT thanh toán riêng phải đi kèm một kỹ thuật. Chưa gắn mã kỹ thuật thì phiếu của kỹ thuật không liệt kê được vật tư này; bổ sung cột mã DVKT trong file danh mục VTYT thầu rồi nạp lại ở Cấu hình.</p>
            {res.vtyt.rows.length ? (
              <div className="table-wrap"><table className="bhyt-case-rules">
                <thead><tr><th>STT</th><th>Mã vật tư</th><th>Tên vật tư</th></tr></thead>
                <tbody>{res.vtyt.rows.map((v, i) => <tr key={v.code}><td data-label="STT">{i + 1}</td><td data-label="Mã vật tư"><span className="code-pill">{v.code}</span></td><td data-label="Tên vật tư">{v.name || "—"}</td></tr>)}</tbody>
              </table></div>
            ) : <div className="empty-state compact">{res.vtyt.active ? "Mọi VTYT thầu còn hiệu lực đều đã gắn mã kỹ thuật." : "Danh mục VTYT thầu chưa có vật tư còn hiệu lực hôm nay."}</div>}
          </>
        ) : null}
      </div>
    </section>
  );
}
