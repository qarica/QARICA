"use client";
// Không gian đánh giá TCCS 01:2026/BYT nằm trong khung QARICA (menu chính, thanh trên, style UMC): thanh tab chức năng + lọc Phần, chọn kỳ / nhập mã kỳ,
// Đánh giá tiêu chí (tổng quan + bảng 112 TC), màn chấm từng nhóm, Ma trận nguy cơ 5.3, Xếp mức 5.4, Quy tắc & Hướng dẫn.
// Lưu và gửi dùng đúng API chấm hiện có (/api/assessments/[id]/criteria); xếp mức dùng chung bộ máy leveled-ranking.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { VnDateInput } from "@/components/vn-date-input";
import { ArrowLeft, Download, FolderOpen, History, RefreshCw, Users, Award, BookOpen, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleMinus, CircleX, ClipboardCheck, Clock, FileText, KeyRound, Maximize2, Minimize2, Plus, Save, Search, Send, ShieldCheck, SlidersHorizontal, Settings2, TriangleAlert, X, CheckCheck, Info, ArrowRight } from "lucide-react";
import { riskLevel, type Consequence, type Frequency, type RiskLevel } from "@/lib/leveled-ranking";
import {
  CONSEQ_LABEL, CONSEQ_SHORT, FREQ_LABEL, FREQ_SHORT, LEVEL_NAME, RISK_NAME, SENT_STATUS, STD_STATUS_LABEL, TCCS_CONSEQS, TCCS_FREQS,
  chapterInfo, chaptersOf, groupName, groupOf, groupsOf, isRuleDeviation, itemResult, num, partsOf, pct1, rateOf, riskOf, standardsOf, summarize, tierRows,
  splitNote, joinNote, type TccsItem, type TccsStandard, type StdStatus,
  TCCS_DEFAULT_NOT_APPLICABLE, roundLabelOf, vnDate, unpackTccsItems, withDetail, itemKey, type TccsStdMeta, type TccsPackedRow, type TccsItemDetail, type TccsDeptList,
} from "@/lib/tccs-workspace";
import { DEFAULT_THRESHOLDS, TIER_LABEL } from "@/lib/leveled-ranking";

export type TccsView = "tieu-chi" | "nguy-co" | "xep-muc" | "quy-tac" | "quan-ly";
type RoundOpt = { id: string; code: string; title: string; date: string | null; status: string; cancelled: boolean };
type RoundInfo = { id: string; code: string; title: string; date: string | null; workflowStatus: string; cancelled: boolean; evidence: number; scopeNote: string | null };
type Dept = { id: string; name: string };

const STATUS_VI: Record<string, string> = { DRAFT: "Đang chuẩn bị", IN_PROGRESS: "Đang chấm", REVIEWING: "Đang rà soát", FINALIZED: "Đã chốt", CANCELLED: "Đã hủy" };
const roundLabel = (r: { title: string; date: string | null; code: string; cancelled?: boolean }) => roundLabelOf(r);
const lvClass = (l: number) => (l === 2 ? "l2" : l === 3 ? "l3" : "");
const stdPill = (s: StdStatus) => (s === "DONE" ? "ok" : s === "HAS_FAIL" ? "bad" : s === "IN_PROGRESS" ? "run" : "");

export function TccsWorkspace(props: {
  hospital: string; userName: string; userTitle: string;
  perms: { canAssess: boolean; canManage: boolean; canReview: boolean };
  rounds: RoundOpt[]; round: RoundInfo | null; items: TccsPackedRow[]; stdMeta?: TccsStdMeta; depts?: TccsDeptList;
  initialView: TccsView; initialStd: string; initialPart: string; publishedVersion: string | null;
  departments?: Dept[];
  otherSets?: { code: string; label: string; href: string; rounds: number }[];
}) {
  const router = useRouter();
  const { round, perms } = props;
  const fullItems = useMemo(() => unpackTccsItems(props.items, props.stdMeta, props.depts), [props.items, props.stdMeta, props.depts]);
  // Tên tiêu chí, ghi chú, gợi ý không gửi kèm khi mở trang; tải theo nhóm khi bấm Chấm điểm và giữ lại qua các lần làm mới trang.
  const details = useRef<Record<string, TccsItemDetail>>({});
  const loading = useRef<Set<string>>(new Set());
  const [items, setItems] = useState<TccsItem[]>(() => fullItems);
  useEffect(() => { setItems(fullItems.map((i) => withDetail(i, details.current[itemKey(i)]))); setDirty(new Set()); }, [fullItems]);
  const [detailErr, setDetailErr] = useState("");
  const loadDetails = useCallback(async (keys: string[]) => {
    const need = keys.filter((x) => !details.current[x] && !loading.current.has(x));
    if (!need.length || !round) return;
    need.forEach((x) => loading.current.add(x));
    try {
      const r = await fetch(`/api/assessments/${round.id}/details`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keys: need }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.items) throw new Error(j.error || "Không tải được nội dung tiêu chí.");
      // Chỉ nhận chi tiết có mã CSDL do máy chủ đối chiếu trong đúng kỳ; khóa nào không đối chiếu được thì để chưa tải (không cho lưu) và báo.
      const got = need.filter((x) => j.items[x]?.id);
      for (const x of got) details.current[x] = j.items[x];
      // Tiêu chí đang sửa dở giữ nguyên nội dung người dùng đã gõ.
      setItems((cur) => cur.map((i) => (got.includes(itemKey(i)) && !i.detail ? withDetail(i, details.current[itemKey(i)]) : i)));
      const miss = need.filter((x) => !j.items[x]?.id);
      setDetailErr(miss.length ? `Không tìm thấy ${miss.length} tiêu chí trong kỳ (${miss.slice(0, 3).join(", ")}${miss.length > 3 ? "…" : ""}). Tải lại trang rồi thử lại.` : "");
    } catch (e) {
      setDetailErr(e instanceof Error ? e.message : "Không tải được nội dung tiêu chí.");
    } finally { need.forEach((x) => loading.current.delete(x)); }
  }, [round]);
  // Ghi chú người dùng sửa cũng cập nhật bản đã tải, để làm mới trang sau khi lưu không đưa lại ghi chú cũ.
  const keepComment = useCallback((id: string, comment: string) => { const d = details.current[id]; if (d) details.current[id] = { ...d, comment }; }, []);
  const [view, setView] = useState<TccsView>(props.initialView);
  const [std, setStd] = useState(props.initialStd);
  const [part, setPart] = useState(props.initialPart);
  const [joinOpen, setJoinOpen] = useState(false);
  const [openRound, setOpenRound] = useState(false);
  const [dirty, setDirty] = useState<Set<string>>(new Set());

  // Giữ trạng thái màn hình trên địa chỉ để tải lại / chia sẻ đúng chỗ.
  useEffect(() => {
    const q = new URLSearchParams();
    if (view !== "tieu-chi") q.set("view", view);
    if (std) q.set("tc", std);
    if (part) q.set("phan", part);
    const s = q.toString();
    // Mở từ menu (/tccs) thì trang hiện thẳng kỳ đang chạy, không chuyển hướng thêm một lượt; đổi địa chỉ sang /tccs/<kỳ> cho đúng khi tải lại / chia sẻ.
    const path = window.location.pathname === "/tccs" && round ? `/tccs/${round.id}` : window.location.pathname;
    window.history.replaceState(null, "", `${path}${s ? `?${s}` : ""}`);
  }, [view, std, part, round]);
  useEffect(() => {
    if (!dirty.size) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const stds = useMemo(() => standardsOf(items), [items]);
  const groups = useMemo(() => groupsOf(stds), [stds]);
  const sum = useMemo(() => summarize(items, stds, groups), [items, stds, groups]);
  const parts = useMemo(() => partsOf(stds), [stds]);
  const editable = !!round && !round.cancelled && round.workflowStatus === "IN_PROGRESS" && perms.canAssess;

  const go = (v: TccsView) => { setView(v); setStd(""); window.scrollTo({ top: 0 }); };
  const openStd = (code: string) => { setStd(code); window.scrollTo({ top: 0 }); };
  const nextPending = () => stds.find((s) => s.all.pending > 0)?.code || stds[0]?.code || "";

  const myDone = sum.all.pass + sum.all.fail + sum.all.na;

  const sets = props.otherSets ?? [];
  const onPick = (v: string) => {
    if (v.startsWith("set:")) { router.push(v.slice(4)); return; }
    if (dirty.size && !confirm("Còn tiêu chí chưa lưu. Chuyển kỳ sẽ bỏ các thay đổi này?")) return;
    router.push(`/tccs/${v}`);
  };
  const tabs: { v: TccsView; label: string; icon: React.ReactNode; badge?: string }[] = [
    { v: "tieu-chi", label: "Tiêu chí", icon: <ClipboardCheck size={16} />, badge: num(sum.standards || 112) },
    { v: "nguy-co", label: "Nguy cơ 5.3", icon: <TriangleAlert size={16} /> },
    { v: "xep-muc", label: "Xếp mức 5.4", icon: <Award size={16} /> },
    { v: "quy-tac", label: "Quy tắc", icon: <BookOpen size={16} /> },
    { v: "quan-ly" as TccsView, label: perms.canManage ? "Quản lý kỳ" : "Kỳ đánh giá", icon: <Settings2 size={16} /> },
  ];

  // Anh chọn 25/12 ("Làm cả 6"): đầu trang chỉ còn một hàng nút chọn bộ tiêu chí + nút chấm; bỏ khung, dòng mô tả, ô Bộ/Kỳ,
  // menu Thao tác kỳ và ô lọc Phần. Đổi kỳ, nhập mã kỳ, mở kỳ mới và các liên kết gom vào tab "Kỳ đánh giá".
  // Tiêu đề trang (lên thanh trên) là tên menu "Đánh giá & Kiểm tra", khớp thanh bên.
  return <div className="tw tw-a">
    <h1 className="tw-sr-title">Đánh giá &amp; Kiểm tra</h1>
    <div className="tw-setbar">
      <div className="tw-sets" role="group" aria-label="Bộ tiêu chí">
        <Link href="/tccs" className="tw-set on" aria-current="page">TCCS 01:2026</Link>
        {sets.map((o) => <Link key={o.code} href={o.href} className="tw-set" onClick={(e) => { if (dirty.size && !confirm("Còn tiêu chí chưa lưu. Chuyển bộ sẽ bỏ các thay đổi này?")) e.preventDefault(); }}>{o.label}</Link>)}
      </div>
      {round ? <span className="tw-setbar-round" title={roundLabel(round)}>Kỳ: {roundLabel(round)}{round.cancelled || round.workflowStatus !== "IN_PROGRESS" ? <span className="tw-pill warn">{round.cancelled ? "Kỳ đã hủy" : STATUS_VI[round.workflowStatus] || round.workflowStatus}</span> : null}</span> : null}
      {round ? <button className="tw-btn pri" onClick={() => openStd(nextPending())} disabled={!stds.length}><ClipboardCheck size={16} />{editable ? "Tiếp tục chấm" : "Xem phiếu chấm"}</button> : null}
    </div>
    <nav className="tw-tabs2" aria-label="Chức năng đánh giá">
      <div className="tw-tabs2-list">
        {tabs.map((t) => <button key={t.v} className={view === t.v && !std ? "on" : ""} aria-current={view === t.v && !std ? "page" : undefined} onClick={() => go(t.v)}>{t.icon}{t.label}{t.badge ? <em>{t.badge}</em> : null}</button>)}
      </div>
    </nav>

    <main className="tw-main">
      {joinOpen ? <JoinBar rounds={props.rounds} onClose={() => setJoinOpen(false)} onGo={(id) => router.push(`/tccs/${id}`)} /> : null}
      {openRound && props.publishedVersion ? <OpenRoundBar versionId={props.publishedVersion} onClose={() => setOpenRound(false)} onDone={(id) => router.push(`/tccs/${id}`)} /> : null}

      {!round && view === "quan-ly" ? <div className="tw-body"><RoundPanel round={null} rounds={props.rounds} perms={perms} publishedVersion={props.publishedVersion} onPick={onPick} onJoin={() => { setJoinOpen(true); setOpenRound(false); }} onOpenNew={() => { setOpenRound(true); setJoinOpen(false); }} /></div>
      : !round ? <div className="tw-body"><div className="tw-card tw-empty">
        <ClipboardCheck size={40} color="#1a8ce8" />
        <b>Chưa có kỳ đánh giá TCCS 01:2026 nào đang mở</b>
        {perms.canManage ? <p>Vào tab <strong>Quản lý kỳ → Mở kỳ mới</strong>: chỉ cần tên kỳ và ngày, phần mềm tự đưa đủ 112 tiêu chuẩn và phân công khoa đang có.</p> : <p>Phòng Quản lý chất lượng mở kỳ rồi gửi mã kỳ. Vào tab <strong>Kỳ đánh giá → Nhập mã kỳ</strong> để vào đúng kỳ.</p>}
      </div></div> : std ? <ScoringView key={std} canCapa={perms.canManage} round={round} items={items} setItems={setItems} loadDetails={loadDetails} detailErr={detailErr} keepComment={keepComment} stds={stds} std={std} setStd={openStd} editable={editable} dirty={dirty} setDirty={setDirty} onBack={() => setStd("")} router={router} />
      : <>
        <div className="tw-body">
          {round.scopeNote ? <div className="tw-note">{round.scopeNote}</div> : null}
          {round.cancelled ? <div className="tw-note warn">Kỳ này đã hủy nên chỉ xem lại, không chấm được.</div>
            : round.workflowStatus === "DRAFT" && view !== "quan-ly" ? <div className="tw-note warn">Kỳ đang ở bước chuẩn bị nên chưa chấm được. {perms.canManage ? <button className="tw-btn pri" style={{ marginLeft: 8 }} onClick={() => go("quan-ly")}>Mở chấm ở Quản lý kỳ</button> : "Phòng Quản lý chất lượng sẽ mở chấm."}</div>
            : round.workflowStatus !== "IN_PROGRESS" ? <div className="tw-note">Kỳ {STATUS_VI[round.workflowStatus]?.toLowerCase() || round.workflowStatus}: kết quả chỉ xem, không sửa.</div>
            : !perms.canAssess ? <div className="tw-note">Tài khoản của bạn chỉ xem kết quả. Theo quy định hiện hành, phòng Quản lý chất lượng nhập kết quả chấm.</div> : null}
          {view === "tieu-chi" ? <CriteriaView sum={sum} stds={stds} groups={groups} part={part} setPart={setPart} openStd={openStd} go={go} items={items} editable={editable} />
            : view === "nguy-co" ? <RiskView loadDetails={loadDetails} items={items} stds={stds} sum={sum} part={part} openStd={openStd} />
            : view === "xep-muc" ? <RankView sum={sum} stds={stds} part={part} onChapter={(no) => { setView("tieu-chi"); setChapterJump(no); }} />
            : view === "quan-ly" ? <>
              <RoundPanel round={round} rounds={props.rounds} perms={perms} publishedVersion={props.publishedVersion} onPick={onPick} onJoin={() => { setJoinOpen(true); setOpenRound(false); }} onOpenNew={() => { setOpenRound(true); setJoinOpen(false); }} />
              {perms.canManage ? <ManageView round={round} rounds={props.rounds} stds={stds} items={items} departments={props.departments ?? []} router={router} /> : null}
            </>
            : <RulesView />}
        </div>
      </>}
    </main>
  </div>;
}

// Bấm thẻ chương ở màn Xếp mức → về bảng tiêu chuẩn đúng tab chương.
let chapterJumpValue: number | null = null;
function setChapterJump(no: number) { chapterJumpValue = no; }

/** Tab "Kỳ đánh giá" / "Quản lý kỳ": đổi kỳ (kỳ đã hủy ẩn mặc định, dữ liệu giữ nguyên), nhập mã kỳ, mở kỳ mới, hồ sơ kỳ và các liên kết
 *  trước đây nằm trong menu "Thao tác kỳ" ở đầu trang. */
function RoundPanel({ round, rounds, perms, publishedVersion, onPick, onJoin, onOpenNew }: { round: RoundInfo | null; rounds: RoundOpt[]; perms: { canAssess: boolean; canManage: boolean; canReview: boolean }; publishedVersion: string | null; onPick: (v: string) => void; onJoin: () => void; onOpenNew: () => void }) {
  const [showCancelled, setShowCancelled] = useState(false);
  const shown = rounds.filter((r) => showCancelled || !r.cancelled || r.id === round?.id);
  const hidden = rounds.filter((r) => r.cancelled && r.id !== round?.id).length;
  return <section className="tw-card tw-roundpanel">
    <div className="tw-card-hd up"><Clock size={18} color="#1a8ce8" />Kỳ đánh giá TCCS 01:2026</div>
    <div className="tw-card-bd" style={{ display: "grid", gap: 12 }}>
      <div className="tw-row" style={{ gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <label className="tw-pick"><span>Kỳ đang chấm</span>
          <select aria-label="Kỳ đánh giá" value={round?.id ?? ""} onChange={(e) => onPick(e.target.value)}>
            {!round ? <option value="">Chọn kỳ đánh giá</option> : null}
            {shown.map((r) => <option key={r.id} value={r.id}>{roundLabel(r)}</option>)}
          </select>
        </label>
        {hidden ? <label className="tw-mute" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />Hiện {hidden} kỳ đã hủy</label> : null}
      </div>
      <div className="tw-links">
        <button className="tw-btn" onClick={onJoin}><KeyRound size={16} />Nhập mã kỳ</button>
        {perms.canManage && publishedVersion ? <button className="tw-btn" onClick={onOpenNew}><Plus size={16} />Mở kỳ mới</button> : null}
        {round && (perms.canManage || perms.canReview) ? <a className="tw-btn" href={`/assessments/${round.id}`}><FolderOpen size={16} />Hồ sơ kỳ</a> : null}
        {perms.canManage ? <Link className="tw-btn" href="/assessments/catalog"><Settings2 size={16} />Quản lý bộ tiêu chí</Link> : null}
      </div>
      <div className="tw-links">
        <Link className="tw-btn" href="/assessments"><FileText size={16} />Tự đánh giá (các bộ khác)</Link>
        <Link className="tw-btn" href="/external-assessments"><Users size={16} />Đoàn ngoài</Link>
        <Link className="tw-btn" href="/audits"><ShieldCheck size={16} />Đánh giá nội bộ / Truy vết</Link>
      </div>
    </div>
  </section>;
}

function JoinBar({ rounds, onClose, onGo }: { rounds: RoundOpt[]; onClose: () => void; onGo: (id: string) => void }) {
  const [code, setCode] = useState(""); const [msg, setMsg] = useState("");
  const submit = () => {
    const c = code.trim().toUpperCase(); if (!c) return;
    const hit = rounds.find((r) => r.code.toUpperCase() === c || r.id === code.trim());
    if (!hit) { setMsg("Không tìm thấy kỳ TCCS có mã này. Kiểm tra lại mã do phòng Quản lý chất lượng gửi."); return; }
    onGo(hit.id);
  };
  return <div className="tw-join">
    <label htmlFor="tw-code">Nhập mã kỳ đánh giá từ Admin:</label>
    <input id="tw-code" placeholder="VD: ASSESSMENT-2026-0010" value={code} onChange={(e) => { setCode(e.target.value); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
    <button className="tw-btn pri" disabled={!code.trim()} onClick={submit}>Tham gia kỳ</button>
    <button className="lnk" onClick={onClose}>Đóng</button>
    {msg ? <span className="msg">{msg}</span> : null}
  </div>;
}

/** Áp phạm vi mặc định (nhóm Không áp dụng theo quy định của bệnh viện) cho một kỳ còn ở bước chuẩn bị. */
async function applyDefaultScope(recordId: string): Promise<string | null> {
  const standards = TCCS_DEFAULT_NOT_APPLICABLE.map((r) => ({ prefix: r.prefix, applicable: false, reason: r.reason }));
  if (!standards.length) return null;
  const res = await fetch(`/api/assessments/${recordId}/applicability`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ standards, reason: "Phạm vi mặc định khi mở kỳ" }) });
  if (res.ok) return null;
  const j = await res.json().catch(() => ({}));
  return j.error || "Không đặt được phạm vi mặc định.";
}

/** Mở chấm (Bắt đầu) một kỳ đang chuẩn bị; trả về lỗi dễ hiểu nếu chưa mở được. */
async function startRound(recordId: string): Promise<string | null> {
  const st = await fetch(`/api/assessments/${recordId}/workflow`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "START" }) });
  if (st.ok) return null;
  const e = await st.json().catch(() => ({}));
  return e.error || "Không mở chấm được.";
}

