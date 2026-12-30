"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { VnDateInput } from "@/components/vn-date-input";
import { API, Modal, call, downloadFile } from "@/components/research-acceptance-ui";
import { MinutesView, ResultsView, SCORING_CSS, ScoringView } from "@/components/research-acceptance-scoring";
import { MEMBER_ROLES, MEMBER_ROLE_LABEL, membersLine, sortMembers, type DecisionSettings, type MemberRole, type MemberRow, type ScoreForms, type ScoreRow } from "@/lib/research-acceptance-scoring";
import {
  CHECK_LABEL, CONCLUSIONS, CONCLUSION_LABEL, CONCLUSION_SHORT, CONCLUSION_TONE, ITEM_TYPES, ITEM_TYPE_LABEL, ITEM_TYPE_SHORT, RESULTS, RESULT_LABEL, SECTION_TITLE,
  applicableCriteria, buildSchedule, councilCapacity, councilOrder, dmy, hhmm, isoToVnParts, matchDepartment, parsePastedList, renderRequirement, roundMilestones,
  sortItems, suggestConclusion, suggestDeadlineCheck, summarizeChecks, vnDateTimeToIso,
  type CheckValue, type Checks, type Conclusion, type CouncilRow, type Criterion, type ItemRow, type ItemType,
} from "@/lib/research-acceptance";

type Dept = { id: string; name: string; short_name?: string | null };
type Round = {
  id: string; work_year: number; title: string; plan_ref: string | null; notice_ref: string | null; registration_decision_ref: string | null; submit_email: string | null;
  target_nckh: number | null; target_skct: number | null; confirm_date: string | null; submit_deadline: string | null; submit_deadline_time: string; review_notice_date: string | null;
  supplement_deadline: string | null; supplement_deadline_time: string; official_list_date: string | null; screening_cutoff_date: string | null; session_date: string | null;
  day_start: string; day_end: string; lunch_start: string | null; lunch_end: string | null; present_minutes: number; discuss_minutes: number; arrive_before_minutes: number;
  criteria: Criterion[]; status: "OPEN" | "CLOSED"; note: string | null;
  score_forms: ScoreForms; decision_settings: DecisionSettings; council_decision_ref: string | null; council_decision_date: string | null;
};
type RoundListRow = { id: string; work_year: number; title: string; session_date: string | null; status: string; item_count: number };
type Bundle = { round: Round; councils: CouncilRow[]; items: ItemRow[]; members: MemberRow[]; scores: ScoreRow[] };
type View = "items" | "councils" | "summary" | "scoring" | "minutes" | "results";
type MemberDraft = { id?: string | null; full_name: string; role: MemberRole; is_scorer: boolean };
type CouncilDraft = Partial<CouncilRow> & { members?: MemberDraft[] };

const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());


function emptyRound(year: number): Partial<Round> & { council_count?: number } {
  return { work_year: year, title: `Nghiệm thu đề tài NCKH và sáng kiến cải tiến năm ${year}`, submit_deadline_time: "17:00", supplement_deadline_time: "17:00", day_start: "08:00", day_end: "17:00", lunch_start: "11:30", lunch_end: "13:30", present_minutes: 15, discuss_minutes: 15, arrive_before_minutes: 15, council_count: 2 };
}

type ItemDraft = Partial<ItemRow> & { submitted_date?: string; submitted_time?: string };

