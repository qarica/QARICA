// Dự báo tồn kho từ lịch sử xuất dùng (hàm thuần, chỉ gợi ý - không tự đặt hàng, không đổi tồn).
// FEFO vẫn do allocateFefo/sortLotsFefo quyết định khi xuất; ở đây chỉ ước tính tốc độ dùng.

export type ForecastMovement = { code: string; type: string; delta: number | string; date: string };
export type ItemForecast = { dailyUsage: number; daysLeft: number | null; suggestedOrder: number; issues: number };

export const FORECAST_WINDOW_DAYS = 60;
export const FORECAST_COVER_DAYS = 30;
export const FORECAST_MIN_ISSUES = 2;

function dayNumber(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

/** Gom lượng xuất dùng (ISSUE) trong cửa sổ gần đây theo mã vật tư. */
export function summarizeIssues(movements: ForecastMovement[], today: string, windowDays = FORECAST_WINDOW_DAYS): Map<string, { quantity: number; issues: number }> {
  const t = dayNumber(today);
  const out = new Map<string, { quantity: number; issues: number }>();
  if (t === null) return out;
  for (const m of movements) {
    if (m.type !== "ISSUE") continue;
    const d = dayNumber(m.date);
    const q = Math.abs(Number(m.delta));
    if (d === null || !Number.isFinite(q) || q <= 0 || d > t || t - d >= windowDays) continue;
    const cur = out.get(m.code) ?? { quantity: 0, issues: 0 };
    cur.quantity += q;
    cur.issues += 1;
    out.set(m.code, cur);
  }
  return out;
}

/** Ước tính cho một vật tư. Chưa đủ dữ liệu (ít hơn FORECAST_MIN_ISSUES lần xuất) thì không dự báo. */
export function forecastItem(input: { total: number; minStock: number; quantity: number; issues: number; windowDays?: number; coverDays?: number }): ItemForecast {
  const windowDays = input.windowDays ?? FORECAST_WINDOW_DAYS;
  const coverDays = input.coverDays ?? FORECAST_COVER_DAYS;
  if (input.issues < FORECAST_MIN_ISSUES || input.quantity <= 0) return { dailyUsage: 0, daysLeft: null, suggestedOrder: 0, issues: input.issues };
  const dailyUsage = input.quantity / windowDays;
  const total = Math.max(0, input.total);
  const daysLeft = Math.floor(total / dailyUsage);
  const suggestedOrder = Math.max(0, Math.ceil(dailyUsage * coverDays + Math.max(0, input.minStock) - total));
  return { dailyUsage, daysLeft, suggestedOrder, issues: input.issues };
}

/** Chỉ hiện cảnh báo khi sắp hết (<= coverDays) hoặc cần đặt thêm. */
export function forecastNeedsAttention(f: ItemForecast, coverDays = FORECAST_COVER_DAYS): boolean {
  return f.daysLeft !== null && (f.daysLeft <= coverDays || f.suggestedOrder > 0);
}
