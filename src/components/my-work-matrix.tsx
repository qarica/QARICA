import Link from "next/link";
import { formatDate } from "@/lib/format";
import { EISENHOWER_ACTION, EISENHOWER_LABEL, EISENHOWER_QUADRANTS, EISENHOWER_TONE, workRowQuadrant, type EisenhowerQuadrant } from "@/lib/eisenhower";
import { CollapsibleStrip } from "@/components/collapsible-strip";
import type { MyWorkKanbanRow } from "@/components/my-work-kanban";

const CARD_CAP = 20;

/** Ma trận Eisenhower (Quan trọng × Khẩn cấp) cho việc ĐANG MỞ — cùng dữ liệu và bộ lọc với danh sách. Chỉ xem, thẻ là liên kết mở việc. */
export function MyWorkMatrix({ rows, today }: { rows: MyWorkKanbanRow[]; today: string }) {
  const open = rows.filter((r) => !r.isDone);
  const groups: Record<EisenhowerQuadrant, MyWorkKanbanRow[]> = { P1: [], P2: [], P3: [], P4: [] };
  for (const r of open) groups[workRowQuadrant(r.priority, r.dueDate, today)].push(r);
  for (const q of EISENHOWER_QUADRANTS) groups[q].sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
  return (
    <div>
      <p className="mx-note">Quan trọng = ưu tiên Cao/Khẩn; Khẩn cấp = đã quá hạn hoặc hạn trong 2 ngày tới. Chỉ tính việc đang mở.</p>
      <div className="mx-board" aria-label="Ma trận Eisenhower">
        {EISENHOWER_QUADRANTS.map((q) => {
          const items = groups[q];
          const shown = items.slice(0, CARD_CAP);
          return (
            <section key={q} className={`kb-col mx-col tone-${EISENHOWER_TONE[q]}`} aria-label={`${EISENHOWER_LABEL[q]}: ${items.length} việc`}>
              <header className="kb-col-head">
                <strong>{q} · {EISENHOWER_LABEL[q]}</strong>
                <span className="kb-count">{items.length}</span>
              </header>
              <div className="mx-action">{EISENHOWER_ACTION[q]}</div>
              <div className="kb-cards">
                {shown.map((r) => (
                  <Link key={r.key} href={r.href} className={`kb-card ${r.isOverdue ? "late" : ""}`}>
                    <span className="kb-title">{r.title}</span>
                    <span className="kb-meta">{r.typeLabel}</span>
                    <span className="kb-foot">
                      <span className={`status-badge ${r.priorityTone}`}>{r.priorityLabel}</span>
                      <span className="kb-due">{r.dueDate ? `Hạn ${formatDate(r.dueDate)}` : "Chưa có hạn"}</span>
                    </span>
                  </Link>
                ))}
                {!shown.length ? <div className="kb-empty">Không có việc</div> : null}
                {items.length > shown.length ? <div className="kb-more">và {items.length - shown.length} việc nữa — xem ở dạng Danh sách</div> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Ma trận thu gọn: 4 ô (P1–P4) hiển thị cạnh danh sách — số việc đang mở + việc gần hạn nhất; bấm để mở ma trận đầy đủ. */
export function MyWorkMatrixMini({ rows, today, href }: { rows: MyWorkKanbanRow[]; today: string; href: string }) {
  const open = rows.filter((r) => !r.isDone);
  const groups: Record<EisenhowerQuadrant, MyWorkKanbanRow[]> = { P1: [], P2: [], P3: [], P4: [] };
  for (const r of open) groups[workRowQuadrant(r.priority, r.dueDate, today)].push(r);
  for (const q of EISENHOWER_QUADRANTS) groups[q].sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
  if (!open.length) return null;
  return (
    <CollapsibleStrip id="eisenhower-mini" title="Ma trận Eisenhower" hint="Quan trọng × Khẩn cấp">
    <div className="mx-mini" aria-label="Ma trận Eisenhower thu gọn">
      {EISENHOWER_QUADRANTS.map((q) => {
        const first = groups[q][0];
        return (
          <Link key={q} href={href} className={`mx-mini-cell tone-${EISENHOWER_TONE[q]}`} title={`${EISENHOWER_LABEL[q]} — ${EISENHOWER_ACTION[q]}`}>
            <span className="mx-mini-head"><b>{q}</b><span>{EISENHOWER_LABEL[q]}</span><em>{groups[q].length}</em></span>
            <span className="mx-mini-next">{first ? `${first.title}${first.dueDate ? ` · ${formatDate(first.dueDate)}` : ""}` : "Không có việc"}</span>
          </Link>
        );
      })}
    </div>
    </CollapsibleStrip>
  );
}