export function ResearchAcceptanceClient({ departments, canManage, workYear, initialRoundId }: { departments: Dept[]; canManage: boolean; workYear: number; initialRoundId: string }) {
  const [rounds, setRounds] = useState<RoundListRow[]>([]);
  const [roundId, setRoundId] = useState(initialRoundId);
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success" | "warning"; text: string } | null>(null);
  const [view, setView] = useState<View>("items");
  const [typeFilter, setTypeFilter] = useState<"" | ItemType>("");
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [roundForm, setRoundForm] = useState<(Partial<Round> & { council_count?: number }) | null>(null);
  const [itemForm, setItemForm] = useState<ItemDraft | null>(null);
  const [sheet, setSheet] = useState<ItemRow | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [councilForm, setCouncilForm] = useState<CouncilDraft | null>(null);
  const [eligibleOnly, setEligibleOnly] = useState(true);
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);
  const deptOf = useCallback((it: ItemRow) => (it.department_id ? deptName.get(it.department_id) || "" : it.department_text || ""), [deptName]);

  const loadRounds = useCallback(async () => {
    const j = await call(API, "GET");
    setRounds(j.rounds);
    return j.rounds as RoundListRow[];
  }, []);
  const loadBundle = useCallback(async (id: string) => {
    const j = await call(`${API}/${id}`, "GET");
    setBundle({ round: j.round, councils: j.councils, items: j.items, members: j.members ?? [], scores: j.scores ?? [] });
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await loadRounds();
        const pick = list.find((r) => r.id === initialRoundId) ?? list.find((r) => r.work_year === workYear && r.status === "OPEN") ?? list.find((r) => r.work_year === workYear) ?? list[0];
        if (pick) { setRoundId(pick.id); await loadBundle(pick.id); } else { setRoundId(""); setBundle(null); }
      } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
      setLoading(false);
    })();
  }, [loadRounds, loadBundle, initialRoundId, workYear]);

  async function switchRound(id: string) {
    setRoundId(id); setMsg(null);
    if (!id) { setBundle(null); return; }
    setLoading(true);
    try { await loadBundle(id); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }
  async function run(fn: () => Promise<unknown>, ok?: string) {
    setBusy(true); setMsg(null);
    try { await fn(); if (ok) setMsg({ tone: "success", text: ok }); return true; } catch (e: any) { setMsg({ tone: "error", text: e.message }); return false; } finally { setBusy(false); }
  }
  const refresh = async () => { if (roundId) await loadBundle(roundId); await loadRounds(); };

  const round = bundle?.round ?? null;
  const items = useMemo(() => sortItems(bundle?.items ?? []), [bundle]);
  const councils = useMemo(() => [...(bundle?.councils ?? [])].sort((a, b) => a.sort_order - b.sort_order), [bundle]);
  const councilName = useMemo(() => new Map(councils.map((c) => [c.id, c.name])), [councils]);
  const today = todayVn();

  const stats = useMemo(() => {
    const s = { nckh: 0, skct: 0, submitted: 0, eligible: 0, supplement: 0, ineligible: 0, unchecked: 0, assigned: 0 };
    for (const it of items) {
      if (it.item_type === "NCKH") s.nckh += 1; else s.skct += 1;
      if (it.submitted_at) s.submitted += 1;
      if (it.conclusion === "ELIGIBLE") s.eligible += 1; else if (it.conclusion === "NEEDS_SUPPLEMENT") s.supplement += 1; else if (it.conclusion === "INELIGIBLE") s.ineligible += 1; else s.unchecked += 1;
      if (it.council_id) s.assigned += 1;
    }
    return s;
  }, [items]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((it) => (!typeFilter || it.item_type === typeFilter)
      && (!statusFilter || (statusFilter === "UNCHECKED" ? !it.conclusion : statusFilter === "NOT_SUBMITTED" ? !it.submitted_at : it.conclusion === statusFilter))
      && (!needle || [it.reg_code, it.title, it.lead_name, deptOf(it)].some((v) => (v || "").toLowerCase().includes(needle))));
  }, [items, typeFilter, statusFilter, q, deptOf]);

  // ---------- Đợt ----------
  async function saveRound() {
    if (!roundForm) return;
    const body: Record<string, unknown> = { ...roundForm };
    delete body.criteria; delete body.id; delete body.score_forms; delete body.decision_settings;
    const ok = await run(async () => {
      if (roundForm.id) await call(`${API}/${roundForm.id}`, "PATCH", body);
      else { const j = await call(API, "POST", body); setRoundId(j.round.id); await loadBundle(j.round.id); }
      await loadRounds(); if (roundForm.id) await loadBundle(roundForm.id);
    }, roundForm.id ? "Đã lưu thông tin đợt." : "Đã tạo đợt nghiệm thu.");
    if (ok) setRoundForm(null);
  }
  async function deleteRound() {
    if (!round || !window.confirm(`Xóa đợt "${round.title}"? Chỉ xóa được khi đợt chưa có hồ sơ.`)) return;
    await run(async () => { await call(`${API}/${round.id}`, "DELETE"); const list = await loadRounds(); const next = list[0]?.id ?? ""; setRoundId(next); if (next) await loadBundle(next); else setBundle(null); }, "Đã xóa đợt.");
  }

  // ---------- Hồ sơ ----------
  function openItem(it?: ItemRow) {
    setMsg(null);
    if (it) { const p = isoToVnParts(it.submitted_at); setItemForm({ ...it, submitted_date: p.date, submitted_time: p.time }); }
    else setItemForm({ item_type: "SKCT", submit_email: false, submit_paper: false, submitted_date: "", submitted_time: "" });
  }
  async function saveItem() {
    if (!itemForm || !round) return;
    const submitted_at = itemForm.submitted_date ? vnDateTimeToIso(itemForm.submitted_date, itemForm.submitted_time || "00:00") : null;
    const body = { item_type: itemForm.item_type, reg_code: itemForm.reg_code ?? null, title: itemForm.title ?? "", department_id: itemForm.department_id ?? null, department_text: itemForm.department_id ? null : itemForm.department_text ?? null, lead_name: itemForm.lead_name ?? null, members: itemForm.members ?? null, submitted_at, submit_email: !!itemForm.submit_email, submit_paper: !!itemForm.submit_paper };
    const ok = await run(async () => {
      if (itemForm.id) await call(`${API}/items/${itemForm.id}`, "PATCH", body);
      else await call(`${API}/${round.id}/items`, "POST", body);
      await refresh();
    }, itemForm.id ? "Đã lưu hồ sơ." : "Đã thêm hồ sơ.");
    if (ok) setItemForm(null);
  }
  async function deleteItem(it: ItemRow) {
    if (!window.confirm(`Xóa hồ sơ "${it.title}"? Phiếu kiểm tra của hồ sơ cũng bị xóa.`)) return;
    await run(async () => { await call(`${API}/items/${it.id}`, "DELETE"); await refresh(); }, "Đã xóa hồ sơ.");
  }
  async function patchItem(it: ItemRow, body: Record<string, unknown>, ok?: string) {
    return run(async () => { await call(`${API}/items/${it.id}`, "PATCH", body); await refresh(); }, ok);
  }

  // ---------- Hội đồng ----------
  async function saveCouncil() {
    if (!councilForm || !round) return;
    const body = { name: councilForm.name ?? "", location: councilForm.location ?? null, members: (councilForm.members ?? []).filter((m) => m.full_name.trim()) };
    const ok = await run(async () => {
      if (councilForm.id) await call(`${API}/councils/${councilForm.id}`, "PATCH", body);
      else await call(`${API}/${round.id}/councils`, "POST", body);
      await refresh();
    }, "Đã lưu hội đồng.");
    if (ok) setCouncilForm(null);
  }
  async function deleteCouncil(c: CouncilRow) {
    if (!window.confirm(`Xóa ${c.name}? Hồ sơ đã phân bổ sẽ trở về "chưa phân bổ".`)) return;
    await run(async () => { await call(`${API}/councils/${c.id}`, "DELETE"); await refresh(); }, "Đã xóa hội đồng.");
  }
  async function scheduleAction(body: Record<string, unknown>, okText: string) {
    if (!round) return;
    await run(async () => {
      const j = await call(`${API}/${round.id}/schedule`, "POST", body);
      setBundle({ round: j.round, councils: j.councils, items: j.items, members: j.members ?? [], scores: j.scores ?? [] });
      if (j.overflow) setTimeout(() => setMsg({ tone: "warning", text: `${okText} Có ${j.overflow} hồ sơ kết thúc sau ${hhmm(round.day_end)}: cân nhắc rút thời lượng, thêm hội đồng hoặc chuyển bớt hồ sơ.` }), 0);
    }, okText);
  }
  async function move(c: CouncilRow, it: ItemRow, dir: -1 | 1) {
    const list = councilOrder(items.filter((x) => x.council_id === c.id));
    const i = list.findIndex((x) => x.id === it.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const ids = list.map((x) => x.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await scheduleAction({ action: "reorder", council_id: c.id, ids }, "Đã đổi thứ tự và xếp lại giờ.");
  }

  async function downloadExcel(eligible = eligibleOnly) {
    if (!round) return;
    setBusy(true); setMsg(null);
    try { await downloadFile(`${API}/${round.id}/export${eligible ? "?eligible=1" : ""}`, `nghiem-thu-nckh-skct-${round.work_year}.xlsx`); }
    catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function saveRoundPatch(body: Record<string, unknown>, ok: string) {
    if (!round) return false;
    return run(async () => { await call(`${API}/${round.id}`, "PATCH", body); await loadBundle(round.id); }, ok);
  }
  const members = useMemo(() => bundle?.members ?? [], [bundle]);
  const scores = useMemo(() => bundle?.scores ?? [], [bundle]);
  const scoredCount = useMemo(() => items.filter((it) => it.council_id && scores.some((s) => s.item_id === it.id)).length, [items, scores]);

  const milestones = round ? roundMilestones(round) : [];
  const capacity = round ? councilCapacity(round) : 0;

  return (
    <div className="rac research">
      <style>{RAC_CSS + SCORING_CSS}</style>
      <section className="panel rac-round">
        <div className="rac-round-head">
          <div className="rac-round-pick">
            <label><span>Đợt nghiệm thu</span>
              <select value={roundId} onChange={(e) => switchRound(e.target.value)} aria-label="Chọn đợt nghiệm thu" disabled={loading || !rounds.length}>
                {!rounds.length ? <option value="">Chưa có đợt nào</option> : null}
                {rounds.map((r) => <option key={r.id} value={r.id}>{r.work_year} · {r.title}{r.status === "CLOSED" ? " (đã đóng)" : ""}</option>)}
              </select>
            </label>
          </div>
          {canManage ? <div className="rac-round-actions">
            {round ? <button type="button" className="button secondary small" onClick={() => setRoundForm({ ...round })}>Sửa đợt</button> : null}
            {round && !items.length ? <button type="button" className="button danger small" disabled={busy} onClick={deleteRound}>Xóa đợt</button> : null}
            <button type="button" className="button primary small" onClick={() => setRoundForm(emptyRound(workYear))}>Tạo đợt mới</button>
          </div> : null}
        </div>
        {round ? <>
          <div className="rac-facts">
            <div><span>Ngày báo cáo</span><strong>{round.session_date ? dmy(round.session_date) : "Chưa định"}</strong><small>{hhmm(round.day_start)} – {hhmm(round.day_end)}{round.lunch_start ? ` · nghỉ trưa ${hhmm(round.lunch_start)}–${hhmm(round.lunch_end)}` : ""}</small></div>
            <div><span>Hội đồng</span><strong>{councils.length}</strong><small>{councils.map((c) => `${c.name}${c.location ? `: ${c.location}` : ""}`).join(" · ") || "Chưa có"}</small></div>
            <div><span>Mỗi hồ sơ</span><strong>{round.present_minutes + round.discuss_minutes} phút</strong><small>{round.present_minutes} phút trình bày + {round.discuss_minutes} phút trao đổi · có mặt trước {round.arrive_before_minutes} phút</small></div>
            <div><span>Căn cứ danh mục</span><strong className="rac-wrap">{round.registration_decision_ref || "—"}</strong><small>{round.notice_ref ? `Thông báo ${round.notice_ref}` : ""}</small></div>
          </div>
          <ol className="rac-timeline" aria-label="Mốc thời gian của đợt">
            {milestones.map((m) => {
              const state = !m.date ? "none" : m.date < today ? "past" : m.date === today ? "today" : "future";
              return <li key={m.key} className={`rac-ms ${state}`}><b>{m.date ? dmy(m.date) : "—"}</b><span>{m.label}</span></li>;
            })}
          </ol>
        </> : !loading ? <div className="empty-state">Chưa có đợt nghiệm thu nào.{canManage ? " Bấm Tạo đợt mới để nhập mốc thời gian theo thông báo." : ""}</div> : null}
      </section>

      {msg ? <div className={`alert ${msg.tone}`} role="status">{msg.text}</div> : null}

      {round ? <>
        <div className="tc-kpis rac-kpis">
          <div className="tc-kpi"><span>Đề tài NCKH</span><strong>{stats.nckh}{round.target_nckh != null ? <small>/{round.target_nckh}</small> : null}</strong></div>
          <div className="tc-kpi"><span>Sáng kiến cải tiến</span><strong>{stats.skct}{round.target_skct != null ? <small>/{round.target_skct}</small> : null}</strong></div>
          <div className="tc-kpi"><span>Đã nộp hồ sơ</span><strong>{stats.submitted}<small>/{items.length}</small></strong></div>
          <div className="tc-kpi ok"><span>Đủ điều kiện</span><strong>{stats.eligible}</strong></div>
          <div className="tc-kpi warn"><span>Cần bổ sung</span><strong>{stats.supplement}</strong></div>
          <div className="tc-kpi bad"><span>Không đủ điều kiện</span><strong>{stats.ineligible}</strong></div>
          <div className="tc-kpi"><span>Chưa kiểm tra</span><strong>{stats.unchecked}</strong></div>
        </div>

        <nav className="module-tabs rac-tabs" role="tablist" aria-label="Phần của đợt nghiệm thu">
          {([["items", `Hồ sơ & phiếu kiểm tra (${items.length})`], ["councils", `Hội đồng & lịch báo cáo (${stats.assigned}/${stats.eligible})`], ["summary", "Bảng tổng hợp sàng lọc"], ["scoring", `Chấm điểm (${scoredCount}/${stats.assigned})`], ["minutes", `Biên bản (${items.filter((it) => it.council_id && it.minutes_saved_at).length}/${stats.assigned})`], ["results", "Kết quả & quyết định"]] as [View, string][]).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>
          ))}
        </nav>

        {view === "items" ? (
          <section className="panel">
            <div className="toolbar">
              <div className="toolbar-left">
                <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã số, tên, chủ nhiệm, khoa..." aria-label="Tìm hồ sơ" /></label>
                <div className="tc-chips" role="group" aria-label="Loại hình">
                  {([["", "Tất cả"], ["NCKH", "NCKH"], ["SKCT", "SKCT"]] as [string, string][]).map(([v, l]) => <button key={v || "ALL"} type="button" className={`tc-chip${typeFilter === v ? " active" : ""}`} aria-pressed={typeFilter === v} onClick={() => setTypeFilter(v as "" | ItemType)}>{l}</button>)}
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Lọc kết quả" className="rac-select">
                  <option value="">Mọi kết quả kiểm duyệt</option>
                  <option value="UNCHECKED">Chưa kiểm tra</option>
                  <option value="NOT_SUBMITTED">Chưa nộp hồ sơ</option>
                  {CONCLUSIONS.map((c) => <option key={c} value={c}>{CONCLUSION_SHORT[c]}</option>)}
                </select>
              </div>
              {canManage ? <div className="rac-round-actions">
                <button type="button" className="button secondary small" onClick={() => { setPasteOpen(true); setMsg(null); }}>Dán danh sách</button>
                <button type="button" className="button primary small" onClick={() => openItem()}>Thêm hồ sơ</button>
              </div> : null}
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>STT</th><th>Mã số</th><th>Tên đề tài / sáng kiến</th><th>Loại</th><th>Khoa / Phòng</th><th>Chủ nhiệm</th><th>Nộp hồ sơ</th><th>Phiếu kiểm tra</th><th>Kết quả kiểm duyệt</th><th>Hội đồng</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {filtered.map((it, i) => {
                    const s = summarizeChecks(round.criteria, it.checks, it.item_type);
                    const p = isoToVnParts(it.submitted_at);
                    const late = suggestDeadlineCheck(it.submitted_at, round);
                    return (
                      <tr key={it.id}>
                        <td>{i + 1}</td>
                        <td>{it.reg_code || "—"}</td>
                        <td className="rac-title">{it.title}</td>
                        <td><span className={`rac-type ${it.item_type}`}>{ITEM_TYPE_SHORT[it.item_type]}</span></td>
                        <td>{deptOf(it) || "—"}</td>
                        <td>{it.lead_name || "—"}</td>
                        <td>{it.submitted_at ? <>{dmy(p.date)} {p.time}<span className="subline">{[it.submit_email ? "Điện tử" : "", it.submit_paper ? "Bản giấy" : ""].filter(Boolean).join(" + ") || "Chưa ghi hình thức"}{late === "CAN_BS" ? " · nộp muộn" : late === "KHONG_DAT" ? " · quá hạn bổ sung" : ""}</span></> : <span className="subline">Chưa nộp</span>}</td>
                        <td>{s.answered ? <>{s.passed}/{s.total} đạt{s.missing.length ? <span className="subline">{s.missing.length} mục chưa chấm</span> : null}</> : <span className="subline">Chưa chấm</span>}</td>
                        <td>{it.conclusion ? <span className={`status-badge ${CONCLUSION_TONE[it.conclusion]}`}>{CONCLUSION_SHORT[it.conclusion]}</span> : <span className="status-badge muted">Chưa kiểm tra</span>}</td>
                        <td className="rac-nw">{it.council_id ? councilName.get(it.council_id) : "—"}{it.slot_start ? <span className="subline">{hhmm(it.slot_start)}–{hhmm(it.slot_end)}</span> : null}</td>
                        <td><div className="rac-actions">
                          <button type="button" className="button small primary" onClick={() => { setSheet(it); setMsg(null); }}>{canManage ? "Phiếu kiểm tra" : "Xem phiếu"}</button>
                          <a className="button small secondary" title="In phiếu kiểm tra" href={`/improvement/acceptance/in?round=${round.id}&view=sheet&item=${it.id}`} target="_blank" rel="noreferrer">In phiếu</a>
                          {canManage ? <button type="button" className="button small secondary" onClick={() => openItem(it)}>Sửa</button> : null}
                          {canManage ? <button type="button" className="button small danger" disabled={busy} onClick={() => deleteItem(it)}>Xóa</button> : null}
                        </div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!filtered.length ? <div className="empty-state">{items.length ? "Không có hồ sơ khớp bộ lọc." : `Chưa có hồ sơ nào.${canManage ? " Bấm Thêm hồ sơ hoặc Dán danh sách từ Excel." : ""}`}</div> : null}
            </div>
          </section>
        ) : null}

        {view === "councils" ? (
          <section className="rac-councils">
            <div className="panel rac-council-tools">
              <p>Chỉ hồ sơ <b>Đủ điều kiện</b> mới được phân bổ. Mỗi hội đồng chứa tối đa khoảng <b>{capacity}</b> hồ sơ trong khung {hhmm(round.day_start)}–{hhmm(round.day_end)}{round.lunch_start ? ", đã trừ nghỉ trưa" : ""}.</p>
              {canManage ? <div className="rac-round-actions">
                <button type="button" className="button secondary small" disabled={busy || !councils.length} onClick={() => scheduleAction({ action: "distribute" }, "Đã chia hồ sơ và xếp giờ.")}>Chia đều hồ sơ chưa phân bổ</button>
                <button type="button" className="button secondary small" disabled={busy || !councils.length} onClick={() => scheduleAction({ action: "schedule" }, "Đã xếp lại giờ báo cáo.")}>Xếp lại giờ</button>
                <button type="button" className="button primary small" onClick={() => setCouncilForm({ name: `Hội đồng ${councils.length + 1}`, members: defaultMembers() })}>Thêm hội đồng</button>
              </div> : null}
              <a className="button secondary small" href={`/improvement/acceptance/in?round=${round.id}&view=schedule`} target="_blank" rel="noreferrer">In lịch báo cáo</a>
            </div>
            {(() => {
              const unassigned = items.filter((it) => it.conclusion === "ELIGIBLE" && !it.council_id);
              return unassigned.length ? (
                <div className="panel rac-unassigned">
                  <h3>Đủ điều kiện, chưa phân bổ hội đồng ({unassigned.length})</h3>
                  <ul>{unassigned.map((it) => (
                    <li key={it.id}><span><b>{it.reg_code || "—"}</b> · {it.title} <em>({ITEM_TYPE_SHORT[it.item_type]})</em></span>
                      {canManage ? <select aria-label={`Phân bổ hội đồng cho ${it.title}`} value="" disabled={busy} onChange={(e) => e.target.value && patchItem(it, { council_id: e.target.value }, "Đã phân bổ hội đồng.")}><option value="">Phân bổ vào…</option>{councils.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select> : null}
                    </li>
                  ))}</ul>
                </div>
              ) : null;
            })()}
            {councils.map((c) => {
              const list = councilOrder(items.filter((it) => it.council_id === c.id));
              const preview = buildSchedule(list.map((x) => x.id), round);
              const overflow = preview.filter((s) => s.overflow).length;
              return (
                <div className="panel rac-council" key={c.id}>
                  <div className="rac-council-head">
                    <div><h3>{c.name}</h3><span className="subline">{c.location || "Chưa ghi địa điểm"}</span><span className="subline">{membersLine(members, c.id) || "Chưa nhập thành phần hội đồng"}</span></div>
                    <div className="rac-round-actions"><span className="status-badge info">{list.length} hồ sơ</span>{overflow ? <span className="status-badge danger">{overflow} vượt giờ</span> : null}
                      {canManage ? <><button type="button" className="button small secondary" onClick={() => setCouncilForm({ ...c, members: sortMembers(members.filter((m) => m.council_id === c.id)).map((m) => ({ id: m.id, full_name: m.full_name, role: m.role, is_scorer: m.is_scorer })) })}>Sửa</button><button type="button" className="button small danger" disabled={busy} onClick={() => deleteCouncil(c)}>Xóa</button></> : null}</div>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>TT</th><th>Giờ</th><th>Mã số</th><th>Tên đề tài / sáng kiến</th><th>Loại</th><th>Chủ nhiệm / Khoa</th><th>Kết quả nghiệm thu</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
                      <tbody>
                        {list.map((it, i) => (
                          <tr key={it.id}>
                            <td>{it.present_order ?? i + 1}</td>
                            <td>{it.slot_start ? `${hhmm(it.slot_start)}–${hhmm(it.slot_end)}` : <span className="subline">Chưa xếp giờ</span>}</td>
                            <td>{it.reg_code || "—"}</td>
                            <td className="rac-title">{it.title}</td>
                            <td><span className={`rac-type ${it.item_type}`}>{ITEM_TYPE_SHORT[it.item_type]}</span></td>
                            <td>{it.lead_name || "—"}<span className="subline">{deptOf(it)}</span></td>
                            <td>{canManage ? <select aria-label={`Kết quả nghiệm thu ${it.title}`} value={it.acceptance_result || ""} disabled={busy} onChange={(e) => patchItem(it, { acceptance_result: e.target.value || null }, "Đã ghi kết quả nghiệm thu.")}><option value="">—</option>{RESULTS.map((r) => <option key={r} value={r}>{RESULT_LABEL[r]}</option>)}</select> : it.acceptance_result ? RESULT_LABEL[it.acceptance_result] : "—"}</td>
                            {canManage ? <td><div className="rac-actions">
                              <button type="button" className="button small secondary" aria-label="Lên" disabled={busy || i === 0} onClick={() => move(c, it, -1)}>▲</button>
                              <button type="button" className="button small secondary" aria-label="Xuống" disabled={busy || i === list.length - 1} onClick={() => move(c, it, 1)}>▼</button>
                              <select aria-label={`Chuyển hội đồng ${it.title}`} value={c.id} disabled={busy} onChange={(e) => patchItem(it, { council_id: e.target.value || null }, e.target.value ? "Đã chuyển hội đồng." : "Đã gỡ khỏi hội đồng.")}>{councils.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="">Gỡ khỏi hội đồng</option></select>
                            </div></td> : null}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!list.length ? <div className="empty-state compact">Chưa phân bổ hồ sơ nào.</div> : null}
                  </div>
                </div>
              );
            })}
            {!councils.length ? <div className="panel empty-state">Đợt chưa có hội đồng.{canManage ? " Bấm Thêm hội đồng." : ""}</div> : null}
          </section>
        ) : null}

        {view === "summary" ? (
          <section className="panel">
            <div className="toolbar">
              <div className="toolbar-left">
                <label className="inline-check"><input type="checkbox" checked={eligibleOnly} onChange={(e) => setEligibleOnly(e.target.checked)} /> Chỉ hồ sơ đủ điều kiện (danh sách chính thức gửi Hội đồng)</label>
              </div>
              <div className="rac-round-actions">
                <button type="button" className="button secondary small" disabled={busy} onClick={() => downloadExcel()}>Xuất Excel</button>
                <a className="button primary small" href={`/improvement/acceptance/in?round=${round.id}&view=appendix${eligibleOnly ? "&eligible=1" : ""}`} target="_blank" rel="noreferrer">In bảng tổng hợp</a>
              </div>
            </div>
            <p className="rac-caption">Bảng tổng hợp kết quả sàng lọc và danh sách SKCT, NCKH đủ điều kiện trình Hội đồng nghiệm thu năm {round.work_year}{round.screening_cutoff_date ? ` (tính đến ngày ${dmy(round.screening_cutoff_date)})` : ""}. File Excel có thêm trang Lịch báo cáo và Chi tiết phiếu kiểm tra.</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>STT</th><th>Mã số</th><th>Tên đề tài / sáng kiến cải tiến</th><th>Loại hình</th><th>Khoa / Phòng chủ trì</th><th>Kết quả kiểm duyệt</th><th>Hội đồng phân bổ</th></tr></thead>
                <tbody>
                  {items.filter((it) => !eligibleOnly || it.conclusion === "ELIGIBLE").map((it, i) => (
                    <tr key={it.id}><td>{i + 1}</td><td>{it.reg_code || ""}</td><td className="rac-title">{it.title}</td><td>{ITEM_TYPE_SHORT[it.item_type]}</td><td>{deptOf(it)}</td><td>{it.conclusion ? CONCLUSION_SHORT[it.conclusion] : "Chưa kiểm tra"}</td><td>{it.council_id ? councilName.get(it.council_id) : ""}</td></tr>
                  ))}
                </tbody>
              </table>
              {!items.filter((it) => !eligibleOnly || it.conclusion === "ELIGIBLE").length ? <div className="empty-state">{eligibleOnly ? "Chưa có hồ sơ đủ điều kiện." : "Chưa có hồ sơ."}</div> : null}
            </div>
          </section>
        ) : null}
        {view === "scoring" || view === "minutes" || view === "results" ? (() => {
          const common = { round, items, councils, members, scores, canManage, busy, deptOf, run, refresh };
          return view === "scoring" ? <ScoringView {...common} /> : view === "minutes" ? <MinutesView {...common} /> : <ResultsView {...common} onExcel={() => downloadExcel(false)} onSaveRound={saveRoundPatch} />;
        })() : null}
      </> : null}

      {roundForm ? <RoundModal form={roundForm} setForm={setRoundForm} busy={busy} onSave={saveRound} /> : null}
      {itemForm ? <ItemModal form={itemForm} setForm={setItemForm} departments={departments} busy={busy} onSave={saveItem} /> : null}
      {councilForm ? <CouncilModal form={councilForm} setForm={setCouncilForm} busy={busy} onSave={saveCouncil} /> : null}
      {pasteOpen && round ? <PasteModal departments={departments} busy={busy} onClose={() => setPasteOpen(false)} onSubmit={async (rows) => {
        let result: any = null;
        const ok = await run(async () => { result = await call(`${API}/${round.id}/items`, "POST", { items: rows }); await refresh(); });
        if (ok) { setPasteOpen(false); setMsg({ tone: result?.errors?.length ? "warning" : "success", text: `Đã thêm ${result?.items?.length ?? 0} hồ sơ.${result?.errors?.length ? ` Bỏ qua ${result.errors.length} dòng: ${result.errors.map((e: any) => `dòng ${e.index + 1} (${e.error})`).join("; ")}.` : ""}` }); }
      }} /> : null}
      {sheet && round ? <ScreeningModal item={items.find((x) => x.id === sheet.id) ?? sheet} round={round} deptLabel={deptOf(sheet)} canManage={canManage} busy={busy} onClose={() => setSheet(null)} onSave={async (body) => {
        const ok = await patchItem(sheet, body, "Đã lưu phiếu kiểm tra.");
        if (ok) setSheet(null);
      }} /> : null}
    </div>
  );
}

function RoundModal({ form, setForm, busy, onSave }: { form: Partial<Round> & { council_count?: number }; setForm: (f: any) => void; busy: boolean; onSave: () => void }) {
  const set = (k: string, v: unknown) => setForm({ ...form, [k]: v });
  const date = (k: keyof Round, label: string) => <label><span>{label}</span><VnDateInput aria-label={label} value={(form[k] as string) || ""} onChange={(e) => set(k, e.target.value || null)} /></label>;
  const time = (k: keyof Round, label: string) => <label><span>{label}</span><input type="time" aria-label={label} value={hhmm(form[k] as string)} onChange={(e) => set(k, e.target.value || null)} /></label>;
  return (
    <Modal title={form.id ? "Sửa đợt nghiệm thu" : "Tạo đợt nghiệm thu"} wide onClose={() => setForm(null)} footer={<><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.title || "").trim()} onClick={onSave}>Lưu</button></>}>
      <div className="form-grid two">
        <label className="span-2"><span>Tên đợt *</span><input value={form.title || ""} onChange={(e) => set("title", e.target.value)} /></label>
        <label><span>Năm *</span><input type="number" min={2000} max={2100} value={form.work_year ?? ""} onChange={(e) => set("work_year", Number(e.target.value))} /></label>
        <label><span>Số thông báo</span><input value={form.notice_ref || ""} onChange={(e) => set("notice_ref", e.target.value)} placeholder="Ví dụ: …/TB-KHTH" /></label>
        <label className="span-2"><span>Quyết định phê duyệt danh mục đăng ký (giao nhiệm vụ)</span><input value={form.registration_decision_ref || ""} onChange={(e) => set("registration_decision_ref", e.target.value)} placeholder="Số và ngày quyết định" /></label>
        <label><span>Số quyết định thành lập Hội đồng nghiệm thu</span><input value={form.council_decision_ref || ""} onChange={(e) => set("council_decision_ref", e.target.value)} /></label>
        <label><span>Ngày ký quyết định thành lập Hội đồng</span><VnDateInput aria-label="Ngày ký quyết định thành lập Hội đồng" value={form.council_decision_date || ""} onChange={(e) => set("council_decision_date", e.target.value || null)} /></label>
        <label><span>Số đề tài NCKH đăng ký</span><input type="number" min={0} value={form.target_nckh ?? ""} onChange={(e) => set("target_nckh", e.target.value === "" ? null : Number(e.target.value))} /></label>
        <label><span>Số sáng kiến cải tiến đăng ký</span><input type="number" min={0} value={form.target_skct ?? ""} onChange={(e) => set("target_skct", e.target.value === "" ? null : Number(e.target.value))} /></label>
        <label className="span-2"><span>Email nhận hồ sơ</span><input value={form.submit_email || ""} onChange={(e) => set("submit_email", e.target.value)} /></label>
      </div>
      <h3 className="rac-form-h">Mốc thời gian</h3>
      <div className="form-grid rac-grid-3">
        {date("confirm_date", "Xác nhận tên đề tài, chủ nhiệm")}
        {date("submit_deadline", "Hạn nộp hồ sơ")}
        {time("submit_deadline_time", "Giờ hạn nộp")}
        {date("review_notice_date", "Thông báo nội dung cần bổ sung")}
        {date("supplement_deadline", "Hạn nộp bổ sung")}
        {time("supplement_deadline_time", "Giờ hạn bổ sung")}
        {date("official_list_date", "Gửi danh sách chính thức trước ngày")}
        {date("screening_cutoff_date", "Bảng tổng hợp tính đến ngày")}
        {date("session_date", "Ngày báo cáo nghiệm thu")}
      </div>
      <h3 className="rac-form-h">Khung giờ báo cáo</h3>
      <div className="form-grid rac-grid-3">
        {time("day_start", "Bắt đầu")}
        {time("day_end", "Kết thúc")}
        <label><span>Phút trình bày / hồ sơ</span><input type="number" min={1} max={120} value={form.present_minutes ?? ""} onChange={(e) => set("present_minutes", Number(e.target.value))} /></label>
        {time("lunch_start", "Nghỉ trưa từ (để trống nếu không nghỉ)")}
        {time("lunch_end", "Nghỉ trưa đến")}
        <label><span>Phút trao đổi / hồ sơ</span><input type="number" min={0} max={120} value={form.discuss_minutes ?? ""} onChange={(e) => set("discuss_minutes", Number(e.target.value))} /></label>
        <label><span>Chủ nhiệm có mặt trước (phút)</span><input type="number" min={0} max={240} value={form.arrive_before_minutes ?? ""} onChange={(e) => set("arrive_before_minutes", Number(e.target.value))} /></label>
        {!form.id ? <label><span>Số hội đồng tạo sẵn</span><input type="number" min={0} max={10} value={form.council_count ?? 2} onChange={(e) => set("council_count", Number(e.target.value))} /></label> : null}
        {form.id ? <label><span>Trạng thái đợt</span><select value={form.status || "OPEN"} onChange={(e) => set("status", e.target.value)}><option value="OPEN">Đang thực hiện</option><option value="CLOSED">Đã đóng</option></select></label> : null}
      </div>
      <label className="rac-block"><span>Ghi chú</span><textarea rows={2} value={form.note || ""} onChange={(e) => set("note", e.target.value)} /></label>
      {!form.id ? <p className="rac-note">Phiếu kiểm tra và sàng lọc (4 tiêu chí hình thức, 4 thành phần NCKH, 5 thành phần SKCT, 3 tiêu chí thẩm định nội dung) được chép vào đợt khi tạo.</p> : null}
    </Modal>
  );
}

function ItemModal({ form, setForm, departments, busy, onSave }: { form: ItemDraft; setForm: (f: ItemDraft | null) => void; departments: Dept[]; busy: boolean; onSave: () => void }) {
  const set = (k: keyof ItemDraft, v: unknown) => setForm({ ...form, [k]: v });
  return (
    <Modal title={form.id ? "Sửa hồ sơ" : "Thêm hồ sơ"} onClose={() => setForm(null)} footer={<><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.title || "").trim()} onClick={onSave}>Lưu</button></>}>
      <div className="form-grid two">
        <label><span>Loại hình *</span><select value={form.item_type} onChange={(e) => set("item_type", e.target.value)}>{ITEM_TYPES.map((t) => <option key={t} value={t}>{ITEM_TYPE_LABEL[t]}</option>)}</select></label>
        <label><span>Mã số đăng ký</span><input value={form.reg_code || ""} onChange={(e) => set("reg_code", e.target.value)} /></label>
        <label className="span-2"><span>Tên đề tài / sáng kiến *</span><textarea rows={2} value={form.title || ""} onChange={(e) => set("title", e.target.value)} /></label>
        <label><span>Khoa / Phòng chủ trì</span><select value={form.department_id || ""} onChange={(e) => set("department_id", e.target.value || null)}><option value="">— Chọn khoa/phòng —</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        {!form.department_id ? <label><span>Hoặc ghi đơn vị (bộ phận)</span><input value={form.department_text || ""} onChange={(e) => set("department_text", e.target.value)} /></label> : <div />}
        <label><span>Chủ nhiệm / người phụ trách chính</span><input value={form.lead_name || ""} onChange={(e) => set("lead_name", e.target.value)} /></label>
        <label><span>Thành viên</span><input value={form.members || ""} onChange={(e) => set("members", e.target.value)} /></label>
        <label><span>Ngày nộp hồ sơ thực tế</span><VnDateInput aria-label="Ngày nộp hồ sơ" value={form.submitted_date || ""} onChange={(e) => set("submitted_date", e.target.value)} /></label>
        <label><span>Giờ nộp</span><input type="time" aria-label="Giờ nộp" value={form.submitted_time || ""} onChange={(e) => set("submitted_time", e.target.value)} /></label>
        <div className="span-2 rac-checks-row">
          <label className="inline-check"><input type="checkbox" checked={!!form.submit_email} onChange={(e) => set("submit_email", e.target.checked)} /> Tệp điện tử (email)</label>
          <label className="inline-check"><input type="checkbox" checked={!!form.submit_paper} onChange={(e) => set("submit_paper", e.target.checked)} /> Bản giấy có xác nhận</label>
        </div>
      </div>
    </Modal>
  );
}

function defaultMembers(): MemberDraft[] {
  return [{ full_name: "", role: "CHAIR", is_scorer: true }, { full_name: "", role: "VICE_CHAIR", is_scorer: true }, { full_name: "", role: "MEMBER", is_scorer: true }, { full_name: "", role: "SECRETARY", is_scorer: false }];
}

function CouncilModal({ form, setForm, busy, onSave }: { form: CouncilDraft; setForm: (f: CouncilDraft | null) => void; busy: boolean; onSave: () => void }) {
  const list = form.members ?? [];
  const setList = (next: MemberDraft[]) => setForm({ ...form, members: next });
  const setRow = (i: number, patch: Partial<MemberDraft>) => setList(list.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  return (
    <Modal title={form.id ? "Sửa hội đồng" : "Thêm hội đồng"} wide onClose={() => setForm(null)} footer={<><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.name || "").trim()} onClick={onSave}>Lưu</button></>}>
      <div className="form-grid two">
        <label><span>Tên hội đồng *</span><input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label><span>Địa điểm</span><input value={form.location || ""} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
      </div>
      <h3 className="rac-form-h">Thành phần hội đồng</h3>
      <p className="rac-hint">Người có đánh dấu «Chấm điểm» sẽ có một cột phiếu chấm ở phần Chấm điểm. Thư ký mặc định không chấm điểm, ký biên bản cùng Chủ tịch.</p>
      <div className="rac-members-edit">
        {list.map((m, i) => (
          <div key={m.id ?? `n${i}`} className="rac-member-row">
            <input aria-label={`Họ tên thành viên ${i + 1}`} placeholder="Học hàm, học vị, họ tên" value={m.full_name} onChange={(e) => setRow(i, { full_name: e.target.value })} />
            <select aria-label={`Vai trò thành viên ${i + 1}`} value={m.role} onChange={(e) => { const role = e.target.value as MemberRole; setRow(i, { role, is_scorer: role === "SECRETARY" ? false : m.role === "SECRETARY" ? true : m.is_scorer }); }}>{MEMBER_ROLES.map((r) => <option key={r} value={r}>{MEMBER_ROLE_LABEL[r]}</option>)}</select>
            <label className="inline-check"><input type="checkbox" checked={m.is_scorer} onChange={(e) => setRow(i, { is_scorer: e.target.checked })} /> Chấm điểm</label>
            <button type="button" className="button small danger" aria-label={`Bỏ thành viên ${i + 1}`} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="button small secondary" onClick={() => setList([...list, { full_name: "", role: "MEMBER", is_scorer: true }])}>+ Thêm thành viên</button>
      </div>
    </Modal>
  );
}

function PasteModal({ departments, busy, onClose, onSubmit }: { departments: Dept[]; busy: boolean; onClose: () => void; onSubmit: (rows: Record<string, unknown>[]) => void }) {
  const [text, setText] = useState("");
  const parsed = useMemo(() => parsePastedList(text), [text]);
  const valid = parsed.filter((r) => !r.error);
  const rows = valid.map((r) => {
    const department_id = matchDepartment(r.department, departments);
    return { reg_code: r.reg_code, title: r.title, item_type: r.item_type, department_id, department_text: department_id ? null : r.department, lead_name: r.lead_name };
  });
  return (
    <Modal title="Dán danh sách hồ sơ từ Excel" wide onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Hủy</button><button type="button" className="button primary" disabled={busy || !valid.length} onClick={() => onSubmit(rows)}>Thêm {valid.length} hồ sơ</button></>}>
      <p className="rac-note">Chép 5 cột theo thứ tự: <b>Mã số | Tên đề tài/sáng kiến | Loại (NCKH hoặc SKCT) | Khoa/Phòng | Chủ nhiệm</b>, rồi dán vào ô dưới. Dòng tiêu đề được bỏ qua. Khoa/phòng trùng tên danh mục thì tự gắn, không trùng thì giữ nguyên chữ.</p>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} aria-label="Danh sách dán từ Excel" placeholder={"SK-01\tTên sáng kiến\tSKCT\tKhoa Nội\tNguyễn Văn A"} />
      {parsed.length ? <div className="table-wrap rac-paste-preview"><table>
        <thead><tr><th>Dòng</th><th>Mã số</th><th>Tên</th><th>Loại</th><th>Khoa / Phòng</th><th>Chủ nhiệm</th><th>Kiểm tra</th></tr></thead>
        <tbody>{parsed.map((r) => { const dep = matchDepartment(r.department, departments); return (
          <tr key={r.line}><td>{r.line}</td><td>{r.reg_code}</td><td className="rac-title">{r.title}</td><td>{r.item_type ?? "?"}</td><td>{r.department}{r.department ? <span className="subline">{dep ? "Khớp danh mục" : "Giữ nguyên chữ"}</span> : null}</td><td>{r.lead_name}</td><td>{r.error ? <span className="text-danger">{r.error}</span> : <span className="text-success">Hợp lệ</span>}</td></tr>
        ); })}</tbody>
      </table></div> : null}
    </Modal>
  );
}

function ScreeningModal({ item, round, deptLabel, canManage, busy, onClose, onSave }: { item: ItemRow; round: Round; deptLabel: string; canManage: boolean; busy: boolean; onClose: () => void; onSave: (body: Record<string, unknown>) => void }) {
  const [checks, setChecks] = useState<Checks>({ ...(item.checks || {}) });
  const [conclusion, setConclusion] = useState<Conclusion | null>(item.conclusion);
  const [supplement, setSupplement] = useState(item.supplement_request || "");
  const [reason, setReason] = useState(item.ineligible_reason || "");
  const [note, setNote] = useState(item.check_note || "");
  const [checker, setChecker] = useState(item.checked_by_name || "");
  const [checkedOn, setCheckedOn] = useState(item.checked_on || "");
  const [email, setEmail] = useState(item.submit_email);
  const [paper, setPaper] = useState(item.submit_paper);
  const crit = applicableCriteria(round.criteria, item.item_type);
  const suggested = suggestConclusion(round.criteria, checks, item.item_type);
  const deadlineHint = suggestDeadlineCheck(item.submitted_at, round);
  const firstFormKey = crit.find((c) => c.section === "FORM")?.key;
  const summary = summarizeChecks(round.criteria, checks, item.item_type);
  const p = isoToVnParts(item.submitted_at);
  const sections = (["FORM", item.item_type, "CONTENT"] as const);
  const ro = !canManage;
  return (
    <Modal title={`Phiếu kiểm tra hồ sơ và sàng lọc: ${item.reg_code || ITEM_TYPE_SHORT[item.item_type]}`} wide onClose={onClose} footer={<>
      <a className="button secondary" href={`/improvement/acceptance/in?round=${round.id}&view=sheet&item=${item.id}`} target="_blank" rel="noreferrer">In phiếu</a>
      <button type="button" className="button secondary" onClick={onClose}>{ro ? "Đóng" : "Hủy"}</button>
      {!ro ? <button type="button" className="button primary" disabled={busy} onClick={() => onSave({ checks, conclusion, supplement_request: supplement, ineligible_reason: reason, check_note: note, checked_by_name: checker, checked_on: checkedOn || null, submit_email: email, submit_paper: paper })}>Lưu phiếu</button> : null}
    </>}>
      <div className="rac-sheet">
        <h3>I. Thông tin chung</h3>
        <dl className="rac-info">
          <div><dt>Loại hình</dt><dd>{ITEM_TYPE_LABEL[item.item_type]}</dd></div>
          <div><dt>Mã số đăng ký</dt><dd>{item.reg_code || "—"}</dd></div>
          <div className="wide"><dt>Tên đề tài / sáng kiến</dt><dd>{item.title}</dd></div>
          <div><dt>Đơn vị thực hiện</dt><dd>{deptLabel || "—"}</dd></div>
          <div><dt>Chủ nhiệm</dt><dd>{item.lead_name || "—"}</dd></div>
          <div><dt>Thời gian nộp thực tế</dt><dd>{item.submitted_at ? `${p.time} ngày ${dmy(p.date)}` : "Chưa ghi"}{round.submit_deadline ? <small> (hạn {hhmm(round.submit_deadline_time)} ngày {dmy(round.submit_deadline)})</small> : null}</dd></div>
          <div><dt>Hình thức nộp</dt><dd className="rac-checks-row">
            <label className="inline-check"><input type="checkbox" disabled={ro} checked={email} onChange={(e) => setEmail(e.target.checked)} /> Tệp điện tử</label>
            <label className="inline-check"><input type="checkbox" disabled={ro} checked={paper} onChange={(e) => setPaper(e.target.checked)} /> Bản giấy có xác nhận</label>
          </dd></div>
        </dl>
        {sections.map((sec) => {
          const list = crit.filter((c) => c.section === sec);
          if (!list.length) return null;
          return (
            <Fragment key={sec}>
              <h3>{SECTION_TITLE[sec]}</h3>
              <div className="table-wrap"><table className="rac-crit">
                <thead><tr><th>STT</th><th>Tiêu chí</th><th>Yêu cầu đạt chuẩn</th><th>Kết quả</th></tr></thead>
                <tbody>{list.map((c, i) => (
                  <tr key={c.key}>
                    <td>{i + 1}</td>
                    <td><b>{c.title}</b></td>
                    <td>{renderRequirement(c.requirement, round)}
                      {c.key === firstFormKey && deadlineHint ? <span className="subline">Theo thời gian nộp: gợi ý <b>{CHECK_LABEL[deadlineHint]}</b>{!ro && checks[c.key] !== deadlineHint ? <> · <button type="button" className="rac-link" onClick={() => setChecks({ ...checks, [c.key]: deadlineHint })}>Áp dụng</button></> : null}</span> : null}
                    </td>
                    <td><div className="rac-radio" role="radiogroup" aria-label={c.title}>
                      {c.options.map((o: CheckValue) => (
                        <label key={o} className={`rac-opt ${o}${checks[c.key] === o ? " on" : ""}`}>
                          <input type="radio" name={`chk-${c.key}`} disabled={ro} checked={checks[c.key] === o} onChange={() => setChecks({ ...checks, [c.key]: o })} /> {CHECK_LABEL[o]}
                        </label>
                      ))}
                    </div></td>
                  </tr>
                ))}</tbody>
              </table></div>
            </Fragment>
          );
        })}
        <label className="rac-block"><span>Ghi chú kiểm tra</span><textarea rows={2} disabled={ro} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <h3>IV. Kết luận và kiến nghị sàng lọc của Tổ Quản lý chất lượng</h3>
        <p className="rac-hint">Đã chấm {summary.answered}/{summary.total} tiêu chí, {summary.passed} đạt. {suggested ? <>Gợi ý theo phiếu: <b>{CONCLUSION_LABEL[suggested]}</b>{!ro && conclusion !== suggested ? <> · <button type="button" className="rac-link" onClick={() => setConclusion(suggested)}>Chọn gợi ý</button></> : null}</> : "Chấm đủ tiêu chí để có gợi ý kết luận."}</p>
        <div className="rac-conclusions" role="radiogroup" aria-label="Kết luận">
          {CONCLUSIONS.map((cc, i) => (
            <label key={cc} className={`rac-concl ${CONCLUSION_TONE[cc]}${conclusion === cc ? " on" : ""}`}>
              <input type="radio" name="conclusion" disabled={ro} checked={conclusion === cc} onChange={() => setConclusion(cc)} />
              <span><b>{i + 1}. {CONCLUSION_LABEL[cc].toUpperCase()}</b>
                <small>{cc === "ELIGIBLE" ? `Đưa vào danh sách chính thức gửi Hội đồng${round.official_list_date ? ` trước ngày ${dmy(round.official_list_date)}` : ""}${round.session_date ? ` và báo cáo ngày ${dmy(round.session_date)}` : ""}.` : cc === "NEEDS_SUPPLEMENT" ? `Hạn nộp bản hoàn thiện: trước ${hhmm(round.supplement_deadline_time).replace(":", "h")} ngày ${dmy(round.supplement_deadline) || "…"}.` : "Không trình Hội đồng nghiệm thu đợt này."}</small></span>
            </label>
          ))}
          {!ro && conclusion ? <button type="button" className="rac-link" onClick={() => setConclusion(null)}>Bỏ kết luận</button> : null}
        </div>
        {conclusion === "NEEDS_SUPPLEMENT" ? <label className="rac-block"><span>Các nội dung yêu cầu bổ sung/chỉnh sửa *</span><textarea rows={3} disabled={ro} value={supplement} onChange={(e) => setSupplement(e.target.value)} /></label> : null}
        {conclusion === "INELIGIBLE" ? <label className="rac-block"><span>Lý do không đủ điều kiện *</span><textarea rows={3} disabled={ro} value={reason} onChange={(e) => setReason(e.target.value)} /></label> : null}
        <div className="form-grid two">
          <label><span>Cán bộ kiểm tra</span><input disabled={ro} value={checker} onChange={(e) => setChecker(e.target.value)} /></label>
          <label><span>Ngày kiểm tra</span><VnDateInput aria-label="Ngày kiểm tra" disabled={ro} value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} /></label>
        </div>
      </div>
    </Modal>
  );
}

const RAC_CSS = `
.rac{display:flex;flex-direction:column;gap:14px}
.rac .rac-round{padding:14px 16px}
.rac .rac-round-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.rac .rac-round-pick{min-width:min(520px,100%)}
.rac .rac-round-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rac .rac-facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}
.rac .rac-facts>div{border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:3px;min-width:0}
.rac .rac-facts span{font-size:11px;color:var(--muted);font-weight:700}
.rac .rac-facts strong{font-size:16px}
.rac .rac-facts small{font-size:11px;color:#475569}
.rac .rac-wrap{font-size:13px!important;overflow-wrap:anywhere}
.rac .rac-timeline{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.rac .rac-ms{border-top:3px solid #cbd5e1;padding:8px 6px 0;display:flex;flex-direction:column;gap:2px}
.rac .rac-ms b{font-size:13px}
.rac .rac-ms span{font-size:11px;color:#475569;line-height:1.35}
.rac .rac-ms.past{border-top-color:#94a3b8;opacity:.75}
.rac .rac-ms.today{border-top-color:#1D4ED8}
.rac .rac-ms.today b{color:#1D4ED8}
.rac .rac-ms.future{border-top-color:#93c5fd}
.workspace-app .rac.research .tc-kpis.rac-kpis{grid-template-columns:repeat(7,minmax(0,1fr))}
.rac .tc-kpi small{font-size:13px;color:var(--muted);font-weight:700}
.rac .tc-kpi.ok strong{color:var(--success)}
.rac .tc-kpi.warn strong{color:var(--warning)}
.rac .tc-kpi.bad strong{color:var(--danger)}
.rac .rac-tabs{align-self:flex-start}
.rac .rac-tabs button{cursor:pointer}
.rac .rac-select{width:auto;min-width:200px}
.rac .rac-title{min-width:260px;max-width:440px;white-space:normal;line-height:1.4}
.rac .rac-type{display:inline-flex;border-radius:6px;padding:2px 7px;font-size:10px;font-weight:800}
.rac .rac-type.NCKH{background:#ede9fe;color:#5b21b6}
.rac .rac-type.SKCT{background:#dbeafe;color:#1D4ED8}
.rac .rac-actions{display:flex;gap:5px;flex-wrap:nowrap;align-items:center;white-space:nowrap}
.rac td.rac-nw{white-space:nowrap}
.rac .rac-actions select{min-height:31px;width:auto;font-size:11px;padding:4px 6px}
.rac td select{min-height:31px;font-size:12px;padding:4px 6px}
.rac .rac-councils{display:flex;flex-direction:column;gap:12px}
.rac .rac-council-tools{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px}
.rac .rac-council-tools p{margin:0;font-size:12px;color:#475569}
.rac .rac-council-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:12px 14px;flex-wrap:wrap}
.rac .rac-council-head h3,.rac .rac-unassigned h3{margin:0;font-size:15px}
.rac .rac-unassigned{padding:12px 14px;border-color:#fde68a}
.rac .rac-unassigned ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.rac .rac-unassigned li{display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:12px;border-top:1px dashed var(--line);padding-top:6px}
.rac .rac-unassigned li select{width:auto;min-height:31px;font-size:12px}
.rac .rac-caption{margin:0 14px 10px;font-size:12px;color:#475569}
.modal-card .rac-form-h,.modal-card .rac-sheet h3{font-size:13px;margin:16px 0 8px;color:#1e293b}
.modal-card .rac-grid-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.modal-card .rac-block{display:block;margin-top:12px}
.modal-card .rac-checks-row{display:flex;gap:16px;flex-wrap:wrap}
.modal-card .rac-paste-preview{margin-top:10px;max-height:300px;overflow:auto}
.modal-card .rac-title{min-width:220px;white-space:normal}
.modal-card .rac-sheet h3:first-child{margin-top:0}
.modal-card .rac-info{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 14px;margin:0}
.modal-card .rac-info div{min-width:0}
.modal-card .rac-info .wide{grid-column:1/-1}
.modal-card .rac-info dt{font-size:11px;color:var(--muted);font-weight:700}
.modal-card .rac-info dd{margin:2px 0 0;font-size:13px}
.modal-card .rac-info small{color:var(--muted)}
.modal-card .rac-crit td{vertical-align:top;line-height:1.45}
.modal-card .rac-crit td:nth-child(2){min-width:150px}
.modal-card .rac-radio{display:flex;flex-wrap:wrap;gap:4px;min-width:150px;max-width:260px}
.modal-card .rac-radio label.rac-opt{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:999px;padding:3px 9px;font-size:12px;cursor:pointer;min-height:0!important;height:auto;margin:0;white-space:nowrap;color:#334155}
.modal-card .rac-radio label.rac-opt input{width:auto!important;min-height:0!important;height:auto;margin:0}
.modal-card .rac-radio label.rac-opt.on.DAT{background:var(--success-soft);border-color:#86efac;color:var(--success);font-weight:700}
.modal-card .rac-radio label.rac-opt.on.KHONG_DAT{background:var(--danger-soft);border-color:#fca5a5;color:var(--danger);font-weight:700}
.modal-card .rac-radio label.rac-opt.on.CAN_BS{background:var(--warning-soft);border-color:#fcd34d;color:var(--warning);font-weight:700}
.modal-card .rac-link{border:0;background:none;color:#1D4ED8;font-weight:700;cursor:pointer;padding:0;font-size:inherit;text-decoration:underline}
.modal-card .rac-hint{font-size:12px;color:#475569;margin:0 0 8px}
.modal-card .rac-conclusions{display:flex;flex-direction:column;gap:6px}
.modal-card .rac-concl{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:9px 12px;cursor:pointer}
.modal-card .rac-concl input{width:auto;min-height:0;margin:3px 0 0}
.modal-card .rac-concl span{display:flex;flex-direction:column;gap:2px;font-size:12px}
.modal-card .rac-concl small{color:#475569}
.modal-card .rac-concl.on.success{background:var(--success-soft);border-color:#86efac}
.modal-card .rac-concl.on.warning{background:var(--warning-soft);border-color:#fcd34d}
.modal-card .rac-concl.on.danger{background:var(--danger-soft);border-color:#fca5a5}
.modal-card .rac-members-edit{display:flex;flex-direction:column;gap:8px}
.modal-card .rac-member-row{display:grid;grid-template-columns:minmax(0,1fr) 150px auto auto;gap:8px;align-items:center}
.modal-card .rac-member-row input,.modal-card .rac-member-row select{min-height:36px}
.modal-card .rac-member-row .inline-check{white-space:nowrap}
@media(max-width:1100px){.workspace-app .rac.research .tc-kpis.rac-kpis{grid-template-columns:repeat(4,minmax(0,1fr))}.rac .rac-timeline{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:760px){.rac .rac-facts{grid-template-columns:repeat(2,minmax(0,1fr))}.workspace-app .rac.research .tc-kpis.rac-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.rac .rac-timeline{grid-template-columns:repeat(2,minmax(0,1fr))}.modal-card .rac-grid-3,.modal-card .rac-info{grid-template-columns:1fr 1fr}.modal-card .rac-member-row{grid-template-columns:1fr 1fr}.rac .rac-select{min-width:0;width:100%}}
`;
