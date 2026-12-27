"use client";

import { RuleGuidelineHint } from "@/components/bhyt-guideline-data";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RISK_LABEL } from "@/lib/bhyt-review";
import { downloadXlsxSheets } from "@/lib/xlsx-browser";
import { TOPIC_LEGEND } from "@/lib/bhyt-rule-meta";
import { RESPONSIBILITY_GROUPS, RESPONSIBILITY_LABEL, type ResponsibilityGroup } from "@/lib/bhyt-rule-owner";

type Entry = { code: string; label: string; group: string; guide: string; topic?: string; config?: string; owner?: ResponsibilityGroup | null; assurance?: { verification: "DETERMINISTIC" | "NEEDS_VERIFICATION"; outcome: "FAIL" | "REVIEW_REQUIRED"; note: string }; legal?: "VERIFIED" | "PARTIAL" | "UNVERIFIED" };
// Trạng thái căn cứ pháp lý lấy từ bảng đối chiếu văn bản (RULE_LEGAL), không lấy từ cờ "cần đối chiếu hồ sơ" cũ.
const LEGAL_LABEL = { VERIFIED: "Căn cứ: đã đối chiếu văn bản gốc", PARTIAL: "Căn cứ: đối chiếu một phần", UNVERIFIED: "Căn cứ: chưa xác minh" } as const;
// Hướng dẫn dài hơn ngưỡng này hiện 3 dòng đầu, bấm "Xem đủ" để mở.
const GUIDE_CLAMP = 220;
type Setting = { rule_code: string; enabled: boolean; risk_override: "LOW" | "MEDIUM" | "HIGH" | null; note: string | null; is_default?: boolean };

