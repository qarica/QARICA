"use client";
// Màn chấm chung cho 83 TC, Bộ 2.0, 48 TC KSK, KSNK – Lao: cùng khung với TCCS 01:2026 (hàng nút chọn bộ, thanh tab chức năng,
// dải tóm tắt, thanh chương, bảng tiêu chí, màn chấm từng tiêu chí). Anh chọn 25/12/2026: "Các bộ còn lại cũng hướng này".
// Lưu và gửi dùng đúng API chấm hiện có (/api/assessments/[id]/criteria); cách tính mức / điểm không đổi.
// Phân công khoa, phiếu khoa tự chấm, báo cáo và xuất file vẫn ở Hồ sơ kỳ (liên kết trong tab Kỳ đánh giá).
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Award, BarChart3, ChevronLeft, ChevronRight, CircleCheck, CircleMinus, CircleX, ClipboardCheck, Clock, FolderOpen, ListChecks, Plus, Save, Search, Send, Settings2 } from "lucide-react";
import { VnDateInput } from "@/components/vn-date-input";
import { roundLabelOf, vnDate, SENT_STATUS } from "@/lib/tccs-workspace";
import {
  OTHER_SET_DEFS, SET_STD_STATUS_LABEL, chapterShortLabel, chaptersOfSet, fmt1, pctText, resultOf, scoreOptions, standardsOfSet, summarizeSet,
  type SetDef, type SetItem, type SetStandard, type SetStdStatus,
} from "@/lib/set-workspace";

type RoundOpt = { id: string; code: string; title: string; date: string | null; status: string; cancelled: boolean };
type RoundInfo = { id: string; code: string; title: string; date: string | null; workflowStatus: string; cancelled: boolean; scopeNote: string | null };
type View = "tieu-chi" | "ket-qua" | "ky";

const STATUS_VI: Record<string, string> = { DRAFT: "Đang chuẩn bị", IN_PROGRESS: "Đang chấm", REVIEWING: "Đang rà soát", FINALIZED: "Đã chốt", CANCELLED: "Đã hủy" };
const stdPill = (s: SetStdStatus) => (s === "DONE" ? "ok" : s === "HAS_FAIL" ? "bad" : s === "IN_PROGRESS" ? "run" : "");
const num = (n: number) => n.toLocaleString("vi-VN");