function OpenRoundBar({ versionId, onClose, onDone }: { versionId: string; onClose: () => void; onDone: (id: string) => void }) {
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [title, setTitle] = useState(`Đánh giá chất lượng BV`); const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [created, setCreated] = useState<{ id: string; code: string } | null>(null);
  async function submit() {
    if (!title.trim() || !date) return;
    setBusy(true); setMsg("");
    try {
      const vd = vnDate(date);
      const t = title.trim();
      const res = await fetch("/api/domain-records", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ record_type: "ASSESSMENT", title: t.includes(vd) || t.includes(date) ? t : `${t} — ${vd}`, work_year: Number(date.slice(0, 4)), fields: { criteria_version_id: versionId, round_type: "PERIODIC", start_date: date } }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.record_id) throw new Error(j.error || "Không mở được kỳ đánh giá.");
      setCreated({ id: j.record_id, code: j.record_code || "" });
      // Khoa phụ trách theo danh mục, phạm vi mặc định (vd 8.6 Không áp dụng), rồi mở chấm ngay.
      await fetch(`/api/assessments/${j.record_id}/sync-departments`, { method: "POST" }).catch(() => null);
      const scopeErr = await applyDefaultScope(j.record_id);
      const startErr = await startRound(j.record_id);
      if (scopeErr || startErr) { setMsg(`Đã tạo kỳ ${j.record_code || ""} nhưng chưa mở chấm được: ${startErr || scopeErr}. Bấm "Vào kỳ vừa tạo" rồi xử lý ở Quản lý kỳ đánh giá.`); return; }
      onDone(j.record_id);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Không mở được kỳ đánh giá."); } finally { setBusy(false); }
  }
  return <div className="tw-join">
    <label htmlFor="tw-rt">Mở kỳ đánh giá mới:</label>
    <input id="tw-rt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên kỳ đánh giá" disabled={!!created} />
    <VnDateInput aria-label="Ngày đánh giá" value={date} onChange={(e) => setDate(e.target.value)} style={{ flex: "0 0 170px" }} />
    {created ? <button className="tw-btn pri" onClick={() => onDone(created.id)}>Vào kỳ vừa tạo</button>
      : <button className="tw-btn pri" disabled={busy || !title.trim() || !date} onClick={() => void submit()}>{busy ? "Đang mở kỳ…" : "Mở kỳ"}</button>}
    <button className="lnk" onClick={onClose}>Đóng</button>
    <span className="tw-mute">Bộ TCCS 01:2026, đủ 112 tiêu chuẩn, khoa phụ trách theo danh mục, nhóm 8.6 Không áp dụng.</span>
    {msg ? <span className="msg">{msg}</span> : null}
  </div>;
}

// ---------- Đánh giá tiêu chí: tổng quan + bảng tiêu chuẩn ----------
function KpiRow({ sum, items }: { sum: ReturnType<typeof summarize>; items: TccsItem[] }) {
  const prog = sum.all.total ? (sum.all.pass + sum.all.fail + sum.all.na) / sum.all.total : 0;
  const passRate = rateOf(sum.all.pass, sum.all);
  const sentItems = items.filter((i) => SENT_STATUS.has(i.status)).length;
  // Anh chọn 25/12: bốn thẻ tóm tắt thu thành một dải nhỏ một hàng, để danh sách tiêu chuẩn hiện ngay bên dưới.
  return <div className="tw-strip" aria-label="Tóm tắt kỳ đánh giá">
    <div className="tw-strip-i"><Award size={16} color={sum.started ? "#0f9d58" : "#9fb3c8"} /><span>Xếp mức</span><b>{sum.started ? `${TIER_LABEL[sum.rank.tier]}${sum.rank.provisional ? " (tạm tính)" : ""}` : "Chưa chấm"}</b><em>{pct1(passRate)} đạt</em></div>
    <div className="tw-strip-i"><Clock size={16} /><span>Tiến độ</span><b>{num(sum.all.pass + sum.all.fail + sum.all.na)}/{num(sum.all.total)}</b><em>{pct1(prog)} · {num(sum.standardsDone)}/{num(sum.standards)} TC xong</em></div>
    <div className="tw-strip-i"><SlidersHorizontal size={16} /><span>Mức 1/2/3</span><b>{([1, 2, 3] as const).map((l) => pct1(rateOf(sum.lv[l].pass, sum.lv[l]))).join(" · ")}</b></div>
    <div className="tw-strip-i"><FileText size={16} /><span>Đã gửi</span><b>{num(sum.groupsSent)}/{num(sum.groups)} nhóm</b><em>Đạt <b className="tw-g">{num(sum.all.pass)}</b> · K.Đạt <b className="tw-r">{num(sum.all.fail)}</b> · {num(sentItems)} tiêu chí · {num(sum.notes)} ghi chú</em></div>
  </div>;
}

