"use client";
// Nghiệm thu NCKH/SKCT, phần sau phân bổ hội đồng: chấm điểm (mỗi thành viên một phiếu), biên bản họp do thư ký nhập,
// tổng hợp điểm và quyết định công nhận (in, Word, Excel). Theo mẫu Hội đồng nghiệm thu đã dùng.
import { Fragment, useMemo, useState } from "react";
import { VnDateInput } from "@/components/vn-date-input";
import { API, Modal, call, downloadFile } from "@/components/research-acceptance-ui";
import { ITEM_TYPE_LABEL, ITEM_TYPE_SHORT, RESULTS, RESULT_LABEL, councilOrder, dmy, hhmm, type CouncilRow, type ItemRow, type ItemType } from "@/lib/research-acceptance";
import {
  DEFAULT_DECISION_SETTINGS, MEMBER_ROLE_LABEL, autoConclusion, bandsText, fmtScore, groupTotal, scoreLeaves, scorersOf, sortMembers, summarizeItemScores, validateScoreForm,
  type DecisionSettings, type GradeBand, type MemberRow, type ScoreForm, type ScoreForms, type ScoreRow,
} from "@/lib/research-acceptance-scoring";

export type ScoringRound = {
  id: string; work_year: number; session_date: string | null; day_start: string; score_forms: ScoreForms; decision_settings: DecisionSettings;
  council_decision_ref: string | null; council_decision_date: string | null;
};
type Common = {
  round: ScoringRound; items: ItemRow[]; councils: CouncilRow[]; members: MemberRow[]; scores: ScoreRow[];
  canManage: boolean; busy: boolean; deptOf: (it: ItemRow) => string;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>; refresh: () => Promise<void>;
};

const printHref = (roundId: string, view: string, extra = "") => `/improvement/acceptance/in?round=${roundId}&view=${view}${extra}`;

function CouncilPicker({ councils, value, onChange, counts }: { councils: CouncilRow[]; value: string; onChange: (v: string) => void; counts: Map<string, number> }) {
  return (
    <div className="tc-chips" role="group" aria-label="Chọn hội đồng">
      {councils.map((c) => <button key={c.id} type="button" className={`tc-chip${value === c.id ? " active" : ""}`} aria-pressed={value === c.id} onClick={() => onChange(c.id)}>{c.name} ({counts.get(c.id) ?? 0})</button>)}
    </div>
  );
}

function useCouncilPick(councils: CouncilRow[]) {
  const [pick, setPick] = useState("");
  const value = councils.some((c) => c.id === pick) ? pick : councils[0]?.id ?? "";
  return [value, setPick] as const;
}

const gradeTone = (g: GradeBand | null) => (!g ? "muted" : g.pass ? "success" : "danger");