export function SetWorkspace(props: {
  set: SetDef;
  perms: { canAssess: boolean; canManage: boolean; canReview: boolean };
  rounds: RoundOpt[]; round: RoundInfo | null; items: SetItem[]; publishedVersion: string | null;
}) {
  const router = useRouter();
  const { set, round, perms } = props;
  const [items, setItems] = useState<SetItem[]>(props.items);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  useEffect(() => { setItems(props.items); setDirty(new Set()); }, [props.items]);
  const [view, setView] = useState<View>(round ? "tieu-chi" : "ky");
  const [std, setStd] = useState("");
  useEffect(() => {
    if (!dirty.size) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const stds = useMemo(() => standardsOfSet(items, set.mode), [items, set.mode]);
  const sum = useMemo(() => summarizeSet(stds, set.mode), [stds, set.mode]);
  const editable = !!round && !round.cancelled && round.workflowStatus === "IN_PROGRESS" && perms.canAssess;
  const go = (v: View) => { setView(v); setStd(""); window.scrollTo({ top: 0 }); };
  const openStd = (code: string) => { setStd(code); window.scrollTo({ top: 0 }); };
  const nextPending = () => stds.find((s) => s.pending > 0)?.code || stds[0]?.code || "";
  const leave = (e: React.MouseEvent) => { if (dirty.size && !confirm("Còn tiêu chí chưa lưu. Chuyển đi sẽ bỏ các thay đổi này?")) e.preventDefault(); };

  const tabs: { v: View; label: string; icon: React.ReactNode; badge?: string }[] = [
    { v: "tieu-chi", label: "Tiêu chí", icon: <ClipboardCheck size={16} />, badge: num(stds.length) },
    { v: "ket-qua", label: "Kết quả", icon: <BarChart3 size={16} /> },
    { v: "ky", label: perms.canManage ? "Quản lý kỳ" : "Kỳ đánh giá", icon: <Settings2 size={16} /> },
  ];

  return <div className="tw tw-a">
    <h1 className="tw-sr-title">Đánh giá &amp; Kiểm tra</h1>
    <div className="tw-setbar">
      <div className="tw-sets" role="group" aria-label="Bộ tiêu chí">
        <Link href="/tccs" className="tw-set" onClick={leave}>TCCS 01:2026</Link>
        {OTHER_SET_DEFS.map((o) => <Link key={o.code} href={`/tccs/bo/${o.slug}`} className={`tw-set${o.code === set.code ? " on" : ""}`} aria-current={o.code === set.code ? "page" : undefined} onClick={leave}>{o.label}</Link>)}
      </div>
      {round ? <span className="tw-setbar-round" title={roundLabelOf(round)}>Kỳ: {roundLabelOf(round)}{round.cancelled || round.workflowStatus !== "IN_PROGRESS" ? <span className="tw-pill warn">{round.cancelled ? "Kỳ đã hủy" : STATUS_VI[round.workflowStatus] || round.workflowStatus}</span> : null}</span> : null}
      {round ? <button className="tw-btn pri" onClick={() => openStd(nextPending())} disabled={!stds.length}><ClipboardCheck size={16} />{editable ? "Tiếp tục chấm" : "Xem phiếu chấm"}</button> : null}
    </div>
    <nav className="tw-tabs2" aria-label="Chức năng đánh giá">
      <div className="tw-tabs2-list">
        {tabs.map((t) => <button key={t.v} className={view === t.v && !std ? "on" : ""} aria-current={view === t.v && !std ? "page" : undefined} onClick={() => go(t.v)}>{t.icon}{t.label}{t.badge ? <em>{t.badge}</em> : null}</button>)}
      </div>
    </nav>
    <main className="tw-main">
      {!round || view === "ky" ? <div className="tw-body"><RoundPanel set={set} round={round} rounds={props.rounds} perms={perms} publishedVersion={props.publishedVersion} router={router} /></div>
        : std ? <ScoreStandard key={std} set={set} round={round} stds={stds} std={std} setStd={openStd} items={items} setItems={setItems} editable={editable} dirty={dirty} setDirty={setDirty} onBack={() => setStd("")} router={router} />
        : <div className="tw-body">
          {round.scopeNote ? <div className="tw-note">{round.scopeNote}</div> : null}
          {round.cancelled ? <div className="tw-note warn">Kỳ này đã hủy nên chỉ xem lại, không chấm được.</div>
            : round.workflowStatus === "DRAFT" ? <div className="tw-note warn">Kỳ đang ở bước chuẩn bị nên chưa chấm được. Mở chấm ở Hồ sơ kỳ (tab {perms.canManage ? "Quản lý kỳ" : "Kỳ đánh giá"}).</div>
            : round.workflowStatus !== "IN_PROGRESS" ? <div className="tw-note">Kỳ {STATUS_VI[round.workflowStatus]?.toLowerCase() || round.workflowStatus}: kết quả chỉ xem, không sửa.</div>
            : !perms.canAssess ? <div className="tw-note">Tài khoản của bạn chỉ xem kết quả.</div> : null}
          <Strip set={set} sum={sum} />
          {view === "tieu-chi" ? <StandardsTable set={set} stds={stds} openStd={openStd} editable={editable} /> : <ResultView set={set} stds={stds} />}
        </div>}
    </main>
  </div>;
}

function Strip({ set, sum }: { set: SetDef; sum: ReturnType<typeof summarizeSet> }) {
  const done = sum.pass + sum.fail + sum.na;
  const main = set.mode === "LADDER" ? { label: "Mức trung bình", value: fmt1(sum.avgLevel), sub: `${num(Object.values(sum.levelDist).reduce((a, b) => a + b, 0))} tiêu chí đã có mức` }
    : set.mode === "SCORE" ? (set.scoreLabel === "Mức"
      ? { label: "Mức trung bình", value: fmt1(sum.avgScore), sub: `${num(sum.done)}/${num(sum.standards)} tiêu chí đã chấm` }
      : { label: "Tổng điểm", value: `${fmt1(sum.points)}/${fmt1(sum.maxPoints)}`, sub: sum.bonusPoints ? `Điểm thưởng +${fmt1(sum.bonusPoints)}` : `${pctText(sum.maxPoints ? sum.points / sum.maxPoints : null)} điểm tối đa` })
    : { label: "Tỷ lệ đạt", value: pctText(sum.passRate), sub: `Đạt ${num(sum.pass)} · K.Đạt ${num(sum.fail)}` };
  return <div className="tw-strip" aria-label="Tóm tắt kỳ đánh giá">
    <div className="tw-strip-i"><Award size={16} /><span>{main.label}</span><b>{main.value}</b><em>{main.sub}</em></div>
    <div className="tw-strip-i"><Clock size={16} /><span>Tiến độ</span><b>{num(done)}/{num(sum.total)}</b><em>{pctText(sum.total ? done / sum.total : 0)} · {num(sum.done)}/{num(sum.standards)} tiêu chí xong</em></div>
    {set.mode === "LADDER" ? <div className="tw-strip-i"><ListChecks size={16} /><span>Mức 1–5</span><b>{([1, 2, 3, 4, 5] as const).map((l) => sum.levelDist[l]).join(" · ")}</b><em>số tiêu chí ở từng mức</em></div>
      : set.mode === "PASS_FAIL" ? <div className="tw-strip-i"><ListChecks size={16} /><span>Không áp dụng</span><b>{num(sum.na)}</b><em>tiểu mục</em></div> : null}
  </div>;
}

function StandardsTable({ set, stds, openStd, editable }: { set: SetDef; stds: SetStandard[]; openStd: (c: string) => void; editable: boolean }) {
  const chapters = useMemo(() => chaptersOfSet(stds), [stds]);
  const [ch, setCh] = useState<string | null>(null);
  const [q, setQ] = useState(""); const [st, setSt] = useState<"" | SetStdStatus>("");
  const base = stds.filter((s) => ch == null || s.chapter === ch);
  const list = base.filter((s) => (!st || s.status === st) && (!q.trim() || `${s.code} ${s.name}`.toLocaleLowerCase("vi").includes(q.trim().toLocaleLowerCase("vi"))));
  const scoreMode = set.mode === "SCORE";
  return <section className="tw-card">
    {chapters.length > 1 ? <div className="tw-tabs" role="tablist">
      <button role="tab" className={ch == null ? "on" : ""} onClick={() => setCh(null)}>Tất cả<small>({stds.length} TC)</small></button>
      {chapters.map((c) => <button role="tab" key={c.key} title={c.key} className={ch === c.key ? "on" : ""} onClick={() => setCh(c.key)}>{chapterShortLabel(c.key)}<small>({c.count} TC)</small></button>)}
    </div> : null}
    <div className="tw-tools">
      <label className="tw-search"><Search size={18} /><input placeholder="Tìm theo mã hoặc tên tiêu chí..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <select aria-label="Trạng thái" value={st} onChange={(e) => setSt(e.target.value as any)}>
        <option value="">Trạng thái: Tất cả ({base.length})</option>
        {(["PENDING", "IN_PROGRESS", "DONE", "HAS_FAIL"] as SetStdStatus[]).filter((k) => k !== "HAS_FAIL" || set.mode === "PASS_FAIL").map((k) => <option key={k} value={k}>{SET_STD_STATUS_LABEL[k]} ({base.filter((s) => s.status === k).length})</option>)}
      </select>
    </div>
    <div><table className="tw-tbl tw-std" data-ui-keep="" data-no-stt=""><thead><tr>
      <th className="c-code">Mã</th><th>Tên tiêu chí</th>
      {scoreMode ? null : <th className="c-n">Tiểu mục</th>}
      <th className="c-ok">{scoreMode ? set.scoreLabel : set.mode === "LADDER" ? "Mức đạt" : "Đạt / K.Đạt"}</th>
      <th className="c-st">Trạng thái</th><th className="act">Thao tác</th>
    </tr></thead>
      <tbody>{list.map((s) => <tr key={s.code}>
        <td className="code"><b>{s.code}</b>{s.bonus ? <small>Điểm thưởng</small> : null}</td>
        <td className="name">{s.name}</td>
        {scoreMode ? null : <td>{s.total} tiểu mục</td>}
        <td>{scoreMode ? (s.score != null ? <b>{s.score}{s.maxScore != null && set.scoreLabel === "Điểm" ? <span className="tw-mute">/{s.maxScore}</span> : null}</b> : <span className="tw-mute">Chưa chấm</span>)
          : set.mode === "LADDER" ? (s.level != null ? <b>Mức {s.level}{s.complete ? "" : <span className="tw-mute"> (tạm tính)</span>}</b> : <span className="tw-mute">Chưa chấm</span>)
          : <><b className="tw-g">{s.pass} Đạt</b>{s.fail ? <><br /><b className="tw-r">{s.fail} K.Đạt</b></> : null}{s.pending ? <><br /><span className="tw-mute">{s.pending} Chưa chấm</span></> : null}</>}</td>
        <td><span className={`tw-pill ${stdPill(s.status)}`}>{SET_STD_STATUS_LABEL[s.status]}</span></td>
        <td className="act"><button className="tw-btn pri" onClick={() => openStd(s.code)}>{editable ? "Chấm điểm" : "Xem"}</button></td>
      </tr>)}</tbody></table>
      {!list.length ? <div className="tw-empty">Không có tiêu chí nào khớp bộ lọc.</div> : null}
    </div>
  </section>;
}

function ResultView({ set, stds }: { set: SetDef; stds: SetStandard[] }) {
  const rows = chaptersOfSet(stds).map((c) => { const list = stds.filter((s) => s.chapter === c.key); return { key: c.key, list, sum: summarizeSet(list, set.mode) }; });
  const total = summarizeSet(stds, set.mode);
  const lv = [1, 2, 3, 4, 5] as const;
  return <section className="tw-card">
    <div className="tw-card-hd up"><BarChart3 size={18} />Kết quả theo {stds.some((s) => /^Phần/.test(s.chapter)) ? "phần" : "chương"}</div>
    <div><table className="tw-tbl" data-ui-keep="" data-no-stt=""><thead><tr>
      <th>Chương / phần</th><th>Tiêu chí</th>
      {set.mode === "LADDER" ? <>{lv.map((l) => <th key={l}>Mức {l}</th>)}<th>Mức TB</th></>
        : set.mode === "SCORE" ? <><th>Đã chấm</th><th>{set.scoreLabel === "Mức" ? "Mức TB" : "Điểm"}</th></>
        : <><th>Đạt</th><th>K.Đạt</th><th>K.AD</th><th>Tỷ lệ đạt</th></>}
    </tr></thead><tbody>
      {[...rows, { key: "Toàn bộ", list: stds, sum: total }].map((r) => <tr key={r.key} className={r.key === "Toàn bộ" ? "tw-total" : undefined}>
        <td className="name"><b>{r.key}</b></td><td>{r.list.length}</td>
        {set.mode === "LADDER" ? <>{lv.map((l) => <td key={l}>{r.sum.levelDist[l]}</td>)}<td><b>{fmt1(r.sum.avgLevel)}</b></td></>
          : set.mode === "SCORE" ? <><td>{r.sum.done}/{r.list.length}</td><td><b>{set.scoreLabel === "Mức" ? fmt1(r.sum.avgScore) : `${fmt1(r.sum.points)}/${fmt1(r.sum.maxPoints)}`}</b></td></>
          : <><td>{r.sum.pass}</td><td>{r.sum.fail}</td><td>{r.sum.na}</td><td><b>{pctText(r.sum.passRate)}</b></td></>}
      </tr>)}
    </tbody></table></div>
    {set.mode === "LADDER" ? <div className="tw-card-bd tw-mute">Mức của tiêu chí suy ra từ bậc thang: Mức 1 là lỗi loại trừ; mức cao hơn chỉ công nhận khi đạt mọi tiểu mục của mức đó và các mức dưới. Còn tiểu mục chưa chấm thì mức là tạm tính.</div> : null}
  </section>;
}

const RES_OPTS: { v: "PASS" | "FAIL" | "NA"; label: string; Icon: typeof CircleCheck }[] = [{ v: "PASS", label: "Đạt", Icon: CircleCheck }, { v: "FAIL", label: "Không đạt", Icon: CircleX }, { v: "NA", label: "K.AD", Icon: CircleMinus }];

function ScoreStandard({ set, round, stds, std, setStd, items, setItems, editable, dirty, setDirty, onBack, router }: {
  set: SetDef; round: RoundInfo; stds: SetStandard[]; std: string; setStd: (c: string) => void; items: SetItem[]; setItems: React.Dispatch<React.SetStateAction<SetItem[]>>;
  editable: boolean; dirty: Set<string>; setDirty: React.Dispatch<React.SetStateAction<Set<string>>>; onBack: () => void; router: ReturnType<typeof useRouter>;
}) {
  const cur = stds.find((s) => s.code === std);
  const idx = stds.findIndex((s) => s.code === std);
  const list = items.filter((i) => (i.standardCode || i.code) === std).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.code.localeCompare(b.code, "en", { numeric: true }));
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const scoreMode = set.mode === "SCORE";
  const patch = (id: string, p: Partial<SetItem>) => { setItems((cur0) => cur0.map((x) => (x.id === id ? { ...x, ...p } : x))); setDirty((d) => new Set(d).add(id)); };
  const filled = (i: SetItem) => (scoreMode ? i.score != null : !!i.leveled);
  async function persist(action: "SAVE_DRAFT" | "SUBMIT") {
    const scope = action === "SUBMIT" ? list.filter((i) => i.applicable && filled(i)) : list.filter((i) => dirty.has(i.id) && i.applicable && filled(i));
    if (!scope.length) { setMsg({ tone: "err", text: action === "SUBMIT" ? "Tiêu chí này chưa có mục nào được chấm để gửi." : "Không có thay đổi nào cần lưu." }); return; }
    setBusy(true); setMsg(null);
    let ok = 0; const errors: string[] = [];
    for (const i of scope) {
      try {
        const body = scoreMode
          ? { action, criterion_id: i.id, score: i.score, summary_comment: i.comment }
          : { action, criterion_id: i.id, leveled_result: i.leveled, summary_comment: i.comment };
        const r = await fetch(`/api/assessments/${round.id}/criteria`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không lưu được.");
        ok++;
        setItems((c) => c.map((x) => (x.id === i.id ? { ...x, status: j.status || x.status, leveled: (j.leveled_result || x.leveled) as SetItem["leveled"] } : x)));
        setDirty((d) => { const n = new Set(d); n.delete(i.id); return n; });
      } catch (e) { errors.push(`${i.code}: ${e instanceof Error ? e.message : "lỗi"}`); }
    }
    setBusy(false);
    if (errors.length) setMsg({ tone: "err", text: `Đã lưu ${ok}, lỗi ${errors.length}: ${errors.slice(0, 3).join("; ")}` });
    else setMsg({ tone: "ok", text: action === "SUBMIT" ? `Đã gửi ${ok} mục của tiêu chí ${std}.` : `Đã lưu nháp ${ok} mục.` });
    router.refresh();
  }
  const lockReason = round.cancelled ? "Kỳ đã hủy" : round.workflowStatus === "DRAFT" ? "Kỳ chưa mở chấm" : round.workflowStatus !== "IN_PROGRESS" ? `Kỳ ${STATUS_VI[round.workflowStatus]?.toLowerCase() || ""}` : "Tài khoản chỉ có quyền xem";
  if (!cur) return <div className="tw-body"><div className="tw-card tw-empty">Không tìm thấy tiêu chí {std}. <button className="tw-btn" onClick={onBack}>Về bảng tiêu chí</button></div></div>;
  const anyDirty = list.some((i) => dirty.has(i.id));
  const sent = list.filter((i) => i.applicable).length > 0 && list.filter((i) => i.applicable).every((i) => SENT_STATUS.has(i.status));
  const levels = Array.from(new Set(list.map((i) => i.level))).sort((a, b) => (a ?? 0) - (b ?? 0));

  return <div className="tw-body">
    <section className="tw-card tw-sc-hd">
      <div className="top">
        <div>
          <div className="tw-row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="tw-btn" onClick={() => { if (anyDirty && !confirm("Còn thay đổi chưa lưu. Vẫn quay về bảng tiêu chí?")) return; onBack(); }}><ArrowLeft size={16} />Bảng {stds.length} tiêu chí</button>
            <span className="tw-chip">{cur.chapter}</span>
            <span className={`tw-pill ${sent ? "ok" : ""}`}>{sent ? "Đã gửi" : "Chưa gửi"}</span>{anyDirty ? <span className="tw-pill warn">Có thay đổi chưa lưu</span> : null}
          </div>
          <h2><span className="tw-codechip">{cur.code}</span> {cur.name}</h2>
        </div>
        <div className="r">
          <button className="tw-btn" disabled={!editable || busy || !anyDirty} title={editable ? undefined : lockReason} onClick={() => void persist("SAVE_DRAFT")}><Save size={16} />Lưu nháp</button>
          <button className="tw-btn pri" disabled={!editable || busy} title={editable ? undefined : lockReason} onClick={() => void persist("SUBMIT")}><Send size={16} />{busy ? "Đang gửi…" : "Gửi kết quả"}</button>
        </div>
      </div>
    </section>
    {msg ? <div className={`tw-note ${msg.tone}`}>{msg.text}</div> : null}
    {!editable ? <div className="tw-note warn">Chưa lưu hoặc gửi được: {lockReason}.</div> : null}
    {set.mode === "LADDER" && cur.level != null ? <div className="tw-note">Mức đạt hiện tại: <b>Mức {cur.level}</b>{cur.complete ? "" : " (tạm tính, còn tiểu mục chưa chấm)"}.</div> : null}

    {scoreMode ? list.map((i) => <section key={i.id} className={`tw-card tw-item${dirty.has(i.id) ? " dirty" : ""}`}>
      <div><div className="chips"><span className="tw-codechip dk">{i.code}</span>{i.dept ? <span className="tw-pill">{i.dept}</span> : null}{!i.applicable ? <span className="tw-pill">Không áp dụng trong kỳ</span> : SENT_STATUS.has(i.status) && !dirty.has(i.id) ? <span className="tw-pill ok">Đã gửi</span> : null}</div><div className="txt">{i.name}</div></div>
      <div className="tw-seg" role="group" aria-label={`${set.scoreLabel} ${i.code}`}>
        {scoreOptions(set, i.maxScore).map((v) => <button key={v} type="button" className={`PASS${i.score === v ? " on" : ""}`} disabled={!editable || !i.applicable} aria-pressed={i.score === v} onClick={() => patch(i.id, { score: v })}>{set.scoreLabel} {v}</button>)}
      </div>
      {i.guide?.length ? <details className="tw-more-bd" style={{ marginTop: 8 }}><summary className="tw-mute" style={{ cursor: "pointer" }}>Gợi ý chấm theo mức ({i.guide.length} tiểu mục)</summary>
        <div className="tw-dl">{i.guide.map((g, k) => <div key={k}><span>{g.level != null ? `Mức ${g.level}` : "—"}</span><span>{g.text}</span></div>)}</div></details> : null}
      <label className="tw-mute" style={{ display: "grid", gap: 4, marginTop: 8 }}>Ghi nhận / minh chứng<textarea rows={2} disabled={!editable || !i.applicable} value={i.comment} onChange={(e) => patch(i.id, { comment: e.target.value })} /></label>
    </section>)
      : levels.map((lv) => <div key={String(lv)} className="tw-col" style={{ gap: 10 }}>
        {lv != null ? <div className="tw-card-hd up" style={{ padding: "4px 2px" }}>Mức {lv}{lv === 1 && set.mode === "LADDER" ? " (lỗi loại trừ: Đạt = không có lỗi)" : ""}</div> : null}
        {list.filter((i) => i.level === lv).map((i) => { const r = resultOf(i); return <section key={i.id} className={`tw-card tw-item${dirty.has(i.id) ? " dirty" : ""}${r === "PASS" ? " is-pass" : r === "FAIL" ? " is-fail" : ""}`}>
          <div><div className="chips"><span className="tw-codechip dk">{i.code}</span>{i.dept ? <span className="tw-pill">{i.dept}</span> : null}{!i.applicable ? <span className="tw-pill">Không áp dụng trong kỳ</span> : SENT_STATUS.has(i.status) && !dirty.has(i.id) ? <span className="tw-pill ok">Đã gửi</span> : i.status === "DRAFT" && !dirty.has(i.id) ? <span className="tw-pill run">Nháp</span> : null}</div><div className="txt">{i.name}</div></div>
          <div className="tw-seg" role="group" aria-label={`Kết quả ${i.code}`}>
            {RES_OPTS.map((o) => <button key={o.v} type="button" className={`${o.v}${(i.applicable ? i.leveled : "NA") === o.v ? " on" : ""}`} disabled={!editable || !i.applicable} aria-pressed={(i.applicable ? i.leveled : "NA") === o.v} onClick={() => patch(i.id, { leveled: o.v })}><o.Icon size={16} />{o.label}</button>)}
          </div>
          {i.evidenceHint || i.method ? <div className="hint tw-mute">{i.evidenceHint ? `Minh chứng gợi ý: ${i.evidenceHint}` : ""}{i.evidenceHint && i.method ? " · " : ""}{i.method ? `Cách kiểm tra: ${i.method}` : ""}</div> : null}
          <label className="tw-mute" style={{ display: "grid", gap: 4, marginTop: 8 }}>Ghi nhận / minh chứng<textarea rows={2} disabled={!editable || !i.applicable} value={i.comment} onChange={(e) => patch(i.id, { comment: e.target.value })} /></label>
        </section>; })}
      </div>)}

    <div className="tw-foot">
      <button className="tw-btn" disabled={idx <= 0} onClick={() => setStd(stds[idx - 1].code)}><ChevronLeft size={16} />Tiêu chí trước</button>
      <button className="tw-btn pri" disabled={idx >= stds.length - 1} onClick={() => setStd(stds[idx + 1].code)}>Tiêu chí tiếp theo<ChevronRight size={16} /></button>
    </div>
  </div>;
}

function RoundPanel({ set, round, rounds, perms, publishedVersion, router }: { set: SetDef; round: RoundInfo | null; rounds: RoundOpt[]; perms: { canManage: boolean }; publishedVersion: string | null; router: ReturnType<typeof useRouter> }) {
  const [showCancelled, setShowCancelled] = useState(false);
  const cancelledN = rounds.filter((r) => r.cancelled).length;
  const shown = rounds.filter((r) => showCancelled || !r.cancelled || r.id === round?.id);
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [title, setTitle] = useState(`Đánh giá ${set.label}`); const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  async function openRound() {
    if (!publishedVersion || !title.trim() || !date) return;
    setBusy(true); setMsg("");
    try {
      const vd = vnDate(date); const t = title.trim();
      const res = await fetch("/api/domain-records", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ record_type: "ASSESSMENT", title: t.includes(vd) || t.includes(date) ? t : `${t} — ${vd}`, work_year: Number(date.slice(0, 4)), fields: { criteria_version_id: publishedVersion, round_type: "PERIODIC", start_date: date } }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.record_id) throw new Error(j.error || "Không mở được kỳ đánh giá.");
      await fetch(`/api/assessments/${j.record_id}/sync-departments`, { method: "POST" }).catch(() => null);
      const st = await fetch(`/api/assessments/${j.record_id}/workflow`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "START" }) });
      if (!st.ok) { const e = await st.json().catch(() => ({})); setMsg(`Đã tạo kỳ ${j.record_code || ""} nhưng chưa mở chấm được: ${e.error || "lỗi"}. Vào Hồ sơ kỳ để mở chấm.`); }
      router.push(`/tccs/${j.record_id}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Không mở được kỳ đánh giá."); } finally { setBusy(false); }
  }
  return <section className="tw-card">
    <div className="tw-card-hd up"><Settings2 size={18} />Kỳ đánh giá — {set.label}</div>
    <div className="tw-card-bd" style={{ display: "grid", gap: 14 }}>
      {!round ? <div className="tw-note">{rounds.some((r) => !r.cancelled) ? "Chọn một kỳ để chấm." : `Chưa có kỳ đánh giá ${set.label} nào đang dùng.${perms.canManage ? " Mở kỳ mới ở bên dưới." : " Phòng Quản lý chất lượng mở kỳ rồi báo mã kỳ."}`}</div> : null}
      {shown.length ? <label style={{ display: "grid", gap: 6 }}><span className="tw-mute">Kỳ đang xem</span>
        <select value={round?.id ?? ""} onChange={(e) => { if (e.target.value) router.push(`/tccs/${e.target.value}`); }}>
          {!round ? <option value="">-- Chọn kỳ --</option> : null}
          {shown.map((r) => <option key={r.id} value={r.id}>{roundLabelOf(r)}{r.code ? ` · ${r.code}` : ""}</option>)}
        </select></label> : null}
      {cancelledN ? <label className="tw-mute" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} style={{ width: "auto", minHeight: 0 }} />Hiện {cancelledN} kỳ đã hủy</label> : null}
      <div className="tw-row" style={{ gap: 8, flexWrap: "wrap" }}>
        {round ? <Link className="tw-btn" href={`/assessments/${round.id}`}><FolderOpen size={16} />Hồ sơ kỳ (phân công khoa, phiếu khoa, báo cáo)</Link> : null}
        <Link className="tw-btn" href="/assessments">Danh sách đợt tự đánh giá</Link>
        {perms.canManage ? <Link className="tw-btn" href="/assessments/catalog">Quản lý bộ tiêu chí</Link> : null}
      </div>
      {perms.canManage && publishedVersion ? <div className="tw-join" style={{ margin: 0 }}>
        <label htmlFor="sw-rt">Mở kỳ mới:</label>
        <input id="sw-rt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên kỳ đánh giá" />
        <VnDateInput aria-label="Ngày đánh giá" value={date} onChange={(e) => setDate(e.target.value)} style={{ flex: "0 0 170px" }} />
        <button className="tw-btn pri" disabled={busy || !title.trim() || !date} onClick={() => void openRound()}><Plus size={16} />{busy ? "Đang mở kỳ…" : "Mở kỳ"}</button>
      </div> : null}
      {msg ? <div className="tw-note err">{msg}</div> : null}
    </div>
  </section>;
}
