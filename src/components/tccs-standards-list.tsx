"use client";
import { useMemo, useState } from "react";

export type StdCard = { code: string; name: string; part: string; chapter: string; lv: { 1: { done: number; total: number }; 2: { done: number; total: number }; 3: { done: number; total: number } }; pass: number; fail: number; pending: number; started: boolean };
const statusOf = (e: StdCard) => e.fail ? { t: "Có K.Đạt", k: "bad", f: "FAIL" } : !e.started ? { t: "Chưa chấm", k: "", f: "NONE" } : e.pending ? { t: "Đang chấm", k: "mid", f: "PART" } : { t: "Hoàn thành", k: "ok", f: "DONE" };
const norm = (s: string) => s.toLocaleLowerCase("vi");

/** Danh sách thẻ tiêu chuẩn có tab theo chương, ô tìm (mã/tên) và lọc trạng thái. Chỉ lọc hiển thị, không đổi số liệu. */
export function TccsStandardsList({ items }: { items: StdCard[] }) {
  const [chapter, setChapter] = useState("");
  const [q, setQ] = useState("");
  const [st, setSt] = useState("ALL");
  const chapters = useMemo(() => { const m = new Map<string, number>(); for (const e of items) m.set(e.chapter || "Chung", (m.get(e.chapter || "Chung") ?? 0) + 1); return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi", { numeric: true })); }, [items]);
  const shown = useMemo(() => { const n = norm(q.trim()); return items.filter((e) => (!chapter || (e.chapter || "Chung") === chapter) && (st === "ALL" || statusOf(e).f === st) && (!n || norm(`${e.code} ${e.name}`).includes(n))); }, [items, chapter, st, q]);
  const parts = useMemo(() => { const m = new Map<string, StdCard[]>(); for (const e of shown) { const a = m.get(e.part); if (a) a.push(e); else m.set(e.part, [e]); } return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi")).map(([p, l]) => [p, l.sort((x, y) => x.code.localeCompare(y.code, "vi", { numeric: true }))] as const); }, [shown]);
  return <div>
    <div className="ov-tabs" role="tablist" aria-label="Chương">
      <button type="button" role="tab" aria-selected={!chapter} className={"ov-tab" + (!chapter ? " on" : "")} onClick={() => setChapter("")}>Tất cả <small>({items.length} TC)</small></button>
      {chapters.map(([c, n]) => <button key={c} type="button" role="tab" aria-selected={chapter === c} className={"ov-tab" + (chapter === c ? " on" : "")} onClick={() => setChapter(c)}>{c} <small>({n} TC)</small></button>)}
    </div>
    <div className="ov-filters">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã (TC 1.1.1) hoặc tên tiêu chuẩn..." aria-label="Tìm tiêu chuẩn" />
      <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Lọc trạng thái">
        <option value="ALL">Trạng thái: Tất cả</option><option value="NONE">Chưa chấm</option><option value="PART">Đang chấm</option><option value="DONE">Hoàn thành</option><option value="FAIL">Có K.Đạt</option>
      </select>
    </div>
    <p className="tiny muted">{shown.length}/{items.length} tiêu chuẩn hiển thị</p>
    {shown.length === 0 ? <p className="tiny muted">Không có tiêu chuẩn phù hợp bộ lọc.</p> : null}
    {parts.map(([part, list]) => <details className="ov-part" key={part} open={!!(q || chapter || st !== "ALL") || undefined}><summary><span>{part}</span><span className="ov-pill mid">{list.length} TC</span></summary>
      <div className="ov-cards">{list.map((e) => { const s = statusOf(e); return <div className="ov-card" key={e.code}>
        <div className="top"><span className="code">TC {e.code}</span><span className={`ov-pill ${s.k}`}>{s.t}</span></div>
        <div className="nm">{e.name}</div>
        <div className="ms">{([1, 2, 3] as const).map((k) => <span key={k}>M{k}: <strong>{e.lv[k].done}/{e.lv[k].total}</strong></span>)}<span className="text-success"><strong>{e.pass}</strong> Đạt</span></div>
      </div>; })}</div></details>)}
  </div>;
}