function TierCard({ sum, onDetail }: { sum: ReturnType<typeof summarize>; onDetail: () => void }) {
  return <section className="tw-card"><div className="tw-card-hd up"><CircleCheck size={18} color="#1a8ce8" />Xếp mức chất lượng (Mục 5.4)<button className="r" onClick={onDetail}>Chi tiết</button></div>
    <div className="tw-card-bd" style={{ paddingTop: 0 }}>
      {tierRows(sum).map((t) => { const p = rateOf(t.t.pass, t.t), f = rateOf(t.t.fail, t.t); const done = t.t.pass + t.t.fail; return <div className="tw-tier" key={t.key}>
        <div><b><span className={`dot${t.ok ? " ok" : ""}`} />{t.name}: {pct1(p)} Đạt</b><small>{t.key === "EXCELLENT" ? `Yêu cầu 100% Mức 1+2 (${pct1(rateOf(sum.lv12.pass, sum.lv12))}) & ≥${Math.round(DEFAULT_THRESHOLDS.excellentL3Pass * 100)}% Mức 3` : `${t.short} • K.Đạt hiện tại: ${pct1(f)} (≤${Math.round(DEFAULT_THRESHOLDS.maxFail * 100)}%)`}</small></div>
        <span className={`tw-badge${t.ok ? " ok" : done ? "" : ""}`}>{t.ok ? "ĐẠT" : "CHƯA ĐẠT"}</span>
      </div>; })}
    </div></section>;
}

function MiniMatrix({ cells, title, footer, onMore, onCell, sel }: { cells: Record<string, number>; title: string; footer?: React.ReactNode; onMore?: () => void; onCell?: (k: string) => void; sel?: string }) {
  return <section className="tw-card"><div className="tw-card-hd up"><TriangleAlert size={18} color="#e08600" />{title}{onMore ? <button className="r" onClick={onMore}>Mở rộng</button> : null}</div>
    <div className="tw-card-bd">
      <div className="tw-mx">
        <span /><span /><div className="top">HẬU QUẢ</div>
        <span /><span />{TCCS_CONSEQS.map((c) => <div className="cl" key={c}>{CONSEQ_SHORT[c]}</div>)}
        {TCCS_FREQS.map((f, fi) => <Row key={f} f={f} first={fi === 0} cells={cells} onCell={onCell} sel={sel} />)}
      </div>
      {footer}
    </div></section>;
}
function Row({ f, first, cells, onCell, sel, big }: { f: Frequency; first: boolean; cells: Record<string, number>; onCell?: (k: string) => void; sel?: string; big?: boolean }) {
  return <>
    {first ? <div className="ax">TẦN SUẤT</div> : null}
    <div className="rl" title={FREQ_LABEL[f]}>{big ? FREQ_SHORT[f] : FREQ_SHORT[f]}</div>
    {TCCS_CONSEQS.map((c) => { const k = `${f}|${c}`; const n = cells[k] ?? 0; const lv = riskLevel(f, c); return <button key={c} type="button" className={`tw-cell ${lv}${sel === k ? " sel" : ""}`} title={`${FREQ_LABEL[f]} × ${CONSEQ_LABEL[c]}: ${RISK_NAME[lv]}`} onClick={onCell ? () => onCell(k) : undefined} style={onCell ? undefined : { cursor: "default" }}>{big ? (n ? <b>{RISK_NAME[lv]} · {n}</b> : RISK_NAME[lv]) : (n ? <b>{n}</b> : "")}</button>; })}
  </>;
}

function warningsOf(items: TccsItem[], stds: TccsStandard[]) {
  const out: { tone: "bad" | "warn" | "run"; text: string; std?: string }[] = [];
  const high = items.filter((i) => itemResult(i) === "FAIL" && (riskOf(i) === "HIGH" || riskOf(i) === "VERY_HIGH"));
  const noRisk = items.filter((i) => itemResult(i) === "FAIL" && !riskOf(i));
  const dev = items.filter(isRuleDeviation);
  if (high.length) out.push({ tone: "bad", text: `${num(high.length)} tiêu chí Không đạt có nguy cơ Cao / Rất cao: cần kế hoạch khắc phục ưu tiên (Mục 5.2.2).`, std: high[0].standardCode });
  if (dev.length) out.push({ tone: "warn", text: `${num(dev.length)} tiêu chí chấm Đạt nhưng tỷ lệ mẫu đạt dưới 80% (lệch quy tắc Mục 5.2).`, std: dev[0].standardCode });
  if (noRisk.length) out.push({ tone: "warn", text: `${num(noRisk.length)} tiêu chí Không đạt chưa đánh giá tần suất và hậu quả.`, std: noRisk[0].standardCode });
  const failStd = stds.filter((s) => s.status === "HAS_FAIL").length;
  if (failStd) out.push({ tone: "run", text: `${num(failStd)} tiêu chuẩn có tiêu chí Không đạt.` });
  return out;
}

// Tên chương ghi ngắn trên tab (anh chọn 25/12); di chuột vào tab để thấy tên đầy đủ.
const CHAPTER_SHORT: Record<number, string> = { 1: "Người bệnh", 2: "Điều trị", 3: "Chuyên môn", 4: "Lãnh đạo & nhân lực", 5: "Thông tin", 6: "Chất lượng", 7: "Cơ sở vật chất", 8: "Đặc thù" };
function chapterShort(no: number, title: string) {
  const short = CHAPTER_SHORT[no] ?? title.replace(/^Chương\s+\d+:\s*/, "").split(/\s+/).slice(0, 3).join(" ");
  return `C${no} ${short}`;
}

function CriteriaView({ sum, stds, groups, part, setPart, openStd, go, items, editable }: { sum: ReturnType<typeof summarize>; stds: TccsStandard[]; groups: ReturnType<typeof groupsOf>; part: string; setPart: (p: string) => void; openStd: (c: string) => void; go: (v: TccsView) => void; items: TccsItem[]; editable: boolean }) {
  const inPart = part ? stds.filter((s) => s.partLetter === part) : stds;
  const chapters = useMemo(() => chaptersOf(inPart), [inPart]);
  const [ch, setCh] = useState<number | null>(() => { const v = chapterJumpValue; chapterJumpValue = null; return v; });
  useEffect(() => { if (ch != null && !chapters.some((c) => c.no === ch)) setCh(null); }, [chapters, ch]);
  const [q, setQ] = useState(""); const [st, setSt] = useState<"" | StdStatus>("");
  const list = inPart.filter((s) => (ch == null || s.chapterNo === ch) && (!st || s.status === st) && (!q.trim() || `${s.code} ${s.group} ${s.name}`.toLocaleLowerCase("vi").includes(q.trim().toLocaleLowerCase("vi"))));
  const base = inPart.filter((s) => ch == null || s.chapterNo === ch);
  const partName = part ? stds.find((s) => s.partLetter === part)?.part.replace(/^PH[ẦA]N\s+[A-Z]\.?\s*/i, "") : "";
  const warns = warningsOf(items, stds);
  void groups;
  return <>
    <KpiRow sum={sum} items={items} />
    <div className="tw-split">
      <section className="tw-card">
        {part ? <div className="tw-filter"><span>Đang lọc theo Phần {part}{partName ? `: ${partName.toLocaleLowerCase("vi").replace(/^./, (x) => x.toLocaleUpperCase("vi"))}` : ""}</span><button onClick={() => setPart("")}><X size={13} style={{ verticalAlign: -2 }} /> Bỏ lọc Phần</button></div> : null}
        <div className="tw-tabs" role="tablist">
          <button role="tab" className={ch == null ? "on" : ""} onClick={() => setCh(null)}>Tất cả<small>({inPart.length} TC)</small></button>
          {chapters.map((c) => <button role="tab" key={c.no} title={c.title} className={ch === c.no ? "on" : ""} onClick={() => setCh(c.no)}>{chapterShort(c.no, c.title)}<small>({c.standards} TC)</small></button>)}
        </div>
        <div className="tw-tools">
          <label className="tw-search"><Search size={18} /><input placeholder="Tìm theo mã (TC 1.1.1, nhóm 2.1...) hoặc tên tiêu chuẩn..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select aria-label="Trạng thái" value={st} onChange={(e) => setSt(e.target.value as any)}>
            <option value="">Trạng thái: Tất cả ({base.length})</option>
            {(["PENDING", "IN_PROGRESS", "DONE", "HAS_FAIL"] as StdStatus[]).map((k) => <option key={k} value={k}>{STD_STATUS_LABEL[k]} ({base.filter((s) => s.status === k).length})</option>)}
          </select>
        </div>
        <div><table className="tw-tbl tw-std" data-ui-keep="" data-no-stt=""><thead><tr><th className="c-code">Mã TC</th><th>Tên tiêu chuẩn (TCCS 01:2026/BYT)</th><th className="c-n">Số tiêu chí</th><th className="c-ok">Đạt / K.Đạt</th><th className="c-lv">Đánh giá Mức (5.1)</th><th className="mc">Minh chứng</th><th className="c-st">Trạng thái</th><th className="act">Thao tác</th></tr></thead>
          <tbody>{list.map((s) => <tr key={s.code}>
            <td className="code"><b>TC {s.code}</b><small>{s.partLetter} • Nhóm {s.group}</small></td>
            <td className="name">{s.name}</td>
            <td>{s.all.total} tiêu chí</td>
            <td><b className="tw-g">{s.all.pass} Đạt</b>{s.all.fail ? <><br /><b className="tw-r">{s.all.fail} K.Đạt</b></> : null}<br /><span className="tw-mute">{s.all.pending} Chưa chấm</span></td>
            <td className="lvls">{([1, 2, 3] as const).map((l) => <div key={l}>Mức {l}: <b>{s.lv[l].pass}/{s.lv[l].total - s.lv[l].na}</b></div>)}</td>
            <td className="mc">{s.notes ? <span className="tw-pill run">{s.notes} ghi chú</span> : <span className="tw-mute">—</span>}</td>
            <td><span className={`tw-pill ${stdPill(s.status)}`}>{STD_STATUS_LABEL[s.status]}</span>{s.applicable && s.sent === s.applicable ? <><br /><span className="tw-mute">Đã gửi</span></> : null}</td>
            <td className="act"><button className="tw-btn pri" onClick={() => openStd(s.code)}>{editable ? "Chấm điểm" : "Xem"}</button></td>
          </tr>)}</tbody></table>
          {!list.length ? <div className="tw-empty">Không có tiêu chuẩn nào khớp bộ lọc.</div> : null}
        </div>
      </section>
      <div className="tw-col">
        <TierCard sum={sum} onDetail={() => go("xep-muc")} />
        <MiniMatrix title="Ma trận đánh giá nguy cơ (Mục 5.3)" cells={sum.riskCells} onMore={() => go("nguy-co")}
          footer={<button className="tw-btn" style={{ width: "100%", marginTop: 14, justifyContent: "space-between" }} onClick={() => go("nguy-co")}><span><ShieldCheck size={16} style={{ verticalAlign: -3 }} /> {sum.veryHigh + sum.high ? `${num(sum.veryHigh + sum.high)} tiêu chí nguy cơ Cao / Rất cao` : "Chưa ghi nhận tiêu chí nguy cơ Cao / Rất cao"}</span><ArrowRight size={16} /></button>} />
        <section className="tw-card"><div className="tw-card-hd up"><TriangleAlert size={18} color="#d93244" />Cảnh báo &amp; nhiệm vụ cần xử lý</div>
          <div className="tw-card-bd" style={{ display: "grid", gap: 10 }}>
            {warns.length ? warns.map((w, k) => <button key={k} className="tw-tier" style={{ marginTop: 0, textAlign: "left", background: "#fff", width: "100%" }} onClick={w.std ? () => openStd(w.std!) : undefined}><span><span className={`dot${w.tone === "run" ? " ok" : ""}`} />{w.text}</span>{w.std ? <ChevronRight size={16} /> : null}</button>)
              : <div className="tw-tier" style={{ marginTop: 0 }}><span><span className="dot" style={{ background: "#1a8ce8" }} />{sum.started ? "Chưa có cảnh báo nào trong phạm vi hiện tại." : "Chưa có tiêu chí nào được chấm trong phạm vi hiện tại — bấm \"Chấm điểm\" để bắt đầu"}</span></div>}
          </div></section>
      </div>
    </div>
  </>;
}

