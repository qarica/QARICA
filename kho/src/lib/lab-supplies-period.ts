// Kỳ sổ kho (đã chốt / đang mở) và nhật ký sổ - hàm thuần dùng chung cho API, màn hình và test.
// KHÔNG import "@/..." ở file này (Vitest của repo không resolve alias).
import { CATEGORY_LABEL, fmtDate, type SupplyCategory } from "./lab-supplies";

export type ClosingRow = { id: string; period_start: string | null; period_end: string; note: string | null; created_at: string; created_by_name?: string };

export type PeriodView = {
  key: string;
  /** Nhãn hiển thị trong ô chọn kỳ. */
  label: string;
  /** Ngày bắt đầu (null = từ đầu sổ). */
  from: string | null;
  to: string;
  closed: boolean;
  closing: ClosingRow | null;
};

export const LEDGER_EPOCH = "2000-01-01";

export function addDaysIso(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + n)).toISOString().slice(0, 10);
}

/**
 * Các kỳ của sổ, MỚI NHẤT TRƯỚC: kỳ đang mở (sau lần chốt gần nhất, đến hôm nay) rồi các kỳ đã chốt.
 * Kỳ đã chốt bắt đầu từ period_start (nếu có) hoặc ngay sau lần chốt trước; kỳ chốt đầu tiên không có ngày bắt đầu = "từ đầu sổ".
 */
export function buildPeriods(closings: ClosingRow[], today: string): PeriodView[] {
  const asc = [...closings].sort((a, b) => a.period_end.localeCompare(b.period_end));
  const closed: PeriodView[] = asc.map((c, i) => {
    const from = c.period_start ?? (i > 0 ? addDaysIso(asc[i - 1].period_end, 1) : null);
    const range = from ? `${fmtDate(from)} → ${fmtDate(c.period_end)}` : `đến ${fmtDate(c.period_end)}`;
    return { key: `closed:${c.id}`, label: `Kỳ ${range} · đã chốt${c.note ? ` (${c.note})` : ""}`, from, to: c.period_end, closed: true, closing: c };
  });
  const last = asc[asc.length - 1];
  const openFrom = last ? addDaysIso(last.period_end, 1) : null;
  const openTo = openFrom && openFrom > today ? openFrom : today;
  const open: PeriodView = {
    key: "open",
    label: openFrom ? `Kỳ đang mở ${fmtDate(openFrom)} → nay` : "Kỳ đang mở (từ đầu sổ)",
    from: openFrom,
    to: openTo,
    closed: false,
    closing: null,
  };
  return [open, ...closed.reverse()];
}

/** Khoảng ngày để truy vấn (luôn có đủ cả 2 đầu). */
export function periodRange(p: PeriodView): { from: string; to: string } {
  return { from: p.from ?? LEDGER_EPOCH, to: p.to };
}

// ---------- Nhật ký sổ ----------
export const JOURNAL_LABEL: Record<string, string> = {
  LAB_SUPPLY_RECEIPT: "Nhập kho",
  LAB_SUPPLY_BATCH_RECEIPT: "Nhập kho (phiếu nhiều dòng)",
  LAB_SUPPLY_BATCH_ISSUE: "Xuất kho (phiếu nhiều dòng)",
  LAB_SUPPLY_STOCKTAKE: "Kiểm kê",
  LAB_SUPPLY_CLOSE_PERIOD: "Chốt kỳ",
  LAB_SUPPLY_REOPEN_PERIOD: "Mở lại kỳ",
  LAB_SUPPLY_CLOSING_START_SET: "Gán ngày bắt đầu kỳ",
  LAB_SUPPLY_EXCEL_LEDGER_IMPORT: "Nhập sổ từ Excel",
  LAB_SUPPLY_PROVISIONAL_STOCK_IMPORT: "Nhập tồn tạm từ Excel",
  LAB_SUPPLY_IMPORT_REDATE: "Chuẩn hóa ngày phiếu nhập Excel",
  LAB_SUPPLY_IMPORT_VOID: "Hủy lô nhập Excel",
  LAB_SUPPLY_ITEM_CREATE: "Tạo mặt hàng",
  LAB_SUPPLY_ITEM_UPDATE: "Sửa mặt hàng",
  LAB_SUPPLY_ITEM_IMPORT: "Nhập danh mục từ Excel",
  LAB_SUPPLY_TEST_ITEM_DELETE: "Xóa mặt hàng nhập thử",
  LAB_SUPPLY_ITEM_RECLASSIFY: "Chuyển mặt hàng sang kho khác",
};

export function journalLabel(actionType: string): string {
  return JOURNAL_LABEL[actionType] ?? actionType.replace(/^LAB_SUPPLY_/, "").replace(/_/g, " ").toLowerCase();
}

type Json = Record<string, unknown> | null | undefined;
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Mô tả ngắn của một dòng nhật ký (tiếng Việt, đủ ý để tra cứu không cần mở dữ liệu thô). */
export function journalSummary(actionType: string, oldValue: Json, newValue: Json, reason: string | null): string {
  const nv = (newValue ?? {}) as Record<string, unknown>;
  const ov = (oldValue ?? {}) as Record<string, unknown>;
  switch (actionType) {
    case "LAB_SUPPLY_CLOSE_PERIOD":
      return `Chốt kỳ đến hết ngày ${fmtDate(str(nv.period_end))}`;
    case "LAB_SUPPLY_REOPEN_PERIOD": {
      const why = str(nv.reason) || reason;
      return `Mở lại kỳ đến hết ngày ${fmtDate(str(nv.reopened_period_end))}${why ? ` - lý do: ${why}` : ""}`;
    }
    case "LAB_SUPPLY_CLOSING_START_SET":
      return `Kỳ ${fmtDate(str(nv.period_start))} → ${fmtDate(str(nv.period_end))}`;
    case "LAB_SUPPLY_IMPORT_REDATE":
      return `${str(nv.count)} phiếu: tồn đầu về ${fmtDate(str(nv.opening_date))}, phát sinh cả kỳ về ${fmtDate(str(nv.period_total_date))} (số lượng giữ nguyên)`;
    case "LAB_SUPPLY_ITEM_RECLASSIFY": {
      const cat = (v: unknown) => CATEGORY_LABEL[str(v) as SupplyCategory] ?? str(v);
      return `${str(nv.code) || str(ov.code)}: ${cat(ov.category)} → ${cat(nv.category)}${reason ? ` (${reason})` : ""}`;
    }
    case "LAB_SUPPLY_TEST_ITEM_DELETE": {
      const item = (ov.item ?? {}) as Record<string, unknown>;
      return `${str(item.code)} - ${str(item.name)}${Array.isArray(ov.movements) ? ` (kèm ${ov.movements.length} phiếu, ${Array.isArray(ov.lots) ? ov.lots.length : 0} lô; bản sao lưu trong nhật ký)` : ""}`;
    }
    default:
      return reason ?? "";
  }
}