// ---------------- Chấm điểm ----------------
export function ScoringView(p: Common) {
  const [councilId, setCouncilId] = useCouncilPick(p.councils);
  const [open, setOpen] = useState<{ item: ItemRow; member: MemberRow } | null>(null);
  const counts = useMemo(() => new Map(p.councils.map((c) => [c.id, p.items.filter((it) => it.council_id === c.id).length])), [p.councils, p.items]);
  const council = p.councils.find((c) => c.id === councilId) ?? null;
  const list = councilOrder(p.items.filter((it) => it.council_id === councilId));
  const scorers = scorersOf(p.members, councilId);
  const secretary = sortMembers(p.members.filter((m) => m.council_id === councilId && !m.is_scorer));
  const scoreOf = (it: ItemRow, m: MemberRow) => p.scores.find((s) => s.item_id === it.id && s.member_id === m.id) ?? null;
  const done = list.reduce((n, it) => n + scorers.filter((m) => scoreOf(it, m)).length, 0);
  if (!p.councils.length) return <section className="panel empty-state">Đợt chưa có hội đồng. Thêm hội đồng ở phần Hội đồng & lịch báo cáo.</section>;
  return (
    <section className="panel">
      <div className="toolbar">
        <div className="toolbar-left"><CouncilPicker councils={p.councils} value={councilId} onChange={setCouncilId} counts={counts} /></div>
        <div className="rac-round-actions">
          <span className="status-badge info">Đã chấm {done}/{list.length * scorers.length} phiếu</span>
          <a className="button secondary small" href={printHref(p.round.id, "score", `&council=${councilId}`)} target="_blank" rel="noreferrer">In bảng điểm hội đồng này</a>
        </div>
      </div>
      <p className="rac-caption">
        {council?.location ? `${council.location}. ` : ""}Mỗi thành viên chấm một phiếu cho từng hồ sơ; điểm trung bình tính từ các phiếu đã chấm.
        {secretary.length ? ` ${secretary.map((m) => `${MEMBER_ROLE_LABEL[m.role]} ${m.full_name}`).join(", ")} không chấm điểm.` : ""}
        {" "}Thang SKCT {p.round.score_forms.SKCT.max} điểm, NCKH {p.round.score_forms.NCKH.max} điểm.
      </p>
      {!scorers.length ? <div className="empty-state">Hội đồng chưa có thành viên chấm điểm. Thêm thành viên ở phần Hội đồng & lịch báo cáo (nút Sửa của hội đồng).</div> : (
        <div className="table-wrap">
          <table className="rac-score-table">
            <thead><tr><th>TT</th><th>Mã số</th><th>Tên đề tài / sáng kiến</th><th>Loại</th>{scorers.map((m) => <th key={m.id} className="rac-score-col">{m.full_name}<span className="subline">{MEMBER_ROLE_LABEL[m.role]}</span></th>)}<th>Số phiếu</th><th>Điểm TB</th><th>Xếp loại</th><th>Bảng điểm</th></tr></thead>
            <tbody>
              {list.map((it, i) => {
                const sum = summarizeItemScores(it, p.members, p.scores, p.round.score_forms);
                const max = p.round.score_forms[it.item_type].max;
                return (
                  <tr key={it.id}>
                    <td>{it.present_order ?? i + 1}</td>
                    <td className="rac-nw">{it.reg_code || "—"}</td>
                    <td className="rac-title">{it.title}<span className="subline">{it.lead_name || ""}</span></td>
                    <td><span className={`rac-type ${it.item_type}`}>{ITEM_TYPE_SHORT[it.item_type]}</span></td>
                    {scorers.map((m) => {
                      const s = scoreOf(it, m);
                      return <td key={m.id} className="rac-score-cell">{p.canManage
                        ? <button type="button" className={`rac-score-btn${s ? " done" : ""}`} disabled={p.busy} onClick={() => setOpen({ item: it, member: m })} aria-label={`${s ? "Sửa" : "Chấm"} phiếu của ${m.full_name} cho ${it.reg_code || it.title}`}>{s ? fmtScore(s.total) : "Chấm"}</button>
                        : s ? fmtScore(s.total) : "—"}</td>;
                    })}
                    <td className="rac-nw">{sum.count}/{sum.expected}</td>
                    <td className="rac-nw"><b>{sum.average === null ? "—" : fmtScore(sum.average)}</b><span className="subline">/{max}</span></td>
                    <td>{sum.grade ? <span className={`status-badge ${gradeTone(sum.grade)}`}>{sum.grade.label}</span> : <span className="subline">Chưa có điểm</span>}{sum.count && !sum.complete ? <span className="subline">còn {sum.expected - sum.count} phiếu</span> : null}</td>
                    <td><a className="button small secondary" href={printHref(p.round.id, "score", `&item=${it.id}`)} target="_blank" rel="noreferrer">In</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length ? <div className="empty-state compact">Hội đồng chưa có hồ sơ được phân bổ.</div> : null}
        </div>
      )}
      {open ? <ScoreModal {...open} form={p.round.score_forms[open.item.item_type]} existing={scoreOf(open.item, open.member)} busy={p.busy} deptLabel={p.deptOf(open.item)}
        nextItem={list.find((x, idx) => idx > list.findIndex((y) => y.id === open.item.id) && !scoreOf(x, open.member)) ?? null}
        onClose={() => setOpen(null)}
        onSave={async (scores, comment, goNext) => {
          const next = list.find((x, idx) => idx > list.findIndex((y) => y.id === open.item.id) && !scoreOf(x, open.member)) ?? null;
          const ok = await p.run(async () => { await call(`${API}/items/${open.item.id}/scores`, "POST", { member_id: open.member.id, scores, comment }); await p.refresh(); }, `Đã lưu phiếu chấm của ${open.member.full_name}.`);
          if (ok) setOpen(goNext && next ? { item: next, member: open.member } : null);
        }}
        onDelete={async (s) => {
          if (!window.confirm(`Xóa phiếu chấm của ${open.member.full_name} cho hồ sơ ${open.item.reg_code || open.item.title}?`)) return;
          const ok = await p.run(async () => { await call(`${API}/scores/${s.id}`, "DELETE"); await p.refresh(); }, "Đã xóa phiếu chấm.");
          if (ok) setOpen(null);
        }} /> : null}
    </section>
  );
}

function ScoreModal({ item, member, form, existing, busy, deptLabel, nextItem, onClose, onSave, onDelete }: {
  item: ItemRow; member: MemberRow; form: ScoreForm; existing: ScoreRow | null; busy: boolean; deptLabel: string; nextItem: ItemRow | null;
  onClose: () => void; onSave: (scores: Record<string, number>, comment: string, goNext: boolean) => void; onDelete: (s: ScoreRow) => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(scoreLeaves(form).map((l) => [l.key, existing?.scores?.[l.key] !== undefined ? String(existing.scores[l.key]) : ""])));
  const [comment, setComment] = useState(existing?.comment || "");
  const parsed = Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v.trim() === "" ? NaN : Number(v.replace(",", "."))]));
  const leaves = scoreLeaves(form);
  const errors = leaves.flatMap((l) => { const v = parsed[l.key]; return Number.isFinite(v) && (v < 0 || v > l.max) ? [`${l.key}: từ 0 đến ${l.max}`] : []; });
  const filled = leaves.filter((l) => Number.isFinite(parsed[l.key])).length;
  const total = leaves.reduce((s, l) => s + (Number.isFinite(parsed[l.key]) ? parsed[l.key] : 0), 0);
  const complete = filled === leaves.length && !errors.length;
  const nums = Object.fromEntries(Object.entries(parsed).filter(([, v]) => Number.isFinite(v))) as Record<string, number>;
  const input = (key: string, max: number, label: string) => (
    <input className="rac-score-input" inputMode="decimal" aria-label={`Điểm ${label}`} placeholder={`0–${max}`} value={vals[key] ?? ""} onChange={(e) => setVals({ ...vals, [key]: e.target.value })} />
  );
  return (
    <Modal title={`Phiếu chấm điểm: ${item.reg_code || ITEM_TYPE_SHORT[item.item_type]}`} wide onClose={onClose} footer={<>
      {existing ? <button type="button" className="button danger" disabled={busy} onClick={() => onDelete(existing)}>Xóa phiếu</button> : null}
      <button type="button" className="button secondary" onClick={onClose}>Hủy</button>
      {nextItem ? <button type="button" className="button secondary" disabled={busy || !complete} onClick={() => onSave(nums, comment, true)}>Lưu, chấm hồ sơ tiếp</button> : null}
      <button type="button" className="button primary" disabled={busy || !complete} onClick={() => onSave(nums, comment, false)}>Lưu phiếu chấm</button>
    </>}>
      <dl className="rac-info">
        <div className="wide"><dt>{ITEM_TYPE_LABEL[item.item_type]}</dt><dd><b>{item.title}</b></dd></div>
        <div><dt>Chủ nhiệm</dt><dd>{item.lead_name || "—"}</dd></div>
        <div><dt>Khoa / Phòng</dt><dd>{deptLabel || "—"}</dd></div>
        <div><dt>Người chấm</dt><dd><b>{member.full_name}</b> ({MEMBER_ROLE_LABEL[member.role]})</dd></div>
      </dl>
      <h3 className="rac-form-h">{form.title} ({form.groups.length} tiêu chuẩn · tối đa {form.max} điểm)</h3>
      <div className="table-wrap"><table className="rac-crit">
        <thead><tr><th>STT</th><th>Tiêu chuẩn & nội dung đánh giá</th><th>Điểm tối đa</th><th>Điểm chấm</th></tr></thead>
        <tbody>{form.groups.map((g) => (
          <Fragment key={g.key}>
            <tr className="rac-group-row"><td><b>{g.key}</b></td><td><b>{g.title}</b></td><td className="c"><b>{g.max}</b></td><td>{g.items.length ? <span className="subline">Cộng: {fmtScore(groupTotal(g, nums)) || "…"}</span> : input(g.key, g.max, g.title)}</td></tr>
            {g.items.map((l) => <tr key={l.key}><td>{l.key}</td><td>{l.title}</td><td className="c">{l.max}</td><td>{input(l.key, l.max, l.title)}</td></tr>)}
          </Fragment>
        ))}
          <tr className="rac-group-row"><td colSpan={2}><b>TỔNG ĐIỂM</b>{!complete ? <span className="subline">Chấm đủ {leaves.length} mục ({filled}/{leaves.length})</span> : null}</td><td className="c"><b>{form.max}</b></td><td><b>{fmtScore(Math.round(total * 100) / 100)}</b></td></tr>
        </tbody>
      </table></div>
      {errors.length ? <div className="alert error" role="alert">Điểm vượt khung: {errors.join("; ")}.</div> : null}
      <p className="rac-hint">Thang xếp loại: {bandsText(form)}.</p>
      <label className="rac-block"><span>Nhận xét / ý kiến góp ý của thành viên Hội đồng</span><textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ưu điểm, hạn chế cần chỉnh sửa hoặc đề xuất nhân rộng…" /></label>
    </Modal>
  );
}

