// Đối chiếu khóa tiêu chí trình duyệt gửi lên (mã tiêu chí như 1.1.1-01, hoặc mã CSDL khi trùng mã) về đúng tiêu chí của kỳ.
// Chỉ nhận tiêu chí nằm trong phạm vi kỳ; một khóa khớp nhiều hơn một tiêu chí trong phạm vi thì bỏ (không đoán), trình duyệt sẽ báo lỗi.
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type DetailCandidate = { id: string; code: string };

export function resolveDetailKeys<T extends DetailCandidate>(keys: string[], candidates: T[], inScope: Set<string>): Map<string, T> {
  const byId = new Map<string, T>();
  const byCode = new Map<string, T[]>();
  for (const c of candidates) {
    if (!inScope.has(c.id)) continue;
    byId.set(c.id, c);
    const arr = byCode.get(c.code) ?? []; arr.push(c); byCode.set(c.code, arr);
  }
  const out = new Map<string, T>();
  for (const k of keys) {
    if (UUID_RE.test(k)) { const c = byId.get(k); if (c) out.set(k, c); continue; }
    const arr = byCode.get(k);
    if (arr && arr.length === 1) out.set(k, arr[0]);
  }
  return out;
}

/** Tách khóa hợp lệ: mã CSDL hoặc mã tiêu chí (chữ, số, dấu chấm, gạch; tối đa 40 ký tự). */
export function cleanDetailKeys(raw: unknown, max: number): { ids: string[]; codes: string[]; keys: string[] } {
  const arr: unknown[] = Array.isArray(raw) ? raw : [];
  const keys = Array.from(new Set(arr.map((x) => String(x ?? "").trim()).filter((x) => x && x.length <= 40 && (UUID_RE.test(x) || /^[0-9A-Za-z.\-_]+$/.test(x))))).slice(0, max);
  return { keys, ids: keys.filter((k) => UUID_RE.test(k)), codes: keys.filter((k) => !UUID_RE.test(k)) };
}