// ---------- Màn chấm điểm theo nhóm ----------
const RES_OPTS: { v: "PASS" | "FAIL" | "NA"; label: string; Icon: typeof CircleCheck }[] = [{ v: "PASS", label: "Đạt", Icon: CircleCheck }, { v: "FAIL", label: "Không đạt", Icon: CircleX }, { v: "NA", label: "K.AD", Icon: CircleMinus }];

function ScoringView({ round, items, setItems, loadDetails, detailErr, keepComment, stds, std, setStd, editable, dirty, setDirty, onBack, router, canCapa }: {
  canCapa: boolean; round: RoundInfo; items: TccsItem[]; setItems: React.Dispatch<React.SetStateAction<TccsItem[]>>;
  loadDetails: (ids: string[]) => Promise<void>; detailErr: string; keepComment: (id: string, comment: string) => void; stds: TccsStandard[]; std: string; setStd: (c: string) => void; editable: boolean;
  dirty: Set<string>; setDirty: React.Dispatch<React.SetStateAction<Set<string>>>; onBack: () => void; router: ReturnType<typeof useRouter>;
}) {
  const g = groupOf(std);
  const groupStds = stds.filter((s) => s.group === g);
  const cur = stds.find((s) => s.code === std);
  const idx = stds.findIndex((s) => s.code === std);
  const gi = groupStds.findIndex((s) => s.code === std);
  const groupItems = items.filter((i) => groupOf(i.standardCode) === g);
  const stdItems = items.filter((i) => i.standardCode === std);
  const [q, setQ] = useState(""); const [lv, setLv] = useState(""); const [res, setRes] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set(stdItems.filter((i) => i.leveled === "FAIL").map((i) => itemKey(i))));
  // Tên tiêu chí, ghi chú đã lưu, cách kiểm tra, minh chứng gợi ý: tải cho cả nhóm (Gửi kết quả gửi cả nhóm, cần đủ ghi chú).
  const groupMissing = groupItems.filter((i) => !i.detail).map((i) => itemKey(i));
  const missingKey = groupMissing.join(",");
  useEffect(() => { if (missingKey) void loadDetails(missingKey.split(",")); }, [missingKey, loadDetails]);
  const stdReady = stdItems.every((i) => i.detail);
  const groupReady = groupMissing.length === 0;
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const shown = stdItems.filter((i) => (!lv || String(i.level) === lv) && (!res || (res === "PENDING" ? !itemResult(i) : itemResult(i) === res)) && (!q.trim() || `${i.code} ${i.name}`.toLocaleLowerCase("vi").includes(q.trim().toLocaleLowerCase("vi"))));

  const patch = useCallback((id: string, p: Partial<TccsItem>) => {
    if (p.comment !== undefined) { keepComment(id, p.comment); p = { ...p, hasNote: !!p.comment.trim() }; }
    setItems((cur) => cur.map((i) => (itemKey(i) === id ? { ...i, ...p } : i)));
    setDirty((d) => new Set(d).add(id));
  }, [setItems, setDirty, keepComment]);
  // Cập nhật CAPA vừa tạo: không tính là thay đổi chưa lưu.
  const onCapa = useCallback((id: string, p: Partial<TccsItem>) => setItems((cur) => cur.map((i) => (itemKey(i) === id ? { ...i, ...p } : i))), [setItems]);
  const setResult = (i: TccsItem, v: "PASS" | "FAIL" | "NA") => {
    patch(itemKey(i), { leveled: i.leveled === v ? "" : v, ...(v !== "FAIL" ? { riskFreq: "", riskConseq: "" } : {}) });
    if (v === "FAIL") setOpen((o) => new Set(o).add(itemKey(i)));
  };
  const quickPassL1 = () => { for (const i of stdItems) if (i.level === 1 && i.applicable && !i.leveled) patch(itemKey(i), { leveled: "PASS" }); };

  async function persist(action: "SAVE_DRAFT" | "SUBMIT") {
    const scope = action === "SUBMIT" ? groupItems.filter((i) => i.applicable && i.leveled) : groupItems.filter((i) => dirty.has(itemKey(i)) && i.applicable && i.leveled);
    if (!scope.length) { setMsg({ tone: "err", text: action === "SUBMIT" ? "Nhóm này chưa có tiêu chí nào được chấm để gửi." : "Không có thay đổi nào cần lưu." }); return; }
    // Không lưu khi chưa tải xong ghi chú đã có, để không ghi đè ghi chú bằng ô trống.
    if (scope.some((i) => !i.detail || !i.id)) { setMsg({ tone: "err", text: "Đang tải nội dung tiêu chí của nhóm, anh/chị thử lại sau giây lát." }); void loadDetails(scope.map((i) => itemKey(i))); return; }
    const bad = scope.find((i) => i.samplePass != null && (i.sampleTotal == null || i.samplePass > i.sampleTotal));
    if (bad) { setMsg({ tone: "err", text: `${bad.code}: số mẫu đạt không được lớn hơn cỡ mẫu.` }); return; }
    setBusy(true); setMsg(null);
    let ok = 0; const errors: string[] = [];
    for (const i of scope) {
      try {
        const r = await fetch(`/api/assessments/${round.id}/criteria`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          action, criterion_id: i.id, leveled_result: i.leveled, sample_total: i.sampleTotal ?? null, sample_pass: i.samplePass ?? null,
          risk_frequency: i.leveled === "FAIL" ? i.riskFreq || null : null, risk_consequence: i.leveled === "FAIL" ? i.riskConseq || null : null, summary_comment: i.comment,
        }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không lưu được.");
        ok++;
        setItems((cur) => cur.map((x) => (itemKey(x) === itemKey(i) ? { ...x, status: j.status || x.status, leveled: (j.leveled_result || x.leveled) as TccsItem["leveled"], riskLevel: j.risk_level || x.riskLevel } : x)));
        setDirty((d) => { const n = new Set(d); n.delete(itemKey(i)); return n; });
      } catch (e) { errors.push(`${i.code}: ${e instanceof Error ? e.message : "lỗi"}`); }
    }
    setBusy(false);
    const pending = groupItems.filter((i) => i.applicable && !i.leveled).length;
    if (errors.length) setMsg({ tone: "err", text: `Đã ${action === "SUBMIT" ? "gửi" : "lưu"} ${ok}/${scope.length} tiêu chí. Lỗi: ${errors.slice(0, 3).join("; ")}${errors.length > 3 ? "…" : ""}` });
    else setMsg({ tone: "ok", text: action === "SUBMIT" ? `Đã gửi ${ok} tiêu chí của Nhóm ${g} về phòng Quản lý chất lượng.${pending ? ` Còn ${pending} tiêu chí chưa chấm.` : ""}` : `Đã lưu nháp ${ok} tiêu chí.` });
    router.refresh();
  }

  const gT = { pass: 0, fail: 0, na: 0, done: 0, total: groupItems.length };
  for (const i of groupItems) { const r = itemResult(i); if (r === "PASS") gT.pass++; else if (r === "FAIL") gT.fail++; else if (r === "NA") gT.na++; if (r) gT.done++; }
  const gRisk: Record<string, number> = {};
  for (const i of groupItems) if (itemResult(i) === "FAIL" && (TCCS_FREQS as string[]).includes(i.riskFreq) && (TCCS_CONSEQS as string[]).includes(i.riskConseq)) { const k = `${i.riskFreq}|${i.riskConseq}`; gRisk[k] = (gRisk[k] ?? 0) + 1; }
  const gHigh = groupItems.filter((i) => itemResult(i) === "FAIL" && (riskOf(i) === "HIGH" || riskOf(i) === "VERY_HIGH"));
  const gSent = groupItems.filter((i) => i.applicable).length > 0 && groupItems.filter((i) => i.applicable).every((i) => SENT_STATUS.has(i.status));
  const gDirty = groupItems.some((i) => dirty.has(itemKey(i)));
  const gApplicable = groupItems.filter((i) => i.applicable).length;
  const gSentN = groupItems.filter((i) => i.applicable && SENT_STATUS.has(i.status)).length;
  const lockReason = round.cancelled ? "Kỳ đã hủy" : round.workflowStatus === "DRAFT" ? "Kỳ chưa mở chấm: vào Quản lý kỳ đánh giá bấm Bắt đầu chấm" : round.workflowStatus !== "IN_PROGRESS" ? `Kỳ ${STATUS_VI[round.workflowStatus]?.toLowerCase() || ""}` : "Tài khoản chỉ có quyền xem";
  if (!cur) return <div className="tw-body"><div className="tw-card tw-empty">Không tìm thấy tiêu chuẩn {std}. <button className="tw-btn" onClick={onBack}>Về bảng tiêu chuẩn</button></div></div>;
  const allOpen = shown.length > 0 && shown.every((i) => open.has(itemKey(i)));

  return <div className="tw-body">
    <section className="tw-card tw-sc-hd">
      <div className="top">
        <div>
          <div className="tw-row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="tw-btn" onClick={() => { if (gDirty && !confirm("Còn thay đổi chưa lưu. Vẫn quay về bảng tiêu chuẩn?")) return; onBack(); }}><ArrowLeft size={16} />Bảng {stds.length} TC</button>
            <span className="tw-chip">{cur.partLetter} • Nhóm {g}</span>
            <span className={`tw-pill ${gSent ? "ok" : gSentN ? "run" : ""}`}>{gSent ? "Đã gửi" : gSentN ? `Đã gửi ${gSentN}/${gApplicable}` : "Chưa gửi"}</span>{gDirty ? <span className="tw-pill warn">Có thay đổi chưa lưu</span> : null}
          </div>
          <h2>{g}. {groupName(g)}</h2>
        </div>
        <div className="r">
          <button className="tw-btn" onClick={() => setOpen(allOpen ? new Set() : new Set(shown.map((i) => itemKey(i))))}>{allOpen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}{allOpen ? "Thu gọn hết" : "Mở hết"}</button>
          <button className="tw-btn" disabled={!editable || busy || !gDirty || !groupReady} title={editable ? undefined : lockReason} onClick={() => void persist("SAVE_DRAFT")}><Save size={16} />Lưu nháp</button>
          <button className="tw-btn pri" disabled={!editable || busy || !groupReady} title={editable ? (groupReady ? undefined : "Đang tải nội dung tiêu chí của nhóm") : lockReason} onClick={() => void persist("SUBMIT")}><Send size={16} />{busy ? "Đang gửi…" : "Gửi kết quả về Admin"}</button>
        </div>
      </div>
      <div className="tw-stabs">{groupStds.map((s) => { const d = s.all.pass + s.all.fail + s.all.na; return <button key={s.code} className={s.code === std ? "on" : ""} onClick={() => setStd(s.code)}>TC {s.code}<small>({d}/{s.all.total})</small></button>; })}</div>
    </section>
    {msg ? <div className={`tw-note ${msg.tone}`}>{msg.text}</div> : null}
    {!editable ? <div className="tw-note warn">Chưa lưu hoặc gửi được: {lockReason}.</div> : null}
    <div className="tw-split sc">
      <div className="tw-col" style={{ gap: 16 }}>
        <section className="tw-card tw-sc-std">
          <div className="top">
            <div><span className="tw-codechip">TC {cur.code}</span> <span className={`tw-pill ${stdPill(cur.status)}`}>{STD_STATUS_LABEL[cur.status]}</span><h3>{cur.name}</h3></div>
            <div className="tw-pager"><button aria-label="Tiêu chuẩn trước trong nhóm" disabled={gi <= 0} onClick={() => setStd(groupStds[gi - 1].code)}><ChevronLeft size={18} /></button><span>{gi + 1}/{groupStds.length}</span><button aria-label="Tiêu chuẩn sau trong nhóm" disabled={gi >= groupStds.length - 1} onClick={() => setStd(groupStds[gi + 1].code)}><ChevronRight size={18} /></button></div>
          </div>
          <div className="tw-tools" style={{ padding: 0 }}>
            <label className="tw-search"><Search size={18} /><input placeholder="Tìm nhanh tiêu chí trong tiêu chuẩn này..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select aria-label="Lọc theo Mức" value={lv} onChange={(e) => setLv(e.target.value)} style={{ minWidth: 150 }}><option value="">Tất cả Mức ({stdItems.length})</option>{[1, 2, 3].map((l) => <option key={l} value={l}>Mức {l} ({stdItems.filter((i) => i.level === l).length})</option>)}</select>
            <select aria-label="Lọc theo kết quả" value={res} onChange={(e) => setRes(e.target.value)} style={{ minWidth: 150 }}><option value="">Mọi kết quả</option><option value="PENDING">Chưa chấm</option><option value="PASS">Đạt</option><option value="FAIL">Không đạt</option><option value="NA">Không áp dụng</option></select>
            {editable ? <button className="tw-btn ok" disabled={!stdReady} onClick={quickPassL1}><CheckCheck size={16} />Đạt nhanh Mức 1</button> : null}
          </div>
        </section>
        {!stdReady ? <div className="tw-card tw-empty">{detailErr ? <>{detailErr} <button className="tw-btn" onClick={() => void loadDetails(stdItems.map((i) => itemKey(i)))}><RefreshCw size={15} />Tải lại</button></> : "Đang tải nội dung tiêu chí…"}</div>
        : shown.map((i) => <ItemCard key={itemKey(i)} i={i} open={open.has(itemKey(i))} toggle={() => setOpen((o) => { const n = new Set(o); if (n.has(itemKey(i))) n.delete(itemKey(i)); else n.add(itemKey(i)); return n; })} editable={editable && i.applicable} dirty={dirty.has(itemKey(i))} setResult={setResult} patch={patch} onCapa={onCapa} roundId={round.id} canCapa={canCapa} />)}
        {stdReady && !shown.length ? <div className="tw-card tw-empty">Không có tiêu chí nào khớp bộ lọc.</div> : null}
        <div className="tw-foot">
          <button className="tw-btn" disabled={idx <= 0} onClick={() => setStd(stds[idx - 1].code)}><ChevronLeft size={16} />Tiêu chuẩn trước</button>
          <button className="tw-btn pri" disabled={idx >= stds.length - 1} onClick={() => setStd(stds[idx + 1].code)}>Tiêu chuẩn tiếp theo<ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="tw-col">
        <section className="tw-card"><div className="tw-card-hd up">Tiến độ nhóm {g}</div><div className="tw-card-bd" style={{ display: "grid", gap: 12 }}>
          <div className="tw-row"><div className="tw-n grow">{gT.done}<small> / {gT.total}</small></div><b style={{ color: "#0f74d1" }}>{pct1(gT.total ? gT.done / gT.total : 0)}</b></div>
          <div className="tw-bar"><span style={{ width: `${gT.total ? Math.round(gT.done * 100 / gT.total) : 0}%` }} /></div>
          <div className="tw-prog3"><div style={{ background: "#e8f7ef", color: "#0f9d58" }}>Đạt<b>{gT.pass}</b></div><div style={{ background: "#fdecee", color: "#d93244" }}>K.Đạt<b>{gT.fail}</b></div><div style={{ background: "#f1f4f8", color: "#425a73" }}>K.AD<b>{gT.na}</b></div></div>
          <div style={{ borderTop: "1px solid #e2e9f2", paddingTop: 12 }} className="tw-dl"><b style={{ color: "#0f2742" }}>Chi tiết TC {cur.code}</b>{([1, 2, 3] as const).map((l) => <div key={l}><span>Mức {l} ({LEVEL_NAME[l]}):</span><b>{cur.lv[l].pass}/{cur.lv[l].total - cur.lv[l].na} Đạt</b></div>)}</div>
        </div></section>
        <MiniMatrix title={`Ma trận nguy cơ nhóm ${g}`} cells={gRisk} footer={<div className="tw-tier" style={{ marginTop: 14 }}><span><ShieldCheck size={16} style={{ verticalAlign: -3, marginRight: 6 }} />{gHigh.length ? `${gHigh.length} tiêu chí nguy cơ Cao / Rất cao: ${gHigh.slice(0, 4).map((x) => x.code).join(", ")}${gHigh.length > 4 ? "…" : ""}` : "Chưa ghi nhận tiêu chí nguy cơ Cao / Rất cao"}</span></div>} />
      </div>
    </div>
  </div>;
}