// ---------------- Biên bản họp ----------------
export function MinutesView(p: Common) {
  const [councilId, setCouncilId] = useCouncilPick(p.councils);
  const [open, setOpen] = useState<ItemRow | null>(null);
  const [err, setErr] = useState("");
  const counts = useMemo(() => new Map(p.councils.map((c) => [c.id, p.items.filter((it) => it.council_id === c.id).length])), [p.councils, p.items]);
  const list = councilOrder(p.items.filter((it) => it.council_id === councilId));
  const saved = list.filter((it) => it.minutes_saved_at).length;
  const secretary = sortMembers(p.members.filter((m) => m.council_id === councilId && m.role === "SECRETARY"))[0];
  if (!p.councils.length) return <section className="panel empty-state">Đợt chưa có hội đồng.</section>;
  const word = async (url: string, name: string) => { setErr(""); try { await downloadFile(url, name); } catch (e: any) { setErr(e.message); } };
  return (
    <section className="panel">
      <div className="toolbar">
        <div className="toolbar-left"><CouncilPicker councils={p.councils} value={councilId} onChange={setCouncilId} counts={counts} /></div>
        <div className="rac-round-actions">
          <span className="status-badge info">Đã lưu {saved}/{list.length} biên bản</span>
          <a className="button secondary small" href={printHref(p.round.id, "minutes", `&council=${councilId}`)} target="_blank" rel="noreferrer">In biên bản hội đồng này</a>
          <button type="button" className="button secondary small" disabled={!list.length} onClick={() => word(`${API}/${p.round.id}/document?kind=minutes&council=${councilId}`, "bien-ban.doc")}>Word biên bản hội đồng này</button>
        </div>
      </div>
      <p className="rac-caption">Thư ký{secretary ? ` ${secretary.full_name}` : ""} nhập thông tin cuộc họp và kết luận. Phần nhận xét tự lấy từ ý kiến trên phiếu chấm của từng thành viên; kết luận để trống thì dùng câu gợi ý theo điểm trung bình.</p>
      {err ? <div className="alert error" role="alert">{err}</div> : null}
      <div className="table-wrap">
        <table>
          <thead><tr><th>TT</th><th>Mã số</th><th>Tên đề tài / sáng kiến</th><th>Điểm TB / Xếp loại</th><th>Biên bản</th><th>Kết quả nghiệm thu</th><th>Thao tác</th></tr></thead>
          <tbody>{list.map((it, i) => {
            const sum = summarizeItemScores(it, p.members, p.scores, p.round.score_forms);
            return (
              <tr key={it.id}>
                <td>{it.present_order ?? i + 1}</td>
                <td className="rac-nw">{it.reg_code || "—"}</td>
                <td className="rac-title">{it.title}<span className="subline">{it.lead_name || ""}</span></td>
                <td className="rac-nw">{sum.average === null ? <span className="subline">Chưa có điểm</span> : <><b>{fmtScore(sum.average)}</b>/{p.round.score_forms[it.item_type].max}<span className="subline">{sum.grade?.label} · {sum.count}/{sum.expected} phiếu</span></>}</td>
                <td>{it.minutes_saved_at ? <span className="status-badge success">Đã lưu</span> : <span className="status-badge muted">Chưa nhập</span>}</td>
                <td>{it.acceptance_result ? RESULT_LABEL[it.acceptance_result] : "—"}</td>
                <td><div className="rac-actions">
                  {p.canManage ? <button type="button" className="button small primary" onClick={() => setOpen(it)}>{it.minutes_saved_at ? "Sửa biên bản" : "Nhập biên bản"}</button> : null}
                  <a className="button small secondary" href={printHref(p.round.id, "minutes", `&item=${it.id}`)} target="_blank" rel="noreferrer">In</a>
                  <button type="button" className="button small secondary" onClick={() => word(`${API}/${p.round.id}/document?kind=minutes&item=${it.id}`, "bien-ban.doc")}>Word</button>
                </div></td>
              </tr>
            );
          })}</tbody>
        </table>
        {!list.length ? <div className="empty-state compact">Hội đồng chưa có hồ sơ được phân bổ.</div> : null}
      </div>
      {open ? <MinutesModal item={p.items.find((x) => x.id === open.id) ?? open} {...p} council={p.councils.find((c) => c.id === open.council_id) ?? null} onClose={() => setOpen(null)}
        onSave={async (body) => { const ok = await p.run(async () => { await call(`${API}/items/${open.id}`, "PATCH", { ...body, save_minutes: true }); await p.refresh(); }, "Đã lưu biên bản."); if (ok) setOpen(null); }} /> : null}
    </section>
  );
}

