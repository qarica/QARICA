"use client";
import type { InternalAuditType } from "@/lib/internal-audit-types";

export type ScoringItem = { id: string; content: string; group_id: string | null };
export type ScoringGroup = { id: string; name: string };
export type ScoreResult = "PASS" | "FAIL" | "PARTIAL" | "NA";

// QTKT dùng đúng nhãn biểu mẫu giấy Có / Không / Sai (lưu vẫn là PASS / FAIL / PARTIAL của engine audit).
export function scoringLabels(auditType: InternalAuditType) {
  return auditType === "QTKT_NOI_TRU"
    ? { options: [{ value: "PASS", label: "Có" }, { value: "FAIL", label: "Không" }, { value: "PARTIAL", label: "Sai" }] as const, passAll: "Chấm Có cho mục còn trống", passGroup: "Có cả nhóm" }
    : { options: [{ value: "PASS", label: "Đạt" }, { value: "PARTIAL", label: "Đạt một phần" }, { value: "FAIL", label: "Không đạt" }, { value: "NA", label: "Không áp dụng" }] as const, passAll: "Chấm Đạt cho mục còn trống", passGroup: "Đạt cả nhóm" };
}

export function HsbaScoringList({
  auditType,
  items,
  groups,
  results,
  notes,
  loading,
  disabled,
  emptyText,
  onResults,
  onNotes,
}: {
  auditType: InternalAuditType;
  items: ScoringItem[];
  groups: ScoringGroup[];
  results: Record<string, ScoreResult>;
  notes: Record<string, string>;
  loading?: boolean;
  disabled?: boolean;
  emptyText: string;
  onResults: (next: Record<string, ScoreResult>) => void;
  onNotes: (next: Record<string, string>) => void;
}) {
  const labels = scoringLabels(auditType);
  const gridStyle = { "--score-cols": labels.options.length } as React.CSSProperties;
  const gradedCount = items.filter((i) => results[i.id]).length;
  const failCount = items.filter((i) => results[i.id] === "FAIL" || results[i.id] === "PARTIAL").length;

  // Structural grouping uses group_id only.
  const byGroup = new Map<string | null, ScoringItem[]>();
  for (const item of items) byGroup.set(item.group_id, [...(byGroup.get(item.group_id) || []), item]);
  const grouped = groups.map((g) => ({ id: g.id, name: g.name, items: byGroup.get(g.id) || [] })).filter((g) => g.items.length);
  const ungrouped = byGroup.get(null) || [];
  if (ungrouped.length) grouped.push({ id: "__ungrouped__", name: "Chưa phân nhóm", items: ungrouped });

  // "Chấm đạt hết": chỉ điền các tiêu chí còn trống, giữ nguyên mục đã chấm (kể cả ngoại lệ đã ghi lỗi).
  function passAll(target: ScoringItem[]) {
    const next = { ...results };
    for (const item of target) if (!next[item.id]) next[item.id] = "PASS";
    onResults(next);
  }
  // Tick cả cột trong nhóm: đặt mọi tiêu chí về một kết quả; bấm lại khi đã chọn hết thì bỏ chọn cột đó.
  function setColumn(target: ScoringItem[], value: ScoreResult, allOn: boolean) {
    const next = { ...results };
    for (const item of target) {
      if (allOn) delete next[item.id];
      else next[item.id] = value;
    }
    onResults(next);
  }
  function clearAll() {
    onResults({});
    onNotes({});
  }

  return (
    <div className="hsba-score" aria-busy={loading}>
      {items.length ? (
        <div className="hsba-score-toolbar">
          <div className="hsba-score-progress" role="status">
            <strong>{gradedCount}/{items.length}</strong> tiêu chí đã chấm
            {failCount ? <span className="hsba-score-fail-count"> · {failCount} chưa đạt</span> : null}
            <span className="hsba-score-bar" aria-hidden="true"><span style={{ width: `${Math.round((gradedCount / items.length) * 100)}%` }} /></span>
          </div>
          <div className="hsba-score-actions">
            <button type="button" className="button small primary" onClick={() => passAll(items)} disabled={disabled || gradedCount === items.length}>{labels.passAll}</button>
            <button type="button" className="button small secondary" onClick={clearAll} disabled={disabled || !gradedCount}>Xóa chấm</button>
          </div>
        </div>
      ) : null}
      {loading ? <div className="empty-state compact">Đang tải tiêu chí...</div> : null}
      {!loading && grouped.map((group) => {
        const groupGraded = group.items.filter((i) => results[i.id]).length;
        return (
          <section className="hsba-score-group" key={group.id}>
            {(
              <div className="hsba-score-group-head">
                <strong>{group.name}</strong>
                <span className="hsba-score-group-count">{groupGraded}/{group.items.length}</span>
                <button type="button" className="button small primary" onClick={() => passAll(group.items)} disabled={disabled || groupGraded === group.items.length}>{labels.passGroup}</button>
              </div>
            )}
            <div className="hsba-score-grid-head" style={gridStyle} aria-hidden="true">
              <span>Tiêu chí</span>
              {labels.options.map((option) => <span key={option.value} className={`hsba-score-col is-${option.value.toLowerCase()}`}>{option.label}</span>)}
            </div>
            <div className="hsba-score-all-row" style={gridStyle} role="group" aria-label="Chọn tất cả tiêu chí trong nhóm">
              <span className="hsba-score-all-label">Chọn tất cả</span>
              {labels.options.map((option) => {
                const allOn = group.items.length > 0 && group.items.every((i) => results[i.id] === option.value);
                return (
                  <button
                    type="button"
                    key={option.value}
                    className={`hsba-score-col-all hsba-score-cell is-${option.value.toLowerCase()}${allOn ? " active" : ""}`}
                    disabled={disabled}
                    aria-pressed={allOn}
                    aria-label={`${option.label} cho tất cả tiêu chí trong nhóm`}
                    title={allOn ? `Bỏ chọn "${option.label}" cả nhóm` : `Chọn "${option.label}" cho tất cả tiêu chí trong nhóm`}
                    onClick={() => setColumn(group.items, option.value, allOn)}
                  >
                    <span className="hsba-score-radio" aria-hidden="true" />
                    <span className="hsba-score-cell-label">{option.label}</span>
                  </button>
                );
              })}
            </div>
            {group.items.map((item, index) => {
              const current = results[item.id];
              return (
                <div className={`hsba-score-item${current ? ` is-${current.toLowerCase()}` : ""}`} key={item.id}>
                  <div className="hsba-score-row" style={gridStyle} role="radiogroup" aria-label={`Kết quả: ${item.content}`}>
                    <div className="hsba-score-title"><span className="hsba-score-no">{index + 1}</span><span>{item.content}</span></div>
                    {labels.options.map((option) => (
                      <label key={option.value} className={`hsba-score-cell is-${option.value.toLowerCase()}${current === option.value ? " active" : ""}`}>
                        <input
                          type="radio"
                          name={`score-${item.id}`}
                          value={option.value}
                          disabled={disabled}
                          checked={current === option.value}
                          onChange={() => onResults({ ...results, [item.id]: option.value })}
                        />
                        <span className="hsba-score-radio" aria-hidden="true" />
                        <span className="hsba-score-cell-label">{option.label}</span>
                      </label>
                    ))}
                  </div>
                  {current === "FAIL" || current === "PARTIAL" ? (
                    <input
                      className="input hsba-score-note"
                      placeholder="Mô tả lỗi cụ thể..."
                      aria-label={`Ghi chú lỗi: ${item.content}`}
                      disabled={disabled}
                      value={notes[item.id] || ""}
                      onChange={(e) => onNotes({ ...notes, [item.id]: e.target.value })}
                    />
                  ) : null}
                </div>
              );
            })}
          </section>
        );
      })}
      {!loading && !items.length ? <div className="empty-state compact">{emptyText}</div> : null}
    </div>
  );
}