function ItemCard({ i, open, toggle, editable, dirty, setResult, patch, onCapa, roundId, canCapa }: { i: TccsItem; open: boolean; toggle: () => void; editable: boolean; dirty: boolean; setResult: (i: TccsItem, v: "PASS" | "FAIL" | "NA") => void; patch: (id: string, p: Partial<TccsItem>) => void; onCapa: (id: string, p: Partial<TccsItem>) => void; roundId: string; canCapa: boolean }) {
  const r = itemResult(i);
  const rk: RiskLevel | null = riskOf(i);
  const short = i.code.replace(/-0?(\d+)$/, (_, n) => `.${Number(n)}`);
  // Tạo CAPA cho tiêu chí Không đạt đã lưu (như màn hồ sơ đợt cũ). Mỗi tiêu chí một CAPA; bấm lại trả về CAPA đã có.
  const [capaBusy, setCapaBusy] = useState(false);
  const [capaMsg, setCapaMsg] = useState("");
  const savedFail = i.applicable && i.leveled === "FAIL" && i.status !== "NOT_STARTED" && !dirty;
  const createCapa = async () => {
    setCapaBusy(true); setCapaMsg("");
    try {
      if (!i.id) throw new Error("Chưa tải xong nội dung tiêu chí.");
      const res = await fetch(`/api/assessments/${roundId}/capa`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ criteria_item_id: i.id }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Không tạo được CAPA.");
      onCapa(itemKey(i), { capaId: d.record_id, capaCode: d.record_code || "" });
      setCapaMsg(d.existed ? `Tiêu chí này đã có CAPA ${d.record_code}.` : `Đã tạo CAPA ${d.record_code} (nháp). Mở CAPA để giao người xử lý và hạn.${d.warning ? " " + d.warning : ""}`);
    } catch (e) { setCapaMsg(e instanceof Error ? e.message : "Không tạo được CAPA."); }
    setCapaBusy(false);
  };
  return <section className={`tw-card tw-item${dirty ? " dirty" : ""}${r === "PASS" ? " is-pass" : r === "FAIL" ? " is-fail" : ""}`}>
    <div>
      <div className="chips"><span className="tw-codechip dk">{short}</span><span className={`tw-lvchip ${lvClass(i.level)}`}>Mức {i.level}</span>{!i.applicable ? <span className="tw-pill">Không áp dụng trong kỳ</span> : SENT_STATUS.has(i.status) && !dirty ? <span className="tw-pill ok">Đã gửi</span> : i.status === "DRAFT" && !dirty ? <span className="tw-pill run">Nháp</span> : null}{rk && r === "FAIL" ? <span className={`tw-pill ${rk === "HIGH" || rk === "VERY_HIGH" ? "bad" : "warn"}`}>Nguy cơ {RISK_NAME[rk]}</span> : null}{isRuleDeviation(i) ? <span className="tw-pill warn">Lệch quy tắc 80%</span> : null}</div>
      <div className="txt">{i.name}</div>
    </div>
    <div className="tw-seg" role="group" aria-label={`Kết quả ${i.code}`}>
      {RES_OPTS.map((o) => <button key={o.v} type="button" className={`${o.v}${(i.applicable ? i.leveled : "NA") === o.v ? " on" : ""}`} disabled={!editable} aria-pressed={(i.applicable ? i.leveled : "NA") === o.v} onClick={() => setResult(i, o.v)}><o.Icon size={16} />{o.label}</button>)}
    </div>
    {i.capaId || (savedFail && canCapa) ? <div className="tw-capa">
      {i.capaId ? <a className="tw-btn" href={`/capa/${i.capaId}`}><ClipboardCheck size={15} />Mở CAPA {i.capaCode}</a>
        : <button className="tw-btn" disabled={capaBusy} onClick={() => void createCapa()}><Plus size={15} />{capaBusy ? "Đang tạo CAPA..." : "Tạo CAPA cho tiêu chí này"}</button>}
      {capaMsg ? <span className="tw-mute">{capaMsg}</span> : null}
    </div> : null}
    <button className="tw-more" onClick={toggle}><SlidersHorizontal size={15} />{open ? "Thu gọn" : <>Mẫu, Nguy cơ &amp; Ghi chú</>}<ChevronDown size={15} style={{ transform: open ? "rotate(180deg)" : undefined }} /></button>
    {open ? <div className="tw-more-bd">
      <div className="tw-subbox">
        <h4>Kiểm tra tỷ lệ mẫu (ngưỡng ≥{Math.round(DEFAULT_THRESHOLDS.samplePass * 100)}%)</h4>
        <div className="g2">
          <label>Số mẫu đạt<input type="number" min={0} placeholder="VD: 8" disabled={!editable} value={i.samplePass ?? ""} onChange={(e) => patch(itemKey(i), { samplePass: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) })} /></label>
          <label>Tổng số mẫu<input type="number" min={0} placeholder="VD: 10" disabled={!editable} value={i.sampleTotal ?? ""} onChange={(e) => patch(itemKey(i), { sampleTotal: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) })} /></label>
        </div>
        {i.sampleTotal ? <div className={`tw-mute${isRuleDeviation(i) ? " tw-a" : ""}`}>Tỷ lệ mẫu đạt: <b>{pct1((i.samplePass ?? 0) / i.sampleTotal)}</b>{isRuleDeviation(i) ? " — dưới ngưỡng, chưa đủ để Đạt" : ""}</div> : null}
      </div>
      <div className="tw-subbox">
        <h4>Ma trận đánh giá Nguy cơ (Bảng 3 — Mục 5.3)</h4>
        <div className="g2">
          <label>Tần suất xảy ra<select disabled={!editable || i.leveled !== "FAIL"} value={i.riskFreq} onChange={(e) => patch(itemKey(i), { riskFreq: e.target.value })}><option value="">-- Chọn tần suất --</option>{TCCS_FREQS.map((f) => <option key={f} value={f}>{FREQ_LABEL[f]}</option>)}</select></label>
          <label>Mức độ hậu quả<select disabled={!editable || i.leveled !== "FAIL"} value={i.riskConseq} onChange={(e) => patch(itemKey(i), { riskConseq: e.target.value })}><option value="">-- Chọn hậu quả --</option>{TCCS_CONSEQS.map((c) => <option key={c} value={c}>{CONSEQ_LABEL[c as Consequence]}</option>)}</select></label>
        </div>
        {i.leveled !== "FAIL" ? <div className="tw-mute">Chỉ nhập khi tiêu chí Không đạt.</div> : rk ? <div className="tw-mute">Mức nguy cơ: <b className={rk === "HIGH" || rk === "VERY_HIGH" ? "tw-r" : undefined}>{RISK_NAME[rk]}</b></div> : null}
      </div>
      <div className="g3">
        <label>Ghi nhận thực tế / Minh chứng<textarea rows={2} disabled={!editable} value={splitNote(i.comment).obs} onChange={(e) => patch(itemKey(i), { comment: joinNote(e.target.value, splitNote(i.comment).fix) })} placeholder="Số hiệu QT, biên bản, kết quả quan sát..." /></label>
        <label>Khoa / Phòng phụ trách<textarea rows={2} disabled value={i.dept || "Chưa phân công"} title="Theo phân công khoa của kỳ (đổi ở Hồ sơ kỳ)" /></label>
        <label>Đề xuất khắc phục / Cải tiến<textarea rows={2} disabled={!editable} value={splitNote(i.comment).fix} onChange={(e) => patch(itemKey(i), { comment: joinNote(splitNote(i.comment).obs, e.target.value) })} placeholder="Hành động khắc phục, thời hạn..." /></label>
      </div>
      {i.evidenceHint || i.method ? <div className="hint">{i.evidenceHint ? <>Minh chứng gợi ý: {i.evidenceHint}</> : null}{i.evidenceHint && i.method ? "\n" : null}{i.method ? <>Cách kiểm tra: {i.method}</> : null}</div> : null}
    </div> : null}
  </section>;
}