function MinutesModal({ item, round, members, scores, council, busy, deptOf, onClose, onSave }: Common & { item: ItemRow; council: CouncilRow | null; onClose: () => void; onSave: (body: Record<string, unknown>) => void }) {
  const form = round.score_forms[item.item_type];
  const sum = summarizeItemScores(item, members, scores, round.score_forms);
  const all = sortMembers(members.filter((m) => m.council_id === item.council_id));
  const suggestion = autoConclusion(item.item_type, form, sum.average, sum.grade);
  const suggestedResult = sum.grade ? (sum.grade.pass ? "PASS" : "FAIL") : "";
  const [f, setF] = useState({
    implement_period: item.implement_period || "",
    funding_source: item.funding_source || round.decision_settings.funding_default || "",
    meeting_date: item.meeting_date || round.session_date || "",
    meeting_time: hhmm(item.meeting_time) || hhmm(round.day_start) || "",
    meeting_location: item.meeting_location || council?.location || "",
    presenter: item.presenter || item.lead_name || "",
    present_count: item.present_count ?? all.length,
    absent_count: item.absent_count ?? 0,
    council_comments: item.council_comments || "",
    council_conclusion: item.council_conclusion || "",
    acceptance_result: item.acceptance_result || "",
  });
  const set = (k: keyof typeof f, v: unknown) => setF({ ...f, [k]: v });
  return (
    <Modal title={`Biên bản họp Hội đồng: ${item.reg_code || ITEM_TYPE_SHORT[item.item_type]}`} wide onClose={onClose} footer={<>
      <button type="button" className="button secondary" onClick={onClose}>Hủy</button>
      <button type="button" className="button primary" disabled={busy} onClick={() => onSave({ ...f, acceptance_result: f.acceptance_result || null, meeting_date: f.meeting_date || null, meeting_time: f.meeting_time || null })}>Lưu biên bản</button>
    </>}>
      <dl className="rac-info">
        <div className="wide"><dt>{ITEM_TYPE_LABEL[item.item_type]}</dt><dd><b>{item.title}</b></dd></div>
        <div><dt>Chủ nhiệm</dt><dd>{item.lead_name || "—"}</dd></div>
        <div><dt>Khoa / Phòng</dt><dd>{deptOf(item) || "—"}</dd></div>
        <div><dt>Hội đồng</dt><dd>{council?.name || "—"}</dd></div>
      </dl>
      <h3 className="rac-form-h">1. Thông tin đề tài / sáng kiến</h3>
      <div className="form-grid two">
        <label><span>Thời gian thực hiện</span><input value={f.implement_period} onChange={(e) => set("implement_period", e.target.value)} placeholder="Ví dụ: Từ tháng 05/2026 đến tháng 11/2026" /></label>
        <label><span>Nguồn kinh phí</span><input value={f.funding_source} onChange={(e) => set("funding_source", e.target.value)} /></label>
      </div>
      <h3 className="rac-form-h">2. Thông tin cuộc họp</h3>
      <div className="form-grid rac-grid-3">
        <label><span>Ngày họp</span><VnDateInput aria-label="Ngày họp" value={f.meeting_date} onChange={(e) => set("meeting_date", e.target.value)} /></label>
        <label><span>Giờ họp</span><input type="time" aria-label="Giờ họp" value={f.meeting_time} onChange={(e) => set("meeting_time", e.target.value)} /></label>
        <label><span>Địa điểm họp</span><input value={f.meeting_location} onChange={(e) => set("meeting_location", e.target.value)} /></label>
        <label><span>Người trình bày</span><input value={f.presenter} onChange={(e) => set("presenter", e.target.value)} /></label>
        <label><span>Số thành viên có mặt</span><input type="number" min={0} max={50} value={f.present_count} onChange={(e) => set("present_count", e.target.value === "" ? "" : Number(e.target.value))} /></label>
        <label><span>Số thành viên vắng mặt</span><input type="number" min={0} max={50} value={f.absent_count} onChange={(e) => set("absent_count", e.target.value === "" ? "" : Number(e.target.value))} /></label>
      </div>
      <p className="rac-hint">Hội đồng gồm {all.length} thành viên: {all.map((m) => `${m.full_name} (${MEMBER_ROLE_LABEL[m.role]})`).join(", ") || "chưa nhập thành phần"}. Quyết định thành lập: {round.council_decision_ref ? `${round.council_decision_ref}${round.council_decision_date ? ` ngày ${dmy(round.council_decision_date)}` : ""}` : "chưa nhập (sửa ở Sửa đợt)"}.</p>
      <h3 className="rac-form-h">3. Kết quả chấm điểm</h3>
      <p className="rac-hint">{sum.average === null ? "Chưa có phiếu chấm điểm." : <>Điểm trung bình <b>{fmtScore(sum.average)}/{form.max}</b> từ {sum.count}/{sum.expected} phiếu · Xếp loại <b>{sum.grade?.label}</b>{!sum.complete ? " (chưa đủ phiếu)" : ""}.</>}</p>
      <h3 className="rac-form-h">4. Nhận xét và kết luận của Hội đồng</h3>
      {sum.sheets.some((s) => s.comment) ? <ul className="rac-comments">{sum.sheets.filter((s) => s.comment).map((s) => <li key={s.id}><b>{s.member.full_name}</b> ({MEMBER_ROLE_LABEL[s.member.role]}): {s.comment}</li>)}</ul> : <p className="rac-hint">Chưa có nhận xét trên phiếu chấm.</p>}
      <label className="rac-block"><span>Nhận xét chung thêm (nếu có)</span><textarea rows={3} value={f.council_comments} onChange={(e) => set("council_comments", e.target.value)} /></label>
      <label className="rac-block"><span>Kết luận của Hội đồng</span><textarea rows={5} value={f.council_conclusion} onChange={(e) => set("council_conclusion", e.target.value)} placeholder={suggestion || "Ghi kết luận chung của Hội đồng"} /></label>
      {suggestion && f.council_conclusion.trim() !== suggestion ? <p className="rac-hint">Để trống thì biên bản dùng câu gợi ý theo điểm. <button type="button" className="rac-link" onClick={() => set("council_conclusion", f.council_conclusion.trim() ? `${suggestion} ${f.council_conclusion.trim()}` : suggestion)}>Chèn câu gợi ý</button></p> : null}
      <div className="form-grid two">
        <label><span>Kết quả nghiệm thu</span><select value={f.acceptance_result} onChange={(e) => set("acceptance_result", e.target.value)}><option value="">—</option>{RESULTS.map((r) => <option key={r} value={r}>{RESULT_LABEL[r]}</option>)}</select>
          {suggestedResult && f.acceptance_result !== suggestedResult ? <small>Theo thang điểm: {RESULT_LABEL[suggestedResult as "PASS" | "FAIL"]} · <button type="button" className="rac-link" onClick={() => set("acceptance_result", suggestedResult)}>Chọn</button></small> : null}</label>
      </div>
    </Modal>
  );
}

