"use client";

import { useCallback, useEffect, useState } from "react";
import { TOPIC_ERROR_LABEL, type TopicDraft } from "@/lib/bhyt-topics";
import { TOPIC_LINK_STATUS_LABEL, TOPIC_LINK_STATUSES, type LinkedTopic, type TopicLinkStatus } from "@/lib/bhyt-topic-rule-link";

type LinkData = { summary: { total: number; by_status: Record<TopicLinkStatus, number>; duplicate_clusters: number; duplicate_topics: number }; links: Record<string, LinkedTopic>; rules: Record<string, string> };

export function BhytTopicsPanel({ refreshKey = 0, defaultOpen = false }: { refreshKey?: number; defaultOpen?: boolean }) {
  const [topics, setTopics] = useState<TopicDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [groups, setGroups] = useState<string[]>([]);
  const [group, setGroup] = useState("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [linkData, setLinkData] = useState<LinkData | null>(null);
  const [status, setStatus] = useState<"" | TopicLinkStatus>("");
  useEffect(() => { void fetch("/api/bhyt-review/topic-links").then((r) => r.json()).then((j) => { if (j?.ok) setLinkData(j as LinkData); }).catch(() => undefined); }, [refreshKey]);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);

  const [loadedAll, setLoadedAll] = useState(true);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (append = false, from = 0) => {
    const p = new URLSearchParams();
    if (group) p.set("group", group);
    if (dq) p.set("q", dq);
    if (append) p.set("offset", String(from));
    const res = await fetch(`/api/bhyt-review/topics?${p}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không tải được thư viện chuyên đề." }); return; }
    setTopics((cur) => (append ? [...cur, ...(json.topics ?? [])] : json.topics ?? [])); setTotal(json.total ?? 0); setGroups(json.groups ?? []); setLoadedAll(!json.truncated);
  }, [group, dq]);
  useEffect(() => { void load(); }, [load, refreshKey]);
  const more = async () => { setBusy(true); try { await load(true, topics.length); } finally { setBusy(false); } };

  return (
    <details className="tc-details" open={defaultOpen || undefined}>
      <summary>Thư viện chuyên đề giám định ({total} chuyên đề)</summary>
      <p className="subline">Danh mục chuyên đề BHXH thường nêu; nạp bằng ô “Nhập file” phía trên. Các chuyên đề loại “Khoảng cách” có số ngày tối thiểu được dùng để dò tự động khi nhập file HIS (cần mã người bệnh để nối các lần khám).</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên, mã, quy tắc, căn cứ..." aria-label="Tìm chuyên đề" /></label>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm chuyên đề">
            <option value="">Mọi nhóm</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      {linkData ? <p className="subline">Liên kết với quy tắc runtime: {TOPIC_LINK_STATUSES.map((k) => `${TOPIC_LINK_STATUS_LABEL[k]} ${linkData.summary.by_status[k]}`).join(" · ")}. {linkData.summary.duplicate_topics} chuyên đề thuộc {linkData.summary.duplicate_clusters} cụm trùng nội dung. “Ứng viên” là gợi ý tự động theo nhóm và từ khóa, chưa phải xác nhận căn cứ.</p> : null}
      <div className="toolbar-left"><select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Trạng thái liên kết quy tắc"><option value="">Mọi trạng thái liên kết</option>{TOPIC_LINK_STATUSES.map((k) => <option key={k} value={k}>{TOPIC_LINK_STATUS_LABEL[k]}</option>)}</select></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Mã</th><th>Nhóm</th><th>Chuyên đề</th><th>Loại</th><th>Khoảng cách</th><th>Quy tắc thực thi</th></tr></thead>
        <tbody>
          {topics.filter((t) => !status || linkData?.links[t.topic_key]?.status === status).map((t) => (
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
              <td>{(() => { const l = linkData?.links[t.topic_key]; if (!l) return ""; return <><strong>{TOPIC_LINK_STATUS_LABEL[l.status]}</strong>{l.duplicate_cluster ? <span className="subline"> · trùng nội dung với chuyên đề khác</span> : null}{l.links.map((x) => <span key={x.rule_code} className="subline" title={x.note ?? ""}><code>{x.rule_code}</code> {linkData?.rules[x.rule_code] ?? ""} ({x.strength === "CURATED" ? (x.coverage === "PARTIAL" ? "một phần" : "đã đối chiếu nội dung") : "ứng viên"})</span>)}</>; })()}</td>
            </tr>
          ))}
          {!topics.length ? <tr><td colSpan={6}>Chưa có chuyên đề.</td></tr> : null}
        </tbody>
      </table></div>
      <p className="subline">Đang hiển thị {topics.length}/{total} chuyên đề.</p>
      {!loadedAll ? <button type="button" className="btn" onClick={() => void more()} disabled={busy}>{busy ? "Đang tải..." : "Tải thêm chuyên đề"}</button> : null}
    </details>
  );
}