// ---------- Đánh giá nguy cơ 5.3 ----------
function RiskView({ loadDetails, items, stds, sum, part, openStd }: { loadDetails: (ids: string[]) => Promise<void>; items: TccsItem[]; stds: TccsStandard[]; sum: ReturnType<typeof summarize>; part: string; openStd: (c: string) => void }) {
  const [cell, setCell] = useState(""); const [tab, setTab] = useState<"ALL" | "HIGH" | "FAIL" | "DEV">("ALL");
  const partStd = new Set(stds.filter((s) => !part || s.partLetter === part).map((s) => s.code));
  const scoped = items.filter((i) => partStd.has(i.standardCode));
  const cells: Record<string, number> = {};
  for (const i of scoped) if (itemResult(i) === "FAIL" && (TCCS_FREQS as string[]).includes(i.riskFreq) && (TCCS_CONSEQS as string[]).includes(i.riskConseq)) { const k = `${i.riskFreq}|${i.riskConseq}`; cells[k] = (cells[k] ?? 0) + 1; }
  const isHigh = (i: TccsItem) => itemResult(i) === "FAIL" && (riskOf(i) === "HIGH" || riskOf(i) === "VERY_HIGH");
  const flagged = scoped.filter((i) => itemResult(i) === "FAIL" || isRuleDeviation(i));
  const counts = { ALL: flagged.length, HIGH: scoped.filter(isHigh).length, FAIL: scoped.filter((i) => itemResult(i) === "FAIL").length, DEV: scoped.filter(isRuleDeviation).length };
  let list = tab === "HIGH" ? scoped.filter(isHigh) : tab === "FAIL" ? scoped.filter((i) => itemResult(i) === "FAIL") : tab === "DEV" ? scoped.filter(isRuleDeviation) : flagged;
  if (cell) list = list.filter((i) => `${i.riskFreq}|${i.riskConseq}` === cell);
  // Tên tiêu chí trong danh sách tải khi cần (trang đánh giá không gửi kèm tên để mở nhanh).
  const nameKey = list.slice(0, 300).filter((i) => !i.detail).map((i) => itemKey(i)).join(",");
  useEffect(() => { if (nameKey) void loadDetails(nameKey.split(",")); }, [nameKey, loadDetails]);
  const lvCount = (l: RiskLevel) => { let n = 0; for (const f of TCCS_FREQS) for (const c of TCCS_CONSEQS) if (riskLevel(f, c) === l) n += cells[`${f}|${c}`] ?? 0; return n; };
  void sum;
  return <>
    <div className="tw-split">
      <section className="tw-card"><div className="tw-card-hd">Bảng 3 — Ma trận Đánh giá Nguy cơ Tương tác (Tần suất × Hậu quả)</div>
        <div className="tw-card-bd"><p className="tw-mute" style={{ margin: "0 0 14px" }}>Bấm trực tiếp vào bất kỳ ô màu nào để lọc đúng các tiêu chí thuộc mức nguy cơ đó.{cell ? <> <button className="tw-btn" style={{ padding: "2px 10px", marginLeft: 6 }} onClick={() => setCell("")}><X size={13} />Bỏ chọn ô</button></> : null}</p>
          <div className="tw-mx big">
            <span /><span /><div className="top">HẬU QUẢ</div>
            <span /><span />{TCCS_CONSEQS.map((c) => <div className="cl" key={c}>{CONSEQ_LABEL[c]}</div>)}
            {TCCS_FREQS.map((f, fi) => <Row key={f} f={f} first={fi === 0} cells={cells} big onCell={(k) => setCell(cell === k ? "" : k)} sel={cell} />)}
          </div></div></section>
      <section className="tw-card"><div className="tw-card-hd">Thống kê Nguy cơ &amp; Tồn tại</div><div className="tw-card-bd">
        <p className="tw-mute" style={{ margin: "0 0 14px" }}>Tổng hợp toàn bộ kỳ đánh giá hiện tại{part ? ` (Phần ${part})` : ""}</p>
        <div className="tw-chaps" style={{ gap: 12 }}>
          <div className="tw-stat vh"><span>Nguy cơ Rất cao</span><b>{lvCount("VERY_HIGH")}</b></div>
          <div className="tw-stat h"><span>Nguy cơ Cao</span><b>{lvCount("HIGH")}</b></div>
          <div className="tw-stat m"><span>Trung bình</span><b>{lvCount("MEDIUM")}</b></div>
          <div className="tw-stat l"><span>Nguy cơ Thấp</span><b>{lvCount("LOW")}</b></div>
        </div>
        <div className="tw-box n" style={{ marginTop: 20 }}><p>Theo <b>Mục 5.2(2.2)</b>: tiêu chí có nội dung chưa đáp ứng và đánh giá mức nguy cơ <b>Cao</b> hoặc <b>Rất cao</b> bắt buộc đánh giá <b className="tw-r">Không đạt</b> và xây dựng kế hoạch khắc phục ưu tiên.</p></div>
      </div></section>
    </div>
    <section className="tw-card">
      <div className="tw-chipbar">
        {([["ALL", "Tất cả"], ["HIGH", "Nguy cơ Cao / Rất cao"], ["FAIL", "Không đạt"], ["DEV", "Lệch quy tắc"]] as const).map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l} ({counts[k]})</button>)}
      </div>
      {list.length ? <div style={{ overflowX: "auto" }}><table className="tw-tbl"><thead><tr><th>Mã tiêu chí</th><th>Nội dung</th><th>Mức</th><th>Kết quả</th><th>Tần suất × Hậu quả</th><th>Nguy cơ</th><th className="act">Thao tác</th></tr></thead><tbody>
        {list.slice(0, 300).map((i) => { const rk = riskOf(i); return <tr key={itemKey(i)}>
          <td className="code"><b>{i.code}</b><small>TC {i.standardCode}</small></td><td className="name">{i.detail ? i.name : <span className="tw-mute">Đang tải…</span>}</td><td>Mức {i.level}</td>
          <td>{itemResult(i) === "FAIL" ? <span className="tw-pill bad">Không đạt</span> : <span className="tw-pill ok">Đạt</span>}{isRuleDeviation(i) ? <><br /><span className="tw-pill warn">Mẫu {i.samplePass}/{i.sampleTotal}</span></> : null}</td>
          <td>{i.riskFreq && i.riskConseq ? `${FREQ_SHORT[i.riskFreq as Frequency] ?? i.riskFreq} × ${CONSEQ_LABEL[i.riskConseq as Consequence] ?? i.riskConseq}` : <span className="tw-mute">Chưa nhập</span>}</td>
          <td>{rk ? <span className={`tw-pill ${rk === "HIGH" || rk === "VERY_HIGH" ? "bad" : rk === "MEDIUM" ? "warn" : "run"}`}>{RISK_NAME[rk]}</span> : "—"}</td>
          <td className="act"><button className="tw-btn" onClick={() => openStd(i.standardCode)}>Mở</button></td>
        </tr>; })}
      </tbody></table></div> : <div className="tw-empty"><CircleCheck size={40} color="#0f9d58" /><b>Không có tiêu chí nào trong bộ lọc nguy cơ này.</b>Khi người chấm đánh giá tần suất và hậu quả trong từng tiêu chí, dữ liệu sẽ tự động cập nhật lên Ma trận 5×5 tại đây.</div>}
    </section>
  </>;
}

// ---------- Xếp mức 5.4 ----------
function RankView({ sum, stds, part, onChapter }: { sum: ReturnType<typeof summarize>; stds: TccsStandard[]; part: string; onChapter: (no: number) => void }) {
  const chapters = chaptersOf(part ? stds.filter((s) => s.partLetter === part) : stds);
  const tiers = tierRows(sum);
  const tierCount = (k: "STANDARD" | "ADVANCED" | "EXCELLENT") => sum.rank.perStandard.filter((s) => (k === "STANDARD" ? s.standardOk && !s.advancedOk : k === "ADVANCED" ? s.advancedOk && !s.excellentOk : s.excellentOk)).length;
  const notOk = sum.rank.perStandard.filter((s) => !s.standardOk).length;
  const done = sum.all.pass + sum.all.fail;
  return <>
    <section className="tw-card"><div className="tw-card-bd tw-row" style={{ padding: 22, gap: 18, flexWrap: "wrap" }}>
      <div className="tw-brand-mark" style={{ margin: 0 }}><Award size={30} /></div>
      <div className="grow"><span className="tw-ink2">Kết quả xếp mức tự động toàn viện theo Mục 5.4.2</span>
        <div style={{ fontSize: 25, fontWeight: 700, textTransform: "uppercase" }}>{sum.started ? `${TIER_LABEL[sum.rank.tier]}${sum.rank.provisional ? " (tạm tính)" : ""}` : "Chưa chấm điểm"}</div>
        <span className="tw-ink2">Đã chấm: <b>{num(sum.all.pass + sum.all.fail + sum.all.na)}</b> / {num(sum.all.total)} tiêu chí &nbsp; Đạt: <b className="tw-g">{num(sum.all.pass)}</b> ({pct1(rateOf(sum.all.pass, sum.all))}) &nbsp; Không đạt: <b className="tw-r">{num(sum.all.fail)}</b> ({pct1(rateOf(sum.all.fail, sum.all))}) &nbsp; Không áp dụng: <b>{num(sum.all.na)}</b></span></div>
      <div className="tw-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <span className="tw-pill ok">Xuất sắc: {done ? tierCount("EXCELLENT") : 0} TC</span><span className="tw-pill ok">Nâng cao: {done ? tierCount("ADVANCED") : 0} TC</span><span className="tw-pill run">Tiêu chuẩn: {done ? tierCount("STANDARD") : 0} TC</span><span className="tw-pill bad">Chưa đạt: {done ? notOk : 0} TC</span>
      </div>
    </div></section>
    <section className="tw-card"><div className="tw-card-hd">Bảng kiểm tra điều kiện Xếp mức theo Mức 1, Mức 1+2 và Mức 3 (Mục 5.4.2)</div>
      <div style={{ overflowX: "auto", marginTop: 8 }}><table className="tw-tbl"><thead><tr><th>Nhóm mức tiêu chí</th><th>Áp dụng</th><th>Đạt</th><th>Không đạt</th><th>Chưa chấm</th><th>% Đạt</th><th>% K.Đạt</th><th className="act">Kết luận</th></tr></thead><tbody>
        {tiers.map((t) => { const app = t.t.total - t.t.na; const d = t.t.pass + t.t.fail; return <tr key={t.key}>
          <td className="name"><b>{t.group}</b><br /><span className="tw-mute">{t.rule}</span></td>
          <td><b>{num(app)}</b></td><td><b className="tw-g">{num(t.t.pass)}</b></td><td><b className="tw-r">{num(t.t.fail)}</b></td><td className="tw-mute">{num(t.t.pending)}</td>
          <td><b style={{ color: "#0f74d1" }}>{pct1(rateOf(t.t.pass, t.t))}</b></td><td><b className="tw-r">{pct1(rateOf(t.t.fail, t.t))}</b></td>
          <td className="act">{d === 0 ? <span className="tw-pill">Chưa chấm</span> : <span className={`tw-pill ${t.ok ? "ok" : "bad"}`}>{t.ok ? "Đạt" : "Chưa đạt"}</span>}</td>
        </tr>; })}
      </tbody></table></div>
      {sum.rank.blockers.length && done ? <div className="tw-card-bd"><div className="tw-note warn">Tiêu chuẩn đang cản mức Tiêu chuẩn: {sum.rank.blockers.find((b) => b.tier === "STANDARD")?.standards.slice(0, 12).join(", ") || "không có"}{(sum.rank.blockers.find((b) => b.tier === "STANDARD")?.standards.length ?? 0) > 12 ? "…" : ""}. Mức đạt khi mọi tiêu chuẩn áp dụng đều đạt ngưỡng.</div></div> : null}
    </section>
    <section className="tw-card"><div className="tw-card-hd">Tiến độ &amp; Tỷ lệ Đạt theo {chapters.length} Chương (TCCS 01:2026/BYT)</div>
      <div className="tw-card-bd"><div className="tw-chaps">
        {chapters.map((c) => { const d = c.all.pass + c.all.fail + c.all.na; return <button key={c.no} className="tw-chap" onClick={() => onChapter(c.no)}>
          <div className="hd"><span>Phần {c.partLetter} • {c.standards} TC</span><ArrowRight size={16} color="#7a8ea3" /></div>
          <div className="t">{chapterInfo(`CHƯƠNG ${c.no}. ${c.title.replace(/^Chương \d+:\s*/, "")}`).short}</div>
          <div className="tw-row tw-ink2" style={{ fontSize: 14 }}><span className="grow">Đạt <b className="tw-g">{pct1(rateOf(c.all.pass, c.all))}</b> • K.Đạt <b className="tw-r">{c.all.fail}</b></span><span>{num(d)}/{num(c.all.total)} ({pct1(c.all.total ? d / c.all.total : 0)})</span></div>
          <div className="tw-bar"><span style={{ width: `${c.all.total ? Math.round(d * 100 / c.all.total) : 0}%` }} /></div>
        </button>; })}
      </div></div></section>
  </>;
}