// ---------------- Tổng hợp điểm & quyết định ----------------
export function ResultsView(p: Common & { onExcel: () => void; onSaveRound: (body: Record<string, unknown>, ok: string) => Promise<boolean> }) {
  const [type, setType] = useState<"" | ItemType>("");
  const [decision, setDecision] = useState<ItemRow | null>(null);
  const [formsOpen, setFormsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [err, setErr] = useState("");
  const order = new Map(p.councils.map((c) => [c.id, c.sort_order]));
  const councilName = new Map(p.councils.map((c) => [c.id, c.name]));
  const rows = p.items.filter((it) => it.council_id && (!type || it.item_type === type))
    .sort((a, b) => (order.get(a.council_id!) ?? 99) - (order.get(b.council_id!) ?? 99) || (a.present_order ?? 999) - (b.present_order ?? 999));
  const word = async (url: string, name: string) => { setErr(""); try { await downloadFile(url, name); } catch (e: any) { setErr(e.message); } };
  const typesWithScores = new Set(p.items.filter((it) => p.scores.some((s) => s.item_id === it.id)).map((it) => it.item_type));
  const stats = rows.reduce((s, it) => { const sum = summarizeItemScores(it, p.members, p.scores, p.round.score_forms); if (sum.complete) s.complete += 1; if (it.minutes_saved_at) s.minutes += 1; if (it.decision_no) s.decision += 1; return s; }, { complete: 0, minutes: 0, decision: 0 });
  return (
    <section className="panel">
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="tc-chips" role="group" aria-label="Loại hình">
            {([["", `Tất cả (${p.items.filter((it) => it.council_id).length})`], ["SKCT", "SKCT"], ["NCKH", "NCKH"]] as [string, string][]).map(([v, l]) => <button key={v || "ALL"} type="button" className={`tc-chip${type === v ? " active" : ""}`} aria-pressed={type === v} onClick={() => setType(v as "" | ItemType)}>{l}</button>)}
          </div>
          <span className="subline">Đủ phiếu {stats.complete}/{rows.length} · biên bản {stats.minutes}/{rows.length} · có số quyết định {stats.decision}/{rows.length}</span>
        </div>
        <div className="rac-round-actions">
          {p.canManage ? <><button type="button" className="button secondary small" onClick={() => setFormsOpen(true)}>Phiếu chấm & xếp loại</button><button type="button" className="button secondary small" onClick={() => setSettingsOpen(true)}>Mẫu quyết định</button></> : null}
          <button type="button" className="button secondary small" disabled={p.busy} onClick={p.onExcel}>Xuất Excel tổng hợp điểm</button>
        </div>
      </div>
      <div className="rac-bulk">
        <span>In / tải hàng loạt (mọi hồ sơ đã phân bổ, mỗi hồ sơ một trang):</span>
        <a className="button secondary small" href={printHref(p.round.id, "score")} target="_blank" rel="noreferrer">In bảng điểm</a>
        <a className="button secondary small" href={printHref(p.round.id, "minutes")} target="_blank" rel="noreferrer">In biên bản</a>
        <a className="button secondary small" href={printHref(p.round.id, "decision")} target="_blank" rel="noreferrer">In quyết định</a>
        <button type="button" className="button secondary small" onClick={() => word(`${API}/${p.round.id}/document?kind=decision`, "quyet-dinh.doc")}>Word tất cả quyết định</button>
        <button type="button" className="button secondary small" onClick={() => word(`${API}/${p.round.id}/document?kind=minutes`, "bien-ban.doc")}>Word tất cả biên bản</button>
        <button type="button" className="button secondary small" onClick={() => word(`${API}/${p.round.id}/document?kind=score`, "bang-diem.doc")}>Word tất cả bảng điểm</button>
      </div>
      {err ? <div className="alert error" role="alert">{err}</div> : null}
      <div className="table-wrap">
        <table>
          <thead><tr><th>STT</th><th>Hội đồng</th><th>Mã số</th><th>Loại</th><th>Tên đề tài / sáng kiến</th><th>Điểm TB</th><th>Xếp loại / biên bản</th><th>Quyết định</th><th>Văn bản</th></tr></thead>
          <tbody>{rows.map((it, i) => {
            const sum = summarizeItemScores(it, p.members, p.scores, p.round.score_forms);
            return (
              <tr key={it.id}>
                <td>{i + 1}</td>
                <td className="rac-nw">{councilName.get(it.council_id!)}</td>
                <td className="rac-nw">{it.reg_code || "—"}</td>
                <td><span className={`rac-type ${it.item_type}`}>{ITEM_TYPE_SHORT[it.item_type]}</span></td>
                <td className="rac-title rac-title-sm">{it.title}<span className="subline">Chủ nhiệm: {it.lead_name || "—"}{p.deptOf(it) ? ` · ${p.deptOf(it)}` : ""}</span></td>
                <td className="rac-nw"><b>{sum.average === null ? "—" : fmtScore(sum.average)}</b>/{p.round.score_forms[it.item_type].max}<span className="subline">{sum.count}/{sum.expected} phiếu</span></td>
                <td>{sum.grade ? <span className={`status-badge ${gradeTone(sum.grade)}`}>{sum.grade.label}</span> : "—"}<span className="subline">Biên bản: {it.minutes_saved_at ? "đã nhập" : "chưa nhập"}</span></td>
                <td className="rac-nw">{it.decision_no ? <>{it.decision_no}<span className="subline">{it.decision_date ? dmy(it.decision_date) : "chưa ghi ngày"}</span></> : <span className="subline">Chưa có số</span>}
                  {p.canManage ? <button type="button" className="rac-link rac-block-link" onClick={() => setDecision(it)}>{it.decision_no ? "Sửa số" : "Ghi số"}</button> : null}</td>
                <td><div className="rac-doc-actions">
                  <a className="button small secondary" href={printHref(p.round.id, "score", `&item=${it.id}`)} target="_blank" rel="noreferrer">Bảng điểm</a>
                  <a className="button small secondary" href={printHref(p.round.id, "minutes", `&item=${it.id}`)} target="_blank" rel="noreferrer">Biên bản</a>
                  <a className="button small secondary" href={printHref(p.round.id, "decision", `&item=${it.id}`)} target="_blank" rel="noreferrer">Quyết định</a>
                  <button type="button" className="button small primary" title="Bảng điểm, biên bản và quyết định trong một file Word" onClick={() => word(`${API}/${p.round.id}/document?kind=all&item=${it.id}`, "ho-so-nghiem-thu.doc")}>Word trọn bộ</button>
                </div></td>
              </tr>
            );
          })}</tbody>
        </table>
        {!rows.length ? <div className="empty-state">Chưa có hồ sơ nào được phân bổ hội đồng.</div> : null}
      </div>
      {decision ? <DecisionModal item={decision} busy={p.busy} onClose={() => setDecision(null)} onSave={async (body) => { const ok = await p.run(async () => { await call(`${API}/items/${decision.id}`, "PATCH", body); await p.refresh(); }, "Đã ghi số quyết định."); if (ok) setDecision(null); }} /> : null}
      {formsOpen ? <ScoreFormsModal forms={p.round.score_forms} locked={typesWithScores} busy={p.busy} onClose={() => setFormsOpen(false)} onSave={async (forms) => { if (await p.onSaveRound({ score_forms: forms }, "Đã lưu phiếu chấm và thang xếp loại.")) setFormsOpen(false); }} /> : null}
      {settingsOpen ? <DecisionSettingsModal settings={p.round.decision_settings} busy={p.busy} onClose={() => setSettingsOpen(false)} onSave={async (s) => { if (await p.onSaveRound({ decision_settings: s }, "Đã lưu mẫu quyết định.")) setSettingsOpen(false); }} /> : null}
    </section>
  );
}

function DecisionModal({ item, busy, onClose, onSave }: { item: ItemRow; busy: boolean; onClose: () => void; onSave: (b: Record<string, unknown>) => void }) {
  const [no, setNo] = useState(item.decision_no || "");
  const [date, setDate] = useState(item.decision_date || "");
  return (
    <Modal title={`Quyết định công nhận: ${item.reg_code || ITEM_TYPE_SHORT[item.item_type]}`} onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Hủy</button><button type="button" className="button primary" disabled={busy} onClick={() => onSave({ decision_no: no, decision_date: date || null })}>Lưu</button></>}>
      <p className="rac-hint">{item.title}</p>
      <div className="form-grid two">
        <label><span>Số quyết định</span><input value={no} onChange={(e) => setNo(e.target.value)} placeholder="Ví dụ: 123/QĐ-…" /></label>
        <label><span>Ngày ký</span><VnDateInput aria-label="Ngày ký quyết định" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
    </Modal>
  );
}

