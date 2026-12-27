"use client";

import { replacedDocsIn, topicGuidelines } from "@/lib/byt-guideline-updates";
import { groupsForTopic, outdatedDocsIn } from "@/lib/byt-guideline-library";
import { useGuidelineData } from "@/components/bhyt-guideline-data";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseTopicFile, type TopicFileColumn } from "@/lib/bhyt-topic-file";
import { normHeader } from "@/lib/technique-sources";

type Topic = { topic_key: string; sheet_name: string | null; sort_order: number | null; code: string | null; group_name: string | null; name: string; file_columns: TopicFileColumn[] };

// Cột hiện ngay trên bảng (STT, mã, tên, nhóm theo đúng tiêu đề trong file); các cột còn lại mở ở "chi tiết" dưới tên, theo đúng thứ tự cột của file.
function mainColumns(cols: TopicFileColumn[]): number[] {
  const norm = cols.map((c) => normHeader(c.h));
  const pick = (p: string) => norm.findIndex((n) => n.startsWith(p));
  return [pick("stt"), pick("ma chuyen de"), pick("ten chuyen de"), pick("nhom")].filter((i, k, a) => i >= 0 && a.indexOf(i) === k);
}

export function BhytTopicsPanel({ canManage, initialQuery = "", onOpenGuideline }: { canManage: boolean; initialQuery?: string; onOpenGuideline?: (q: string) => void }) {
  const { lib, docs } = useGuidelineData();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [sheet, setSheet] = useState("");
  const [q, setQ] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/bhyt-review/topics");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không tải được thư viện chuyên đề." }); return; }
    setTopics(json.topics ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Sheet theo thứ tự xuất hiện trong file.
  const sheets = useMemo(() => { const m = new Map<string, number>(); for (const t of topics) { const s = t.sheet_name ?? "Chuyên đề"; m.set(s, (m.get(s) ?? 0) + 1); } return [...m.entries()]; }, [topics]);
  const current = sheet && sheets.some(([s]) => s === sheet) ? sheet : sheets[0]?.[0] ?? "";
  const rows = useMemo(() => {
    const needle = normHeader(q);
    return topics.filter((t) => (needle ? true : (t.sheet_name ?? "Chuyên đề") === current) && (!needle || normHeader(t.file_columns.map((c) => c.v).join(" ") || t.name).includes(needle)));
  }, [topics, current, q]);
  const head = rows[0]?.file_columns ?? topics.find((t) => (t.sheet_name ?? "Chuyên đề") === current)?.file_columns ?? [];
  const main = mainColumns(head);

  const upload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chọn file chuyên đề (.xlsx)." }); return; }
    setBusy(true); setMsg(null);
    try {
      const parsed = parseTopicFile(await readHisSheets(file));
      if (!parsed.rows.length) throw new Error("File không có sheet nào có cột “Tên chuyên đề”.");
      const summary = parsed.sheets.map((s) => `${s.sheet_name} (${s.count})`).join(", ");
      if (!window.confirm(`Thay toàn bộ thư viện chuyên đề bằng ${parsed.rows.length} chuyên đề trong file này?\n${summary}\nChuyên đề đang có sẽ bị xóa.`)) return;
      const res = await fetch("/api/bhyt-review/topics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file_name: file.name, rows: parsed.rows }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Không nạp được file chuyên đề.");
      setMsg({ tone: "success", text: `Đã nạp ${json.added} chuyên đề: ${summary}.` });
      if (fileRef.current) fileRef.current.value = "";
      setSheet(""); await load();
    } catch (e) { setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không nạp được file chuyên đề." }); }
    finally { setBusy(false); }
  };

  return (
    <section className="bhyt-topics">
      <p className="subline">Thư viện chuyên đề giám định: hiện đúng sheet, thứ tự dòng và các cột như file đã nạp. Bấm tên chuyên đề để xem các cột còn lại.</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      {canManage ? (
        <div className="toolbar"><div className="toolbar-left">
          <input ref={fileRef} type="file" accept=".xlsx" aria-label="File chuyên đề" disabled={busy} />
          <button type="button" className="button secondary" disabled={busy} onClick={() => void upload()}>{busy ? "Đang nạp…" : "Nạp file chuyên đề"}</button>
        </div></div>
      ) : null}
      {sheets.length ? (
        <nav className="module-tabs" role="tablist" aria-label="Sheet chuyên đề">
          {sheets.map(([s, n]) => <button key={s} type="button" role="tab" aria-selected={s === current} className={s === current ? "active" : ""} onClick={() => setSheet(s)}>{s} ({n})</button>)}
        </nav>
      ) : null}
      <div className="toolbar"><div className="toolbar-left">
        <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm trong sheet đang xem…" aria-label="Tìm chuyên đề" /></label>
      </div></div>
      <div className="table-wrap"><table className="bhyt-topics-table">
        <thead><tr>{main.map((i) => <th key={i}>{head[i]?.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.topic_key}>
              {main.map((i) => {
                const v = t.file_columns[i]?.v ?? "";
                if (normHeader(head[i]?.h ?? "").startsWith("ten chuyen de")) {
                  const rest = t.file_columns.map((c, k) => ({ c, k })).filter(({ k }) => !main.includes(k));
                  const allText = t.file_columns.map((c) => c.v).join(" ");
                  const replaced = replacedDocsIn(allText);
                  // Văn bản bị thay do quản trị viên nhập thêm (tab Phác đồ BYT), chưa có trong danh sách cố định.
                  const extra = outdatedDocsIn(allText, docs).filter((d) => !replaced.some((r) => r.old.includes(d.no.split("/")[0])));
                  const related = lib ? groupsForTopic(lib, t.code) : [];
                  const guidelines = topicGuidelines(t.code);
                  const guideOutdated = guidelines.some((g) => outdatedDocsIn(g, docs).length > 0);
                  return <td key={i}><details><summary>{v}{replaced.length || extra.length ? <span className="status-badge warning" title="Văn bản ghi trong chuyên đề đã được thay thế">Có văn bản đã thay thế</span> : null}{guideOutdated ? <span className="status-badge warning" title="Phác đồ dẫn cho chuyên đề này đã có văn bản mới">Phác đồ có văn bản mới</span> : null}</summary>{rest.map(({ c, k }) => c.v ? <p key={k}><strong>{c.h}:</strong> {c.v}</p> : null)}{replaced.map((r) => <p key={r.old} className="subline">{r.old} đã được thay thế bởi {r.doc} ({r.clause}, hiệu lực từ {r.date.split("-").reverse().join("/")}); khi giải trình, đối chiếu theo văn bản mới. Nội dung chuyên đề giữ nguyên như file BHXH đã nạp.</p>)}{extra.map((d) => <p key={d.no} className="subline">{d.no} {d.status === "replaced" ? "đã hết hiệu lực" : "bị thay một phần"}, thay bằng {d.replacedBy}{d.scope ? ` (${d.scope})` : ""}; khi giải trình, đối chiếu theo văn bản mới.</p>)}{related.length ? <p className="subline"><strong>Nhóm bệnh trong Phác đồ BYT:</strong> {related.map((g, gi) => <span key={g.id}>{gi ? ", " : ""}{onOpenGuideline ? <button type="button" className="link-button" onClick={() => onOpenGuideline(g.name)}>{g.name}</button> : g.name}</span>)} (có giải trình mẫu)</p> : null}{guidelines.length ? <div className="subline"><strong>Phác đồ Bộ Y tế hiện hành liên quan</strong> (căn cứ chuyên môn khi giải trình, không phải điều kiện thanh toán):<ul>{guidelines.map((g) => { const od = outdatedDocsIn(g, docs); return <li key={g}>{g}{od.map((d) => <span key={d.no}> <span className="status-badge warning">Văn bản đã bị thay</span> {d.no} {d.status === "partial" ? "bị thay một phần" : "hết hiệu lực"}, thay bằng {d.replacedBy}{d.scope ? ` (${d.scope})` : ""}; khi giải trình, đối chiếu văn bản mới.</span>)}</li>; })}</ul></div> : null}</details></td>;
                }
                return <td key={i}>{v}</td>;
              })}
            </tr>
          ))}
          {!rows.length ? <tr><td colSpan={Math.max(1, main.length)}>{topics.length ? "Không có chuyên đề khớp." : "Chưa có chuyên đề. Nạp file chuyên đề để bắt đầu."}</td></tr> : null}
        </tbody>
      </table></div>
      <p className="subline">{rows.length}/{sheets.find(([s]) => s === current)?.[1] ?? 0} chuyên đề trong sheet này · tổng {topics.length} chuyên đề.</p>
    </section>
  );
}
