// Hoãn thông báo (chỉ trên trình duyệt của người dùng): ẩn khỏi danh sách chuông đến một thời điểm.
// Không đổi trạng thái đã đọc/chưa đọc trên máy chủ và không xoá gì.
export const SNOOZE_KEY = "qarica.notification.snooze.v1";
export type SnoozeMap = Record<string, number>;

export function pruneSnooze(map: SnoozeMap, now: number): SnoozeMap {
  const out: SnoozeMap = {};
  for (const [id, until] of Object.entries(map)) if (Number.isFinite(until) && until > now) out[id] = until;
  return out;
}
export function isSnoozed(map: SnoozeMap, id: string, now: number): boolean {
  return (map[id] ?? 0) > now;
}
/** Hoãn đến 8h sáng hôm sau (giờ máy người dùng). */
export function nextMorning(now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  return d.getTime();
}
export function readSnooze(now: number): SnoozeMap {
  try {
    const raw = JSON.parse(window.localStorage.getItem(SNOOZE_KEY) || "{}");
    return raw && typeof raw === "object" ? pruneSnooze(raw as SnoozeMap, now) : {};
  } catch { return {}; }
}
export function writeSnooze(map: SnoozeMap): void {
  try { window.localStorage.setItem(SNOOZE_KEY, JSON.stringify(map)); } catch { /* trình duyệt chặn lưu: bỏ qua */ }
}