function DecisionSettingsModal({ settings, busy, onClose, onSave }: { settings: DecisionSettings; busy: boolean; onClose: () => void; onSave: (s: DecisionSettings) => void }) {
  const [s, setS] = useState<DecisionSettings>({ ...DEFAULT_DECISION_SETTINGS, ...settings });
  const set = (k: keyof DecisionSettings, v: string) => setS({ ...s, [k]: v });
  const area = (k: keyof DecisionSettings, label: string, rows = 2, hint?: string) => <label className="span-2"><span>{label}</span><textarea rows={rows} value={s[k]} onChange={(e) => set(k, e.target.value)} />{hint ? <small>{hint}</small> : null}</label>;
  return (
    <Modal title="Mẫu quyết định công nhận và tiêu đề văn bản" wide onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Hủy</button><button type="button" className="button primary" disabled={busy} onClick={() => onSave(s)}>Lưu</button></>}>
      <p className="rac-note">Áp dụng cho bảng điểm, biên bản và quyết định của đợt này. Căn cứ «biên bản nghiệm thu của Hội đồng» và «quyết định giao nhiệm vụ» được thêm tự động từ thông tin đợt và từng hồ sơ.</p>
      <div className="form-grid two">
        <label><span>Cơ quan chủ quản (dòng trên, nếu có)</span><input value={s.org_parent} onChange={(e) => set("org_parent", e.target.value)} /></label>
        <label><span>Tên đơn vị ban hành</span><input value={s.org_name} onChange={(e) => set("org_name", e.target.value)} placeholder="Để trống: dùng tên tổ chức trên QARICA" /></label>
        <label><span>Địa danh ghi ngày tháng</span><input value={s.place} onChange={(e) => set("place", e.target.value)} placeholder="Ví dụ: TP. Hồ Chí Minh" /></label>
        <label><span>Thẩm quyền ban hành</span><input value={s.issuer} onChange={(e) => set("issuer", e.target.value)} placeholder="Ví dụ: GIÁM ĐỐC" /></label>
        <label><span>Chức danh người ký</span><input value={s.signer_title} onChange={(e) => set("signer_title", e.target.value)} /></label>
        <label><span>Họ tên người ký</span><input value={s.signer_name} onChange={(e) => set("signer_name", e.target.value)} /></label>
        <label className="span-2"><span>Nguồn kinh phí mặc định</span><input value={s.funding_default} onChange={(e) => set("funding_default", e.target.value)} /></label>
        {area("bases", "Các căn cứ đầu quyết định (mỗi dòng một căn cứ)", 4, "Ví dụ: giấy phép hoạt động, quy chế tổ chức hoạt động của đơn vị.")}
        {area("proposer", "Dòng đề nghị", 1)}
        {area("article2", "Điều 2", 3)}
        {area("article3", "Điều 3", 2)}
        {area("article4", "Điều 4", 3)}
        {area("recipients", "Nơi nhận (mỗi dòng một nơi)", 3)}
      </div>
    </Modal>
  );
}