// ---------- Quy tắc & Hướng dẫn ----------
// ---------- Quản lý kỳ: mọi thao tác quản trị kỳ ngay trên màn này (không phải sang Hồ sơ kỳ) ----------
const STEPS: { key: string; label: string }[] = [
  { key: "DRAFT", label: "Chuẩn bị" }, { key: "IN_PROGRESS", label: "Đang chấm" }, { key: "REVIEWING", label: "Rà soát" }, { key: "FINALIZED", label: "Đã chốt" },
];
type ScopeEdit = { applicable: boolean; reason: string; deptId: string; supportIds: string[] };

function ManageView({ round, rounds, stds, items, departments, router }: {
  round: RoundInfo; rounds: RoundOpt[]; stds: TccsStandard[]; items: TccsItem[]; departments: Dept[]; router: ReturnType<typeof useRouter>;
}) {
  const status = round.cancelled ? "CANCELLED" : round.workflowStatus;
  const [busy, setBusy] = useState(""); const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [q, setQ] = useState(""); const [only, setOnly] = useState<"" | "nodept" | "na">("");
  const [edit, setEdit] = useState<Record<string, ScopeEdit>>({});
  const scopeOpen = !round.cancelled && (status === "DRAFT" || status === "IN_PROGRESS");

  const base = useMemo(() => {
    const m = new Map<string, ScopeEdit & { missing: number }>();
    for (const s of stds) {
      const its = items.filter((i) => i.standardCode === s.code);
      const applicable = its.some((i) => i.applicable);
      const cnt = new Map<string, number>();
      for (const i of its) if (i.deptId) cnt.set(i.deptId, (cnt.get(i.deptId) || 0) + 1);
      const deptId = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
      const sup = new Set<string>(); for (const i of its) for (const x of i.supportIds ?? []) sup.add(x);
      m.set(s.code, { applicable, reason: its.find((i) => !i.applicable && i.naReason)?.naReason || "", deptId, supportIds: [...sup].sort(), missing: its.filter((i) => i.applicable && !i.deptId).length });
    }
    return m;
  }, [stds, items]);
  const cur = (code: string): ScopeEdit => edit[code] ?? base.get(code) ?? { applicable: true, reason: "", deptId: "", supportIds: [] };
  const sameSup = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
  const changed = Object.keys(edit).filter((code) => { const b = base.get(code); const e = edit[code]; return !!b && (b.applicable !== e.applicable || b.deptId !== e.deptId || !sameSup(b.supportIds, e.supportIds) || (!e.applicable && b.reason !== e.reason)); });
  // Số liệu trực quan cho thẻ tiến trình
  const appItems = items.filter((i) => i.applicable);
  const sentN = appItems.filter((i) => SENT_STATUS.has(i.status)).length;
  const scoredN = appItems.filter((i) => i.leveled).length;
  const deptName = (id: string) => departments.find((d) => d.id === id)?.name || "";
  const missingAll = [...base.values()].reduce((a, b) => a + b.missing, 0);
  const naStds = [...base.values()].filter((b) => !b.applicable).length;
  const rows = stds.filter((s) => {
    const k = `${s.code} ${s.name}`.toLowerCase();
    if (q.trim() && !k.includes(q.trim().toLowerCase())) return false;
    if (only === "nodept") return (base.get(s.code)?.missing || 0) > 0;
    if (only === "na") return !cur(s.code).applicable;
    return true;
  });

  async function call(label: string, fn: () => Promise<string | null>, ok: string) {
    setBusy(label); setMsg(null);
    try { const err = await fn(); if (err) setMsg({ tone: "err", text: err }); else { setMsg({ tone: "ok", text: ok }); setNote(""); router.refresh(); } }
    catch (e) { setMsg({ tone: "err", text: e instanceof Error ? e.message : "Không thực hiện được." }); }
    finally { setBusy(""); }
  }
  const post = async (url: string, body: unknown, fallback: string) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) return null; const j = await r.json().catch(() => ({})); return j.error || fallback;
  };
  const doStart = () => call("start", () => startRound(round.id), "Đã mở chấm. Các khoa/phòng và phòng Quản lý chất lượng chấm được từ bây giờ.");
  const doReview = () => call("review", () => post(`/api/assessments/${round.id}/workflow`, { action: "SUBMIT_REVIEW" }, "Chưa chuyển sang rà soát được."), "Đã chuyển kỳ sang rà soát.");
  const doFinalize = () => { if (note.trim().length < 3) { setMsg({ tone: "err", text: "Ghi kết luận chốt kỳ (ít nhất 3 ký tự) vào ô Ghi chú thao tác trước khi chốt." }); return; } void call("final", () => post(`/api/assessments/${round.id}/workflow`, { action: "FINALIZE", comment: note.trim() }, "Chưa chốt được kỳ."), "Đã chốt kỳ. Kết quả được giữ nguyên để tra cứu."); };
  const doCancel = () => { if (note.trim().length < 3) { setMsg({ tone: "err", text: "Ghi lý do hủy kỳ (ít nhất 3 ký tự) vào ô Ghi chú thao tác trước khi hủy." }); return; } if (!confirm(`Hủy kỳ ${round.code}? Dữ liệu và lịch sử vẫn được giữ, kỳ chỉ còn xem lại.`)) return; void call("cancel", () => post("/api/record-lifecycle", { recordId: round.id, action: "CANCEL", reason: note.trim() }, "Chưa hủy được kỳ."), "Đã hủy kỳ (không xoá dữ liệu)."); };
  const doDefault = () => call("default", () => applyDefaultScope(round.id), "Đã áp phạm vi mặc định (nhóm 8.6 Không áp dụng).");
  const doSync = () => call("sync", () => post(`/api/assessments/${round.id}/sync-departments`, {}, "Chưa đồng bộ được khoa phụ trách."), "Đã đồng bộ khoa phụ trách từ Bộ tiêu chí.");
  async function saveScope() {
    const app = changed.filter((c) => base.get(c)!.applicable !== edit[c].applicable || (!edit[c].applicable && base.get(c)!.reason !== edit[c].reason))
      .map((c) => ({ code: c, applicable: edit[c].applicable, reason: edit[c].reason.trim() }));
    const bad = app.find((a) => !a.applicable && a.reason.length < 3);
    if (bad) { setMsg({ tone: "err", text: `Tiêu chuẩn ${bad.code}: ghi lý do Không áp dụng.` }); return; }
    const asg = changed.filter((c) => edit[c].deptId && (base.get(c)!.deptId !== edit[c].deptId || !sameSup(base.get(c)!.supportIds, edit[c].supportIds)))
      .map((c) => ({ key: c, lead_department_id: edit[c].deptId, support_department_ids: edit[c].supportIds.filter((x) => x !== edit[c].deptId) }));
    const supNoLead = changed.find((c) => !edit[c].deptId && !sameSup(base.get(c)!.supportIds, edit[c].supportIds));
    if (supNoLead) { setMsg({ tone: "err", text: `Tiêu chuẩn ${supNoLead}: chọn khoa chủ trì trước khi thêm khoa hỗ trợ.` }); return; }
    if (status === "IN_PROGRESS" && asg.length && note.trim().length < 3) { setMsg({ tone: "err", text: "Kỳ đang chấm: ghi lý do đổi khoa phụ trách vào ô Ghi chú thao tác." }); return; }
    await call("scope", async () => {
      if (app.length) { const e = await post(`/api/assessments/${round.id}/applicability`, { standards: app, reason: note.trim() || "Đặt phạm vi áp dụng" }, "Không lưu được phạm vi."); if (e) return e; }
      if (asg.length) { const e = await post(`/api/assessments/${round.id}/assignments`, { assignments: asg, reason: note.trim() || null }, "Không lưu được khoa phụ trách."); if (e) return e; }
      setEdit({}); return null;
    }, `Đã lưu ${changed.length} tiêu chuẩn.`);
  }

  const stepIdx = STEPS.findIndex((x) => x.key === status);
  return <div className="tw-col" style={{ gap: 22 }}>
    <section className="tw-card">
      <div className="tw-card-hd up"><Settings2 size={18} color="#1a8ce8" />Tiến trình kỳ {round.code}</div>
      <div className="tw-card-bd" style={{ display: "grid", gap: 16 }}>
        <div className="tw-steps">{STEPS.map((x, k) => <div key={x.key} className={`st${status === "CANCELLED" ? "" : k < stepIdx ? " done" : k === stepIdx ? " on" : ""}`}><i>{k + 1}</i>{x.label}</div>)}{status === "CANCELLED" ? <div className="st bad"><i>×</i>Đã hủy</div> : null}</div>
        <div className="tw-mgr-stats">
          <div><span>Tiêu chí áp dụng</span><b>{num(appItems.length)}</b></div>
          <div><span>Đã chấm</span><b>{num(scoredN)}</b><div className="tw-bar"><span style={{ width: `${appItems.length ? Math.round(scoredN * 100 / appItems.length) : 0}%` }} /></div></div>
          <div><span>Đã gửi</span><b>{num(sentN)}</b><div className="tw-bar g"><span style={{ width: `${appItems.length ? Math.round(sentN * 100 / appItems.length) : 0}%` }} /></div></div>
          <div className={missingAll ? "warn" : "ok"}><span>Chưa có khoa chủ trì</span><b>{num(missingAll)}</b></div>
        </div>
        <div className={`tw-next ${status === "CANCELLED" ? "bad" : status === "FINALIZED" ? "ok" : ""}`}><b>Bước tiếp theo:</b> {status === "DRAFT" ? (missingAll ? `Gán khoa cho ${num(missingAll)} tiêu chí (hoặc bấm Đồng bộ khoa / đặt Không áp dụng), rồi bấm Bắt đầu chấm.` : "Bấm Bắt đầu chấm để mở phiếu cho các khoa.")
          : status === "IN_PROGRESS" ? (sentN < appItems.length ? `Các khoa gửi nốt ${num(appItems.length - sentN)} tiêu chí, rồi bấm Chuyển sang rà soát.` : "Mọi tiêu chí đã gửi: bấm Chuyển sang rà soát.")
          : status === "REVIEWING" ? "Ghi kết luận vào ô Ghi chú thao tác rồi bấm Chốt kỳ." : status === "FINALIZED" ? "Kỳ đã chốt: xem kết quả ở Xếp mức (5.4) và xuất kế hoạch cải tiến." : "Kỳ đã hủy: chỉ xem lại."}</div>
        <div className="tw-row" style={{ gap: 10, flexWrap: "wrap" }}>
          {status === "DRAFT" ? <button className="tw-btn pri" disabled={!!busy} onClick={() => void doStart()}><ClipboardCheck size={16} />{busy === "start" ? "Đang mở chấm…" : "Bắt đầu chấm"}</button> : null}
          {status === "DRAFT" ? <button className="tw-btn" disabled={!!busy} onClick={() => void doSync()}><RefreshCw size={16} />{busy === "sync" ? "Đang đồng bộ…" : "Đồng bộ khoa từ Bộ tiêu chí"}</button> : null}
          {status === "DRAFT" ? <button className="tw-btn" disabled={!!busy} onClick={() => void doDefault()}>Áp phạm vi mặc định (8.6 Không áp dụng)</button> : null}
          {status === "IN_PROGRESS" ? <button className="tw-btn pri" disabled={!!busy} onClick={() => void doReview()}><Send size={16} />{busy === "review" ? "Đang chuyển…" : "Chuyển sang rà soát"}</button> : null}
          {status === "REVIEWING" ? <button className="tw-btn pri" disabled={!!busy} onClick={doFinalize}><CheckCheck size={16} />{busy === "final" ? "Đang chốt…" : "Chốt kỳ"}</button> : null}
          {status !== "CANCELLED" && status !== "FINALIZED" ? <button className="tw-btn danger" disabled={!!busy} onClick={doCancel}><X size={16} />Hủy kỳ</button> : null}
        </div>
        <label className="tw-field"><span>Ghi chú thao tác (lý do hủy, kết luận chốt kỳ, lý do đổi khoa khi kỳ đang chấm)</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Kết luận đợt tự đánh giá quý IV" /></label>
        {msg ? <div className={`tw-note ${msg.tone}`}>{msg.text}</div> : null}
      </div>
    </section>

    <section className="tw-card">
      <div className="tw-card-hd up"><SlidersHorizontal size={18} color="#1a8ce8" />Phạm vi áp dụng &amp; khoa phụ trách theo tiêu chuẩn
        <span className="tw-mute" style={{ marginLeft: "auto", fontWeight: 400, textTransform: "none" }}>{naStds} tiêu chuẩn Không áp dụng • {num(missingAll)} tiêu chí chưa có khoa</span></div>
      <div className="tw-tools">
        <label className="tw-search"><Search size={18} /><input placeholder="Tìm mã hoặc tên tiêu chuẩn..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select aria-label="Lọc phạm vi" value={only} onChange={(e) => setOnly(e.target.value as any)}><option value="">Tất cả tiêu chuẩn</option><option value="nodept">Chưa có khoa phụ trách</option><option value="na">Không áp dụng</option></select>
        <button className="tw-btn pri" disabled={!scopeOpen || !changed.length || !!busy} onClick={() => void saveScope()}><Save size={16} />{busy === "scope" ? "Đang lưu…" : `Lưu thay đổi (${changed.length})`}</button>
      </div>
      {!scopeOpen ? <div className="tw-note" style={{ margin: "0 18px 14px" }}>Phạm vi và khoa phụ trách chỉ sửa được khi kỳ đang Chuẩn bị hoặc Đang chấm.</div> : null}
      <table className="tw-tbl tw-scope"><thead><tr><th className="c-code">Mã TC</th><th>Tên tiêu chuẩn</th><th className="c-n">Tiêu chí</th><th className="c-app">Áp dụng</th><th className="c-dept">Khoa / Phòng chủ trì</th><th className="c-sup">Khoa hỗ trợ</th></tr></thead>
        <tbody>{rows.map((s) => { const e = cur(s.code); const b = base.get(s.code); const set = (p: Partial<ScopeEdit>) => setEdit((x) => ({ ...x, [s.code]: { ...e, ...p } })); return <tr key={s.code} className={changed.includes(s.code) ? "chg" : ""}>
          <td className="code"><b>TC {s.code}</b><small>{s.partLetter} • Nhóm {s.group}</small></td>
          <td className="name">{s.name}</td>
          <td>{s.all.total}</td>
          <td><select aria-label={`Áp dụng ${s.code}`} disabled={!scopeOpen} value={e.applicable ? "1" : "0"} onChange={(ev) => set({ applicable: ev.target.value === "1", reason: ev.target.value === "1" ? "" : (e.reason || TCCS_DEFAULT_NOT_APPLICABLE.find((r) => s.code.startsWith(r.prefix))?.reason || "") })}><option value="1">Áp dụng</option><option value="0">Không áp dụng</option></select>
            {!e.applicable ? <input aria-label={`Lý do ${s.code}`} disabled={!scopeOpen} value={e.reason} placeholder="Lý do Không áp dụng" onChange={(ev) => set({ reason: ev.target.value })} /> : null}</td>
          <td><select aria-label={`Khoa chủ trì ${s.code}`} disabled={!scopeOpen || !e.applicable} value={e.deptId} onChange={(ev) => set({ deptId: ev.target.value })}><option value="">— Chưa gán —</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
            {b && b.missing && e.applicable ? <small className="tw-r">{b.missing} tiêu chí chưa có khoa</small> : null}</td>
          <td><details className="tw-sup"><summary aria-label={`Khoa hỗ trợ ${s.code}`}><Users size={14} />{e.supportIds.length ? e.supportIds.map(deptName).filter(Boolean).join(", ") : "Chưa có"}</summary>
            <div className="tw-sup-list">{departments.filter((d) => d.id !== e.deptId).map((d) => <label key={d.id}><input type="checkbox" disabled={!scopeOpen || !e.applicable} checked={e.supportIds.includes(d.id)} onChange={(ev) => set({ supportIds: ev.target.checked ? [...e.supportIds, d.id] : e.supportIds.filter((x) => x !== d.id) })} />{d.name}</label>)}</div></details></td>
        </tr>; })}</tbody></table>
    </section>

    <section className="tw-card">
      <div className="tw-card-hd up"><FolderOpen size={18} />Hồ sơ, minh chứng &amp; báo cáo của kỳ</div>
      <div className="tw-card-bd tw-links">
        <a className="tw-link" href={`/assessments/${round.id}`}><FolderOpen size={20} /><span><b>Minh chứng chung</b><small>{num(round.evidence)} tệp/liên kết đã gắn</small></span></a>
        <a className="tw-link" href={`/assessments/${round.id}`}><Users size={20} /><span><b>Phiếu khoa gửi về</b><small>Khoa tự đánh giá rồi gửi phòng QLCL</small></span></a>
        <a className="tw-link" href={`/api/assessments/${round.id}/improvement-plan`} download><Download size={20} /><span><b>Xuất kế hoạch cải tiến</b><small>Tiêu chí Không đạt, Excel</small></span></a>
        <a className="tw-link" href={`/assessments/${round.id}`}><History size={20} /><span><b>Nhật ký thay đổi</b><small>Ai đổi gì, khi nào</small></span></a>
      </div>
    </section>

    <section className="tw-card">
      <div className="tw-card-hd up"><FileText size={18} color="#1a8ce8" />Danh sách kỳ đánh giá TCCS 01:2026 ({rounds.length})</div>
      <table className="tw-tbl"><thead><tr><th>Mã kỳ</th><th>Tên kỳ</th><th>Trạng thái</th><th className="act">Thao tác</th></tr></thead>
        <tbody>{rounds.map((r) => <tr key={r.id}><td className="code"><b>{r.code}</b></td><td className="name">{roundLabel(r)}</td>
          <td><span className={`tw-pill ${r.cancelled ? "bad" : r.status === "IN_PROGRESS" ? "run" : r.status === "FINALIZED" ? "ok" : ""}`}>{r.cancelled ? "Đã hủy" : STATUS_VI[r.status] || r.status}</span></td>
          <td className="act">{r.id === round.id ? <span className="tw-mute">Đang mở</span> : <button className="tw-btn" onClick={() => router.push(`/tccs/${r.id}?view=quan-ly`)}>Mở</button>}</td></tr>)}</tbody></table>
    </section>
  </div>;
}

