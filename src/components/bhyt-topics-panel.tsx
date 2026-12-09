"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseTopicSheets, TOPIC_ERROR_LABEL, type TopicDraft } from "@/lib/bhyt-topics";

const BATCH = 300;

export function BhytTopicsPanel({ canManage }: { canManage: boolean }) {
  const [topics, setTopics] = useState<TopicDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [groups, setGroups] = useState<string[]>([]);
  const [group, setGroup] = useState("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (group) p.set("group", group);
    if (dq) p.set("q", dq);
    const res = await fetch(`/api/bhyt-review/topics?${p}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không tải được thư viện chuyên đề." }); return; }
    setTopics(json.topics ?? []); setTotal(json.total ?? 0); setGroups(json.groups ?? []);
  }, [group, dq]);
  useEffect(() => { void load(); }, [load]);

  async function importFile(file: File) {
    setBusy(true); setMsg(null);
    try {
      const sheets = (await readHisSheets(file)).map((s) => ({ name: s.sheet, rows: s.rows }));
      const parsed = parseTopicSheets(sheets, file.name.replace(/\.[^.]+$/, ""));
      if (!parsed.topics.length) { setMsg({ tone: "error", text: "Không nhận ra cột chuyên đề trong file (cần ít nhất cột tên chuyên đề/tên chi phí)." }); return; }
      let added = 0, updated = 0;
      for (let i = 0; i < parsed.topics.length; i += BATCH) {
        const res = await fetch("/api/bhyt-review/topics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topics: parsed.topics.slice(i, i + BATCH), source_ref: file.name }) });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "Nạp thất bại.");
        added += json.added ?? 0; updated += json.updated ?? 0;
      }
      setMsg({ tone: "success", text: `Đã nạp ${parsed.topics.length} chuyên đề: thêm mới ${added}, cập nhật ${updated}.` });
      await load();
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không đọc được file." });
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <details className="tc-details">
      <summary>Thư viện chuyên đề giám định ({total} chuyên đề)</summary>
      <p className="subline">Danh mục chuyên đề BHXH thường nêu, do tổ chức tự nạp từ Excel. Các chuyên đề loại “Khoảng cách” có số ngày tối thiểu được dùng để dò tự động khi nhập file HIS (cần mã người bệnh để nối các lần khám).</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên, mã, quy tắc, căn cứ..." aria-label="Tìm chuyên đề" /></label>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm chuyên đề">
            <option value="">Mọi nhóm</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {canManage ? (
          <div className="toolbar-right">
            <input ref={fileRef} type="file" accept=".xlsx" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); }} aria-label="Nạp file chuyên đề" />
          </div>
        ) : null}
      </div>
      {busy ? <p className="subline">Đang nạp...</p> : null}
      <div className="table-wrap"><table>
        <thead><tr><th>Mã</th><th>Nhóm</th><th>Chuyên đề</th><th>Loại</th><th>Khoảng cách</th></tr></thead>
        <tbody>
          {topics.map((t) => (
            <tr key={t.topic_key}>
              <td>{t.code ?? ""}</td><td>{t.group_name ?? ""}</td>
              <td>
                <details><summary>{t.name}</summary>
                  {t.legal_basis ? <p><strong>Căn cứ pháp lý:</strong> {t.legal_basis}</p> : null}
                  {t.payment_basis ? <p><strong>Căn cứ thanh toán:</strong> {t.payment_basis}</p> : null}
                  {t.audit_rule ? <p><strong>Quy tắc giám định:</strong> {t.audit_rule}</p> : null}
                  {t.deduction_code || t.deduction_reason ? <p><strong>Xuất toán:</strong> {[t.deduction_code, t.deduction_reason].filter(Boolean).join(" — ")}</p> : null}
                  {t.cost_codes.length ? <p><strong>Mã chi phí:</strong> {t.cost_codes.join(", ")}</p> : null}
                </details>
              </td>
              <td>{t.error_type ? `${t.error_type} · ${TOPIC_ERROR_LABEL[t.error_type]}` : ""}</td>
              <td>{t.min_interval_days ? `${t.min_interval_days} ngày` : ""}</td>
            </tr>
          ))}
          {!topics.length ? <tr><td colSpan={5}>Chưa có chuyên đề{canManage ? ": nạp file Excel chuyên đề ở trên" : ""}.</td></tr> : null}
        </tbody>
      </table></div>
      {total > topics.length ? <p className="subline">Đang hiển thị {topics.length}/{total}: lọc theo nhóm hoặc tìm kiếm để thu hẹp.</p> : null}
    </details>
  );
}
