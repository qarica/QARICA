"use client";

import { useEffect, useMemo, useState } from "react";
import { loadGuidelineLibrary, mergeDocs, groupsForRule, outdatedDocsIn, templateFor, docKey, type GuidelineDocUpdate, type GuidelineGroup, type GuidelineLibrary } from "@/lib/byt-guideline-library";

type UpdatesResult = { updates: GuidelineDocUpdate[]; error: string | null };
let updatesCache: Promise<UpdatesResult> | null = null;
// Không dùng bộ nhớ đệm của trình duyệt (danh sách thay đổi ngay sau khi thêm hoặc gỡ); lỗi thì thử lại 1 lần rồi báo rõ, không im lặng coi là "chưa có văn bản".
async function fetchUpdates(): Promise<UpdatesResult> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(`/api/byt-guideline-updates?t=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
      const j = await r.json().catch(() => null);
      if (r.ok && j && Array.isArray(j.updates)) return { updates: j.updates as GuidelineDocUpdate[], error: null };
      if (i) return { updates: [], error: (j && typeof j.error === "string" ? j.error : null) ?? `Không tải được văn bản mới nhập (mã ${r.status}).` };
    } catch { if (i) return { updates: [], error: "Không tải được văn bản mới nhập (lỗi mạng)." }; }
    await new Promise((res) => setTimeout(res, 800));
  }
  return { updates: [], error: "Không tải được văn bản mới nhập." };
}
function loadUpdates(force = false): Promise<UpdatesResult> {
  if (force || !updatesCache) updatesCache = fetchUpdates();
  return updatesCache;
}

/** Thư viện phác đồ (nạp khi cần) gộp với văn bản mới quản trị viên nhập. */
export function useGuidelineData() {
  const [lib, setLib] = useState<GuidelineLibrary | null>(null);
  const [updates, setUpdates] = useState<GuidelineDocUpdate[]>([]);
  const [updatesError, setUpdatesError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => { let on = true; void loadGuidelineLibrary().then((l) => { if (on) setLib(l); }); return () => { on = false; }; }, []);
  useEffect(() => { let on = true; void loadUpdates(tick > 0).then((u) => { if (on) { setUpdates(u.updates); setUpdatesError(u.error); } }); return () => { on = false; }; }, [tick]);
  const docs = useMemo(() => (lib ? mergeDocs(lib.docs, updates) : []), [lib, updates]);
  return { lib, updates, updatesError, docs, reload: () => setTick((t) => t + 1) };
}

/** Văn bản mới nhập trên QARICA ảnh hưởng tới nhóm bệnh (chọn trực tiếp hoặc thay văn bản nhóm đang dẫn). */
export function pendingUpdatesFor(g: GuidelineGroup, updates: GuidelineDocUpdate[]): GuidelineDocUpdate[] {
  const cur = `${g.current}`;
  return updates.filter((u) => u.group_ids.includes(g.id) || (!!u.replaces_no && u.scope !== "NEW" && new RegExp(`(?<![\\d/])${docKey(u.replaces_no)}(?![\\d])`).test(cur)));
}

/** Nút sao chép chữ (giải trình mẫu). */
export function CopyButton({ text, label = "Sao chép" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="button small secondary" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1500); }); }}>{done ? "Đã sao chép" : label}</button>;
}

/**
 * Phác đồ và câu giải trình mẫu cho một quy tắc (hiện trong "Chi tiết" của dòng cảnh báo ở màn Rà soát, và ở màn Quy tắc).
 * Không đổi kết quả quy tắc; chỉ là căn cứ chuyên môn để người làm giải trình.
 */
export function RuleGuidelineHint({ ruleCode, text, onOpen }: { ruleCode: string | null | undefined; text?: string | null; onOpen?: (q: string) => void }) {
  const { lib, docs, updates } = useGuidelineData();
  if (!lib || !ruleCode) return null;
  const groups = groupsForRule(lib, ruleCode);
  const outdated = outdatedDocsIn(text, docs);
  if (!groups.length && !outdated.length) return null;
  return (
    <div className="bhyt-guideline-hint">
      {outdated.map((d) => <p key={d.no} className="subline"><span className="status-badge warning">Văn bản đã bị thay</span> {d.no}{d.status === "partial" ? " bị thay một phần" : " hết hiệu lực"} bởi {d.replacedBy}{d.scope ? ` (${d.scope})` : ""}. Khi giải trình, dẫn văn bản mới.</p>)}
      {groups.map((g) => {
        const pending = pendingUpdatesFor(g, updates);
        return (
          <div key={g.id} className="subline">
            <strong>Phác đồ Bộ Y tế ({g.name}):</strong> {g.current}
            {pending.length ? <><br /><span className="status-badge warning">Đã có văn bản mới</span> {pending.map((u) => u.doc_no).join(", ")}: nội dung chi tiết đang cập nhật, đối chiếu văn bản mới trước khi giải trình.</> : null}
            {(() => { const t = templateFor(g, ruleCode); return <><br /><strong>{t.fits ? "Giải trình mẫu" : "Giải trình mẫu chung"}</strong> (điền chỗ trong ngoặc vuông{t.fits ? "" : ", ghi đúng mục, trang của văn bản"}): <span className="bhyt-template">{t.text}</span> <CopyButton text={t.text} /></>; })()}
            {onOpen ? <> <button type="button" className="link-button" onClick={() => onOpen(g.name)}>Xem đầy đủ phác đồ</button></> : null}
          </div>
        );
      })}
    </div>
  );
}