function ScoreFormsModal({ forms, locked, busy, onClose, onSave }: { forms: ScoreForms; locked: Set<ItemType>; busy: boolean; onClose: () => void; onSave: (f: ScoreForms) => void }) {
  const [draft, setDraft] = useState<ScoreForms>(() => JSON.parse(JSON.stringify(forms)));
  const [tab, setTab] = useState<ItemType>("SKCT");
  const f = draft[tab];
  const ro = locked.has(tab);
  const upd = (next: ScoreForm) => setDraft({ ...draft, [tab]: next });
  const n = (v: string) => (v === "" ? NaN : Number(v.replace(",", ".")));
  const problems = (["SKCT", "NCKH"] as ItemType[]).map((t) => [t, validateScoreForm(draft[t])] as const).filter(([, e]) => e);
  const setGroup = (gi: number, patch: Partial<ScoreForm["groups"][number]>) => upd({ ...f, groups: f.groups.map((g, i) => (i === gi ? { ...g, ...patch } : g)) });
  return (
    <Modal title="Phiếu chấm điểm và thang xếp loại của đợt" wide onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Hủy</button><button type="button" className="button primary" disabled={busy || problems.length > 0} onClick={() => onSave(draft)}>Lưu</button></>}>
      <nav className="module-tabs" role="tablist" aria-label="Loại hình">
        {(["SKCT", "NCKH"] as ItemType[]).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{ITEM_TYPE_LABEL[t]} · {draft[t].max} điểm</button>)}
      </nav>
      {ro ? <p className="rac-note">Đã có phiếu chấm {tab} trong đợt nên phiếu này chỉ xem, không sửa được.</p> : null}
      <div className="form-grid two">
        <label><span>Tên bảng chấm</span><input disabled={ro} value={f.title} onChange={(e) => upd({ ...f, title: e.target.value })} /></label>
        <label><span>Tổng điểm tối đa</span><input disabled={ro} inputMode="decimal" value={Number.isFinite(f.max) ? f.max : ""} onChange={(e) => upd({ ...f, max: n(e.target.value) })} /></label>
      </div>
      <h3 className="rac-form-h">Tiêu chuẩn và mục chấm</h3>
      <div className="rac-forms-edit">
        {f.groups.map((g, gi) => (
          <div key={gi} className="rac-form-group">
            <div className="rac-form-row">
              <input disabled={ro} aria-label="Số thứ tự tiêu chuẩn" className="k" value={g.key} onChange={(e) => setGroup(gi, { key: e.target.value })} />
              <input disabled={ro} aria-label="Tên tiêu chuẩn" value={g.title} onChange={(e) => setGroup(gi, { title: e.target.value })} />
              <input disabled={ro} aria-label="Điểm tối đa tiêu chuẩn" className="m" inputMode="decimal" value={Number.isFinite(g.max) ? g.max : ""} onChange={(e) => setGroup(gi, { max: n(e.target.value) })} />
              {!ro ? <button type="button" className="button small secondary" onClick={() => setGroup(gi, { items: [...g.items, { key: `${g.key}.${g.items.length + 1}`, title: "", max: NaN }] })}>+ Mục</button> : null}
              {!ro ? <button type="button" className="button small danger" aria-label="Xóa tiêu chuẩn" onClick={() => upd({ ...f, groups: f.groups.filter((_, i) => i !== gi) })}>✕</button> : null}
            </div>
            {g.items.map((it, ii) => (
              <div key={ii} className="rac-form-row sub">
                <input disabled={ro} aria-label="Số thứ tự mục" className="k" value={it.key} onChange={(e) => setGroup(gi, { items: g.items.map((x, j) => (j === ii ? { ...x, key: e.target.value } : x)) })} />
                <input disabled={ro} aria-label="Nội dung mục" value={it.title} onChange={(e) => setGroup(gi, { items: g.items.map((x, j) => (j === ii ? { ...x, title: e.target.value } : x)) })} />
                <input disabled={ro} aria-label="Điểm tối đa mục" className="m" inputMode="decimal" value={Number.isFinite(it.max) ? it.max : ""} onChange={(e) => setGroup(gi, { items: g.items.map((x, j) => (j === ii ? { ...x, max: n(e.target.value) } : x)) })} />
                {!ro ? <button type="button" className="button small danger" aria-label="Xóa mục" onClick={() => setGroup(gi, { items: g.items.filter((_, j) => j !== ii) })}>✕</button> : null}
              </div>
            ))}
          </div>
        ))}
        {!ro ? <button type="button" className="button small secondary" onClick={() => upd({ ...f, groups: [...f.groups, { key: String(f.groups.length + 1), title: "", max: NaN, items: [] }] })}>+ Tiêu chuẩn</button> : null}
      </div>
      <h3 className="rac-form-h">Thang xếp loại (từ ngưỡng điểm trở lên)</h3>
      <div className="rac-forms-edit">
        {f.bands.map((b, bi) => (
          <div key={bi} className="rac-form-row">
            <input disabled={ro} aria-label="Ngưỡng điểm" className="m" inputMode="decimal" value={Number.isFinite(b.min) ? b.min : ""} onChange={(e) => upd({ ...f, bands: f.bands.map((x, i) => (i === bi ? { ...x, min: n(e.target.value) } : x)) })} />
            <input disabled={ro} aria-label="Tên xếp loại" value={b.label} onChange={(e) => upd({ ...f, bands: f.bands.map((x, i) => (i === bi ? { ...x, label: e.target.value } : x)) })} />
            <label className="inline-check"><input type="checkbox" disabled={ro} checked={b.pass} onChange={(e) => upd({ ...f, bands: f.bands.map((x, i) => (i === bi ? { ...x, pass: e.target.checked } : x)) })} /> Đạt</label>
            {!ro ? <button type="button" className="button small danger" aria-label="Xóa mức" onClick={() => upd({ ...f, bands: f.bands.filter((_, i) => i !== bi) })}>✕</button> : null}
          </div>
        ))}
        {!ro ? <button type="button" className="button small secondary" onClick={() => upd({ ...f, bands: [...f.bands, { min: NaN, label: "", pass: true }] })}>+ Mức xếp loại</button> : null}
      </div>
      {problems.length ? <div className="alert warning" role="status">{problems.map(([t, e]) => `${t}: ${e}`).join(" ")}</div> : null}
    </Modal>
  );
}

