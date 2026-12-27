"use client";

import { useEffect, useMemo, useState } from "react";
import { loadGuidelineLibrary, mergeDocs, groupsForRule, outdatedDocsIn, docKey, type GuidelineDocUpdate, type GuidelineGroup, type GuidelineLibrary } from "@/lib/byt-guideline-library";

let updatesCache: Promise<GuidelineDocUpdate[]> | null = null;
function loadUpdates(force = false): Promise<GuidelineDocUpdate[]> {
  if (force || !updatesCache) {
    updatesCache = fetch("/api/byt-guideline-updates").then(async (r) => (r.ok ? ((await r.json()).updates ?? []) : [])).catch(() => []);
  }
  return updatesCache;
}

/** Thư viện phác đồ (nạp khi cần) gộp với văn bản mới quản trị viên nhập. */
export function useGuidelineData() {
  const [lib, setLib] = useState<GuidelineLibrary | null>(null);
  const [updates, setUpdates] = useState<GuidelineDocUpdate[]>([]);
  const [tick, setTick] = useState(0);
  useEffect(() => { let on = true; void loadGuidelineLibrary().then((l) => { if (on) setLib(l); }); return () => { on = false; }; }, []);
  useEffect(() => { let on = true; void loadUpdates(tick > 0).then((u) => { if (on) setUpdates(u); }); return () => { on = false; }; }, [tick]);
  const docs = useMemo(() => (lib ? mergeDocs(lib.docs, updates) : []), [lib, updates]);
  return { lib, updates, docs, reload: () => setTick((t) => t + 1) };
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
            {g.template ? <><br /><strong>Giải trình mẫu</strong> (điền chỗ trong ngoặc vuông): <span className="bhyt-template">{g.template}</span> <CopyButton text={g.template} /></> : null}
            {onOpen ? <> <button type="button" className="link-button" onClick={() => onOpen(g.name)}>Xem đầy đủ phác đồ</button></> : null}
          </div>
        );
      })}
    </div>
  );
}
