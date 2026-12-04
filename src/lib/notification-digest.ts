// Tóm tắt thông báo trong ngày: chỉ gom dữ liệu đã có (không đổi cron/gửi thông báo).
export type DigestInput = { title: string; priority: string; is_read: boolean; created_at: string };
export type DigestGroup = { key: string; label: string; total: number; urgent: number };
export type Digest = { total: number; urgent: number; groups: DigestGroup[] };

const URGENT = new Set(["HIGH", "URGENT", "CRITICAL"]);

/** Gom theo nhóm nghiệp vụ suy từ tiêu đề; không khớp thì vào "Khác". */
const KIND_RULES: { key: string; label: string; test: RegExp }[] = [
  { key: "overdue", label: "Quá hạn", test: /quá hạn|trễ hạn|hết hạn/i },
  { key: "due", label: "Sắp đến hạn", test: /sắp|đến hạn|nhắc/i },
  { key: "approve", label: "Chờ duyệt", test: /duyệt|phê duyệt|xác minh/i },
  { key: "assign", label: "Giao việc", test: /giao|phân công|được giao/i },
];

export function notificationKind(title: string): { key: string; label: string } {
  for (const r of KIND_RULES) if (r.test.test(title)) return { key: r.key, label: r.label };
  return { key: "other", label: "Khác" };
}

export function isSameLocalDay(iso: string, now: Date): boolean {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

/** Chỉ tính thông báo chưa đọc tạo trong ngày `now`; nhóm khẩn xếp trước. */
export function buildDailyDigest(rows: DigestInput[], now: Date = new Date()): Digest {
  const map = new Map<string, DigestGroup>();
  let total = 0;
  let urgent = 0;
  for (const r of rows) {
    if (r.is_read || !isSameLocalDay(r.created_at, now)) continue;
    const k = notificationKind(r.title);
    const g = map.get(k.key) ?? { key: k.key, label: k.label, total: 0, urgent: 0 };
    const isUrgent = URGENT.has(String(r.priority).toUpperCase());
    g.total += 1;
    if (isUrgent) { g.urgent += 1; urgent += 1; }
    total += 1;
    map.set(k.key, g);
  }
  const groups = Array.from(map.values()).sort((a, b) => b.urgent - a.urgent || b.total - a.total);
  return { total, urgent, groups };
}