export const SCORING_CSS = `
.rac .rac-score-table th.rac-score-col{min-width:120px;white-space:normal;text-transform:none;font-size:11px}
.rac .rac-score-cell{text-align:center}
.rac .rac-score-btn{min-width:64px;min-height:31px;border:1px dashed #93c5fd;background:#eff6ff;color:#1D4ED8;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer}
.rac .rac-score-btn.done{border-style:solid;border-color:#86efac;background:var(--success-soft);color:var(--success)}
.rac .rac-score-btn:disabled{opacity:.6;cursor:wait}
.rac .rac-doc-actions{display:grid;grid-template-columns:repeat(2,auto);gap:5px;justify-content:start}
.rac .rac-doc-actions .button{white-space:nowrap}
.rac .rac-title.rac-title-sm{min-width:200px;max-width:320px}
.rac .rac-bulk{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:0 14px 12px;font-size:12px;color:#475569}
.rac .rac-block-link{display:block;margin-top:3px;font-size:11px}
.rac .rac-link{border:0;background:none;color:#1D4ED8;font-weight:700;cursor:pointer;padding:0;font-size:inherit;text-decoration:underline}
.modal-card .rac-note{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;color:#475569;font-size:12px;line-height:1.5;margin:0 0 12px}
.modal-card .rac-score-input{width:90px;min-height:34px;text-align:center;font-weight:700}
.modal-card .rac-group-row td{background:#f8fafc}
.modal-card td.c{text-align:center}
.modal-card .rac-comments{margin:0 0 8px;padding-left:18px;font-size:12px;line-height:1.5}
.modal-card .rac-forms-edit{display:flex;flex-direction:column;gap:8px}
.modal-card .rac-form-group{border:1px solid var(--line);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}
.modal-card .rac-form-row{display:flex;gap:6px;align-items:center}
.modal-card .rac-form-row.sub{padding-left:28px}
.modal-card .rac-form-row input{min-height:34px}
.modal-card .rac-form-row input.k{width:70px;flex:0 0 70px}
.modal-card .rac-form-row input.m{width:80px;flex:0 0 80px;text-align:center}
.modal-card .rac-form-row .inline-check{white-space:nowrap}
`;