function RulesView() {
  const T = DEFAULT_THRESHOLDS; const p = (x: number) => `${Math.round(x * 100)}%`;
  return <div className="tw-rules">
    <section className="tw-card tw-rule"><div className="tw-card-bd" style={{ padding: 28 }}>
      <h2>5.1. Nguyên tắc phân chia 3 Mức (Mô hình Donabedian)</h2>
      <div className="tw-g3">
        <div className="tw-box"><h3>Mức 1. Nhận thức và Cấu trúc</h3><p>Hiểu rõ yêu cầu cơ bản của tiêu chuẩn, tuân thủ pháp luật liên quan và thiết lập các yếu tố nền tảng về cơ cấu tổ chức, trách nhiệm quản lý và điều kiện cấu trúc cần thiết.</p></div>
        <div className="tw-box"><h3>Mức 2. Quy trình và Triển khai</h3><p>Xây dựng và ban hành các quy định, quy trình hoặc hướng dẫn chuyên môn phù hợp; đồng thời tổ chức triển khai thực hiện các quy trình này trong thực tế hoạt động.</p></div>
        <div className="tw-box ok"><h3>Mức 3. Kết quả và Thực hành tốt nhất</h3><p>Theo dõi, đánh giá và cải tiến việc triển khai quy trình; áp dụng các thực hành tốt nhất (tham khảo JCI hoặc ACHSI) và chứng minh hiệu quả qua dữ liệu, chỉ số cải tiến.</p></div>
      </div></div></section>
    <section className="tw-card tw-rule"><div className="tw-card-bd" style={{ padding: 28, display: "grid", gap: 16 }}>
      <h2 style={{ margin: 0 }}>5.2. Nguyên tắc chấm điểm tiêu chí</h2>
      <div className="tw-box ok"><h3>Đạt</h3><ul><li>Tiêu chí về văn bản/quy trình: Đã có quy trình/quy định/văn bản đáp ứng yêu cầu và được <b>ban hành chính thức</b>.</li><li>Tiêu chí về tuân thủ: Có <b>từ {p(T.samplePass)} trở lên</b> số hồ sơ, quan sát, phỏng vấn hoặc nội dung lấy mẫu đáp ứng yêu cầu (VD: ≥8/10).</li><li><b>Lưu ý:</b> Chưa có quy trình/văn bản đáp ứng yêu cầu, dù thực hành phù hợp, vẫn <b>không</b> được đánh giá là Đạt.</li></ul></div>
      <div className="tw-box bad"><h3>Không đạt</h3><ul><li><b>(2.1) Không đáp ứng yêu cầu:</b> Chưa có văn bản/chưa ban hành chính thức; hoặc dưới {p(T.samplePass)} mẫu lấy đáp ứng; hoặc không có bằng chứng triển khai tại các khoa/phòng áp dụng.</li><li><b>(2.2) Rủi ro cao:</b> Có nội dung chưa đáp ứng và được đánh giá có mức độ rủi ro từ <b>Cao đến Rất cao</b> theo Ma trận Bảng 3.</li><li>Một sai lệch đơn lẻ có thể không làm tiêu chí bị Không đạt nếu không mang tính hệ thống và không gây nguy cơ Cao hoặc Rất cao.</li></ul></div>
      <div className="tw-box n"><h3>Không áp dụng</h3><p>Áp dụng khi bệnh viện không cung cấp dịch vụ liên quan hoặc nội dung tiêu chí không thuộc phạm vi hoạt động của bệnh viện (do đoàn đánh giá quyết định căn cứ hồ sơ và thực tế).</p></div>
    </div></section>
    <section className="tw-card tw-rule"><div className="tw-card-bd" style={{ padding: 28, display: "grid", gap: 16 }}>
      <h2 style={{ margin: 0 }}>5.3. Bảng 3 — Ma trận đánh giá Nguy cơ (Tần suất xảy ra × Hậu quả)</h2>
      <div className="tw-m3"><table><thead><tr><th>Tần suất \ Hậu quả</th>{TCCS_CONSEQS.map((c) => <th key={c}>{CONSEQ_LABEL[c]}</th>)}</tr></thead><tbody>
        {TCCS_FREQS.map((f) => <tr key={f}><td>{FREQ_LABEL[f]}</td>{TCCS_CONSEQS.map((c) => { const l = riskLevel(f, c); return <td key={c} className={l}>{RISK_NAME[l]}</td>; })}</tr>)}
      </tbody></table></div>
      <div className="tw-g5">
        {([["Không ảnh hưởng", "Không gây tác động bất lợi."], ["Nhỏ", "Không gây hậu quả đáng kể, chỉ cần điều trị hoặc can thiệp đơn giản."], ["Trung bình", "Gây hậu quả ở mức trung bình khiến phải điều trị."], ["Lớn", "Ảnh hưởng người bệnh/con người ở mức phải nhập viện hoặc kéo dài thời gian điều trị."], ["Nghiêm trọng", "Gây tử vong, thương tật hoặc ảnh hưởng nghiêm trọng lâu dài."]] as const).map(([n, d]) => <div className="tw-box n sm" key={n}><h3>{n}</h3><p>{d}</p></div>)}
      </div>
    </div></section>
    <section className="tw-card tw-rule"><div className="tw-card-bd" style={{ padding: 28 }}>
      <h2>5.4. Nguyên tắc xếp mức Chất lượng Bệnh viện</h2>
      <div className="tw-g3">
        <div className="tw-box"><h3>Mức Chất lượng Tiêu chuẩn</h3><p>Tiêu chí Mức 1: ≥ <b>{p(T.minPass)} Đạt</b> và ≤ <b>{p(T.maxFail)} Không đạt</b>.</p></div>
        <div className="tw-box ok"><h3>Mức Chất lượng Nâng cao</h3><p>Tiêu chí Mức 1 và Mức 2: ≥ <b>{p(T.minPass)} Đạt</b> và ≤ <b>{p(T.maxFail)} Không đạt</b>.</p></div>
        <div className="tw-box ok"><h3>Mức Chất lượng Xuất sắc</h3><p>Tiêu chí Mức 1 và Mức 2: <b>100% Đạt</b>. Tiêu chí Mức 3: ≥ <b>{p(T.excellentL3Pass)} Đạt</b> và ≤ <b>{p(T.excellentL3MaxFail)} Không đạt</b>.</p></div>
      </div>
      <p className="tw-mute" style={{ margin: "16px 0 0" }}><Info size={14} style={{ verticalAlign: -2 }} /> Ngưỡng áp cho từng tiêu chuẩn; bệnh viện đạt mức khi mọi tiêu chuẩn áp dụng đều đạt ngưỡng. Nguy cơ Cao/Rất cao được cảnh báo, không tự chặn mức.</p>
    </div></section>
  </div>;
}