// Bảng các quy tắc rà soát đang chạy; người quản lý bật/tắt và chỉnh mức nguy cơ theo tổ chức (logic quy tắc nằm trong mã).
// Bật/tắt và chỉnh mức nguy cơ ngay trên giao diện khi `editable` và có quyền quản lý (bhyt_review.manage).
export function BhytRulesPanel({ canManage, editable = false, initialQuery = "", onOpenGuideline }: { canManage: boolean; editable?: boolean; initialQuery?: string; onOpenGuideline?: (q: string) => void }) {
  const canEdit = canManage && editable;
  const [groups, setGroups] = useState<{ id: string; title: string }[]>([]);
  const [catalog, setCatalog] = useState<Entry[]>([]);
  const [settings, setSettings] = useState<Map<string, Setting>>(new Map());
  const [q, setQ] = useState(initialQuery);
  const [group, setGroup] = useState("");
  const [owner, setOwner] = useState("");
  const [state, setState] = useState<"" | "on" | "off" | "changed">("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [openGuide, setOpenGuide] = useState<Set<string>>(new Set());
  const toggleGuide = (code: string) => setOpenGuide((prev) => { const next = new Set(prev); if (next.has(code)) next.delete(code); else next.add(code); return next; });

  const load = useCallback(async () => {
    const res = await fetch("/api/bhyt-review/rule-settings");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không tải được danh mục quy tắc." }); return; }
    setGroups(json.groups ?? []); setCatalog(json.catalog ?? []);
    setSettings(new Map(((json.settings ?? []) as Setting[]).map((s) => [s.rule_code, s])));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (code: string, next: { enabled: boolean; risk_override: Setting["risk_override"] }) => {
    setBusy(code); setMsg(null);
    const res = await fetch("/api/bhyt-review/rule-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rule_code: code, ...next, note: settings.get(code)?.note ?? null }) });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không lưu được cấu hình." }); return; }
    setMsg({ tone: "success", text: "Đã lưu. Áp dụng cho các lần nhập file HIS sau; ca đã có trong sổ giữ nguyên." });
    await load();
  };

  const groupTitle = useMemo(() => new Map(groups.map((g) => [g.id, g.title])), [groups]);
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    return catalog.filter((r) => {
      const s = settings.get(r.code);
      if (group && r.group !== group) return false;
      if (owner && r.owner !== owner) return false;
      if (state === "off" && s?.enabled !== false) return false;
      if (state === "on" && s?.enabled === false) return false;
      if (state === "changed" && (!s || s.is_default)) return false;
      return !k || r.code.toLowerCase().includes(k) || r.label.toLowerCase().includes(k) || r.guide.toLowerCase().includes(k);
    });
  }, [catalog, settings, q, group, owner, state]);
  const offCount = [...settings.values()].filter((s) => !s.enabled).length;

  // Tải danh sách quy tắc đang hiển thị (theo bộ lọc) dạng .xlsx.
  const downloadXlsxFile = () => {
    const out: string[][] = [["Mã quy tắc", "Tên quy tắc", "Nhóm", "Mã chuyên đề", "Hướng dẫn xử lý / căn cứ", "Mức nguy cơ", "Trạng thái", "Ghi chú cấu hình", "Ghi chú của tổ chức", "Phân nhóm trách nhiệm", "Kiểu kết quả", "Căn cứ pháp lý"]];
    for (const r of rows) {
      const st = settings.get(r.code);
      out.push([r.code, r.label, groupTitle.get(r.group) ?? r.group, r.topic ?? "", r.guide, st?.risk_override ? RISK_LABEL[st.risk_override] : "Mặc định", st?.enabled === false ? "Tắt" : "Bật", r.config ?? "", st?.note ?? "", r.owner ? RESPONSIBILITY_LABEL[r.owner] : "", r.assurance ? (r.assurance.verification === "DETERMINISTIC" ? "Lỗi dữ liệu (tất định)" : "Cảnh báo, cần đối chiếu hồ sơ") : "", r.legal ? LEGAL_LABEL[r.legal].replace("Căn cứ: ", "") : ""]);
    }
    const legend: string[][] = [["Phân loại", "Ký hiệu", "Diễn giải theo Sổ tay BHYT"], ...TOPIC_LEGEND.map((x) => [...x])];
    void downloadXlsxSheets(`bo-quy-tac-bhyt-${new Date().toISOString().slice(0, 10)}.xlsx`, [{ name: "Bộ quy tắc", rows: out }, { name: "Quy ước mã chuyên đề", rows: legend }]);
  };

  return (
    <section className="panel">
      <div className="panel-head"><h2>Quy tắc rà soát ({catalog.length})</h2></div>
      <p className="scope-note">Danh sách lấy trực tiếp từ bộ quy tắc đang chạy nên luôn khớp. {canEdit ? "Tắt một quy tắc thì các lần nhập file sau không sinh phát hiện của quy tắc đó; chỉnh mức nguy cơ thì áp cho mọi phát hiện của quy tắc. Ca đã ghi trong sổ không bị đổi. " : ""}Cần thay đổi quy tắc (bật/tắt, mức nguy cơ, công thức, điều kiện) thì gửi đề nghị cho bộ phận kỹ thuật cập nhật. Các quy tắc khoảng cách nẹp chỉnh hình theo VBHN 17 (INTERVAL_*) và BHXH báo lỗi (BHXH_*, sinh theo file BHXH gửi) không liệt kê ở đây.{offCount ? ` Đang tắt ${offCount} quy tắc.` : ""}</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên, mã, hướng dẫn..." aria-label="Tìm quy tắc" /></label>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm quy tắc"><option value="">Mọi nhóm</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
          <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Phân nhóm trách nhiệm"><option value="">Mọi nhóm trách nhiệm</option>{RESPONSIBILITY_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
          <select value={state} onChange={(e) => setState(e.target.value as typeof state)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="on">Đang bật</option><option value="off">Đã tắt</option><option value="changed">Có chỉnh cấu hình</option></select>
        </div>
        <div className="toolbar-right"><button type="button" className="button secondary" onClick={downloadXlsxFile} disabled={!rows.length}>Xuất Excel</button></div>
      </div>
      {/* Bảng cố định bề rộng cột, mã quy tắc dài được ngắt dòng → vừa khung, không phải kéo ngang; màn hẹp hiện dạng thẻ (CSS .bhyt-rules-table). */}
      <div className="table-wrap bhyt-rules-wrap">
        <table className="bhyt-rules-table">
          <colgroup><col className="c-stt" /><col className="c-rule" /><col className="c-group" /><col className="c-guide" /><col className="c-risk" /><col className="c-on" /></colgroup>
          <thead><tr><th data-stt="">STT</th><th>Quy tắc</th><th>Nhóm</th><th>Hướng dẫn xử lý / căn cứ</th><th>Mức nguy cơ</th><th>Bật</th></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const s = settings.get(r.code);
              const enabled = s?.enabled !== false;
              const open = openGuide.has(r.code);
              const longGuide = (r.guide ?? "").length > GUIDE_CLAMP;
              return (
                <tr key={r.code} className={enabled ? "" : "muted"}>
                  <td data-stt="" data-label="STT">{i + 1}</td>
                  <td data-label="Quy tắc"><strong>{r.label}</strong><br /><code>{r.code}</code>{r.topic ? <> · <code title="Mã chuyên đề theo Sổ tay BHYT">{r.topic}</code></> : null}</td>
                  <td data-label="Nhóm">{groupTitle.get(r.group) ?? r.group}{r.owner ? <span className="subline">Trách nhiệm: {RESPONSIBILITY_LABEL[r.owner]}</span> : null}{r.assurance ? <span className="subline" title={r.assurance.note}>{r.assurance.verification === "DETERMINISTIC" ? "Lỗi dữ liệu (tất định)" : "Cảnh báo, cần đối chiếu hồ sơ"}</span> : null}{r.legal ? <span className="subline">{LEGAL_LABEL[r.legal]}</span> : null}</td>
                  <td data-label="Hướng dẫn"><div className={longGuide && !open ? "bhyt-rule-guide is-clamped" : "bhyt-rule-guide"}>{r.guide || "—"}</div>{longGuide ? <button type="button" className="link-button" aria-expanded={open} onClick={() => toggleGuide(r.code)}>{open ? "Thu gọn" : "Xem đủ"}</button> : null}{!longGuide || open ? <RuleGuidelineHint ruleCode={r.code} text={r.guide} onOpen={onOpenGuideline} /> : null}</td>
                  <td data-label="Mức nguy cơ">
                    {canEdit ? (
                      <select value={s?.risk_override ?? ""} disabled={busy === r.code} aria-label={`Mức nguy cơ ${r.code}`} onChange={(e) => void save(r.code, { enabled, risk_override: (e.target.value || null) as Setting["risk_override"] })}>
                        <option value="">Mặc định của quy tắc</option>
                        {(["LOW", "MEDIUM", "HIGH"] as const).map((x) => <option key={x} value={x}>{RISK_LABEL[x]}</option>)}
                      </select>
                    ) : (s?.risk_override ? RISK_LABEL[s.risk_override] : "Mặc định")}
                  </td>
                  <td data-label="Bật">
                    {canEdit ? (
                      <label className="inline-check"><input type="checkbox" checked={enabled} disabled={busy === r.code} onChange={(e) => void save(r.code, { enabled: e.target.checked, risk_override: s?.risk_override ?? null })} /><span>{enabled ? "Bật" : "Tắt"}</span></label>
                    ) : (enabled ? "Bật" : "Tắt")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length ? <div className="empty-state">Không có quy tắc phù hợp.</div> : null}
    </section>
  );
}
