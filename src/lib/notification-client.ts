// Đồng bộ thông báo là truy vấn nặng (vài giây). Dùng chung một lần chạy đang bay + giãn tối thiểu 5 phút giữa các lần
// (lưu ở sessionStorage) để mở trang/chuyển trang không kích hoạt lại; chuông thông báo vẫn lấy danh sách mới từ DB.
const MIN_SYNC_GAP_MS = 5 * 60_000;
const SYNC_KEY = "qarica.notifSyncAt";
type SyncResult = { created: number; candidates: number; warnings: string[] };
let inflight: Promise<SyncResult> | null = null;

export async function syncNotifications(options: { force?: boolean } = {}): Promise<SyncResult> {
  if (inflight) return inflight;
  try {
    const last = Number(window.sessionStorage.getItem(SYNC_KEY) || 0);
    if (!options.force && last && Date.now() - last < MIN_SYNC_GAP_MS) return { created: 0, candidates: 0, warnings: [] };
  } catch { /* sessionStorage có thể bị chặn */ }
  inflight = runSync().finally(() => { inflight = null; });
  return inflight;
}

async function runSync(): Promise<SyncResult> {
  const response = await fetch("/api/notifications/sync", { method: "POST", cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Không đồng bộ được thông báo.");
  try { window.sessionStorage.setItem(SYNC_KEY, String(Date.now())); } catch { /* bỏ qua */ }
  return {
    created: Number(body.created || 0),
    candidates: Number(body.candidates || 0),
    warnings: Array.isArray(body.warnings) ? body.warnings : [],
  };
}
