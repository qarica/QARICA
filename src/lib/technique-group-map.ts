import { normHeader } from "./technique-sources";

// Bảng "chương → khoa" nạp từ Excel để chia kỹ thuật hàng loạt. Hàm thuần, khớp theo tên/mã do tổ chức tự cung cấp (không hard-code).
export type GroupDeptMapResult = {
  pairs: { group_name: string; department_ids: string[] }[];
  unmatched_groups: string[];
  unmatched_departments: string[];
  rows: number;
};

const GROUP_HEADERS = ["chuong", "nhom", "ten chuong", "chuong nhom", "chuyen khoa", "nhom ky thuat", "chuong ky thuat"];
const DEPT_HEADERS = ["khoa", "ten khoa", "khoa phong", "khoa thuc hien", "ma khoa", "khoa phu trach", "khoa/phong"];
const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50 };

function romanToNumber(s: string): number | null {
  if (!/^[ivxl]+$/.test(s)) return null;
  let n = 0;
  for (let i = 0; i < s.length; i++) { const v = ROMAN[s[i]], next = ROMAN[s[i + 1]] ?? 0; n += v < next ? -v : v; }
  return n;
}
/** "02. NỘI KHOA", "Chương II. Nội khoa", "II" → { num, name } (name đã bỏ số/ "chương", chuẩn hóa không dấu). */
export function splitGroupLabel(label: string): { num: number | null; name: string } {
  const k = normHeader(label);
  const m = k.match(/^(?:chuong\s+)?(\d{1,2}|[ivxl]{1,5})(?:\s*[.\-:)]\s*|\s+|$)(.*)$/);
  if (!m) return { num: null, name: k };
  const num = /^\d+$/.test(m[1]) ? Number(m[1]) : romanToNumber(m[1]);
  return { num, name: m[2].trim() };
}
const splitList = (v: string) => v.split(/[;,\n\r/|]+/).map((x) => x.trim()).filter(Boolean);

export function parseGroupDeptMap(
  sheets: { name: string; rows: unknown[][] }[],
  groups: string[],
  departments: { id: string; name: string; code?: string | null; short_name?: string | null }[],
): GroupDeptMapResult {
  const gInfo = groups.map((g) => ({ g, ...splitGroupLabel(g) }));
  const deptKeys = departments.map((d) => ({ id: d.id, keys: [d.name, d.code, d.short_name].filter(Boolean).map((x) => normHeader(String(x))) }));
  const found = new Map<string, Set<string>>();
  const badG = new Set<string>(), badD = new Set<string>();
  let rowCount = 0;

  const matchGroup = (raw: string): string | null => {
    const s = splitGroupLabel(raw);
    const byName = gInfo.filter((x) => x.name && x.name === s.name);
    if (byName.length === 1) return byName[0].g;
    if (s.num !== null && (!s.name || !byName.length)) { const byNum = gInfo.filter((x) => x.num === s.num); if (byNum.length === 1 && (!s.name || byNum[0].name.includes(s.name) || s.name.includes(byNum[0].name))) return byNum[0].g; }
    if (s.name.length >= 4) { const part = gInfo.filter((x) => x.name.includes(s.name) || s.name.includes(x.name)); if (part.length === 1) return part[0].g; }
    return null;
  };
  const matchDept = (raw: string): string | null => {
    const k = normHeader(raw);
    if (!k) return null;
    const exact = deptKeys.filter((d) => d.keys.includes(k));
    if (exact.length === 1) return exact[0].id;
    if (k.length >= 4) { const part = deptKeys.filter((d) => d.keys.some((x) => x.includes(k) || k.includes(x))); if (part.length === 1) return part[0].id; }
    return null;
  };

  for (const sh of sheets) {
    let hi = -1, gi = -1, di = -1;
    for (let i = 0; i < Math.min(sh.rows.length, 15) && hi < 0; i++) {
      const norm = (sh.rows[i] ?? []).map((c) => normHeader(String(c ?? "")));
      const g = norm.findIndex((c) => GROUP_HEADERS.includes(c)), d = norm.findIndex((c, idx) => idx !== g && DEPT_HEADERS.includes(c));
      if (g >= 0 && d >= 0) { hi = i; gi = g; di = d; }
    }
    if (hi < 0) continue;
    let lastGroup = "";
    for (const r of sh.rows.slice(hi + 1)) {
      const gRaw = String(r?.[gi] ?? "").trim() || lastGroup, dRaw = String(r?.[di] ?? "").trim();
      if (String(r?.[gi] ?? "").trim()) lastGroup = gRaw;
      if (!gRaw || !dRaw) continue;
      rowCount++;
      const group = matchGroup(gRaw);
      if (!group) { badG.add(gRaw); continue; }
      for (const item of splitList(dRaw)) {
        const id = matchDept(item) ?? matchDept(dRaw);
        if (id) found.set(group, (found.get(group) ?? new Set()).add(id)); else badD.add(item);
      }
    }
  }
  return { pairs: [...found.entries()].map(([group_name, ids]) => ({ group_name, department_ids: [...ids] })), unmatched_groups: [...badG], unmatched_departments: [...badD], rows: rowCount };
}
