/**
 * Phân vùng các quy tắc LIÊN NGƯỜI BỆNH theo KHÓA NGHIỆP VỤ do MÁY CHỦ tính (cùng hàm với quy tắc), để kết quả không phụ thuộc cách chia lô
 * và không còn "bỏ qua vì quá 3,5 MB":
 *  - bedshared  (giường ghép + lượt giường): khóa = mã giường vật lý (physicalBedKey) — mỗi giường độc lập.
 *  - capacity   (công suất giường): khóa = khoa chuẩn hóa; khoa quá lớn → chia theo CỬA SỔ NGÀY có "sở hữu" ngày (own_from/own_to).
 *  - exam       (công khám/bàn khám): khóa = tập mã người chỉ định/thực hiện nối nhau (union-find) — một bàn khám không bị tách.
 *  - limit      (hạn mức toàn viện FACILITY_DAY): khóa = ngày y lệnh của dòng khớp hạn mức.
 * Dòng thuộc nhiều họ được gửi trong từng họ riêng; mỗi họ chỉ nhận phát hiện của chính các quy tắc của họ (lọc ở máy chủ) nên không đếm trùng.
 */
import { limitMatches, normDeptKey, type ReviewLimit, type ReviewLine } from "./bhyt-review-engine";
import { isBed, isExam } from "./bhyt-inpatient-rules";
import { isAdminExamLine } from "./bhyt-admin-rules";
import { maNhomKind } from "./bhyt-ma-nhom";
import { isFoldingBedCode, physicalBedKey } from "./bhyt-bed-code";
export type CrossIndexEntry = { r: string; /** Khóa người bệnh của dòng thuộc chuyên đề khoảng cách (INTERVAL_*). */ q?: string; p?: string; b?: string; /** Ngày bắt đầu / kết thúc (gồm cả ngày kết thúc) của đoạn giường — để chia giường quá lớn theo cửa sổ ngày KHÔNG làm mất chồng lấn qua nửa đêm. */ bs?: string; be?: string; d?: string; e?: string[]; x?: string; s?: string; n?: number; /** Ngày y lệnh của dòng công khám (để chia nhóm bàn khám quá lớn theo ngày — quy tắc công khám tính độc lập từng ngày). */ y?: string };
export type PartFamily = "bedshared" | "capacity" | "exam" | "limit" | "interaction" | "interval";
export type PartItem = { family: PartFamily; srcs: string[]; own?: { from: string; to: string } };

export const CROSS_MAX_ROWS = 6000;
const DAY = 86_400_000;
const addDay = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const validDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Gom các nhóm độc lập vào các lượt ≤ maxBytes (first-fit theo khóa đã sắp xếp → kết quả xác định). Nhóm lớn hơn maxBytes trả riêng để xử lý tiếp. */
function pack(groups: [string, string[]][], size: (r: string) => number, maxBytes: number, maxRows: number): { bins: string[][]; oversize: [string, string[]][] } {
  const bins: string[][] = []; const oversize: [string, string[]][] = [];
  let cur: string[] = []; let curBytes = 0;
  for (const g of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    const b = g[1].reduce((n, r) => n + size(r), 0);
    if (b > maxBytes || g[1].length > maxRows) { oversize.push(g); continue; }
    if (cur.length && (curBytes + b > maxBytes || cur.length + g[1].length > maxRows)) { bins.push(cur); cur = []; curBytes = 0; }
    cur.push(...g[1]); curBytes += b;
  }
  if (cur.length) bins.push(cur);
  return { bins, oversize };
}

/** Chia một khoa quá lớn thành các cửa sổ ngày liên tiếp [a,e]; mỗi cửa sổ chứa MỌI dòng giao với nó và chỉ "sở hữu" các ngày a..e. */
export function windowDept(entries: CrossIndexEntry[], size: (r: string) => number, maxBytes: number, maxRows = CROSS_MAX_ROWS): { items: { srcs: string[]; own: { from: string; to: string } }[]; unsplittable: string | null } {
  const ok = entries.filter((e) => validDay(e.s));
  const span = (e: CrossIndexEntry) => ({ s: e.s!, t: addDay(e.s!, Math.max(1, Math.ceil(e.n ?? 1)) - 1) });
  const sorted = ok.map((e) => ({ e, ...span(e), b: size(e.r) })).sort((x, y) => (x.s < y.s ? -1 : x.s > y.s ? 1 : 0));
  if (!sorted.length) return { items: [], unsplittable: null };
  const last = sorted.reduce((m, x) => (x.t > m ? x.t : m), sorted[0].t);
  const items: { srcs: string[]; own: { from: string; to: string } }[] = [];
  let a = sorted[0].s;
  while (a <= last) {
    const activeAtA = sorted.filter((x) => x.s <= a && x.t >= a);
    const base = activeAtA.reduce((n, x) => n + x.b, 0);
    if (base > maxBytes || activeAtA.length > maxRows) return { items, unsplittable: `ngày ${a} một mình đã vượt giới hạn` };
    const startsOn = new Map<string, { bytes: number; rows: number }>();
    for (const x of sorted) if (x.s > a) { const prev = startsOn.get(x.s) ?? { bytes: 0, rows: 0 }; startsOn.set(x.s, { bytes: prev.bytes + x.b, rows: prev.rows + 1 }); }
    let end = a; let bytes = base; let rows = activeAtA.length;
    for (;;) {
      const nxt = addDay(end, 1); if (nxt > last) break;
      const add = startsOn.get(nxt) ?? { bytes: 0, rows: 0 };
      if (bytes + add.bytes > maxBytes || rows + add.rows > maxRows) break;
      bytes += add.bytes; rows += add.rows; end = nxt;
    }
    items.push({ srcs: sorted.filter((x) => x.s <= end && x.t >= a).map((x) => x.e.r), own: { from: a, to: end } });
    a = addDay(end, 1);
  }
  return { items, unsplittable: null };
}

/** Chia MỘT giường vật lý quá lớn thành các cửa sổ theo ngày bắt đầu (own); mỗi cửa sổ gồm mọi dòng giao với [own.from, ngày kết thúc xa nhất của dòng được sở hữu]. */
export function planBedWindows(entries: CrossIndexEntry[], size: (r: string) => number, maxBytes: number, maxRows = CROSS_MAX_ROWS): { items: { srcs: string[]; own: { from: string; to: string } }[]; noStart: string[]; unsplittable: string | null } {
  const ok = entries.filter((e) => validDay(e.bs)).map((e) => ({ r: e.r, s: e.bs!, t: validDay(e.be) && e.be! >= e.bs! ? e.be! : e.bs!, b: size(e.r) })).sort((x, y) => (x.s < y.s ? -1 : x.s > y.s ? 1 : x.r < y.r ? -1 : 1));
  const noStart = entries.filter((e) => !validDay(e.bs)).map((e) => e.r);
  const items: { srcs: string[]; own: { from: string; to: string } }[] = [];
  let i = 0;
  while (i < ok.length) {
    const a = ok[i].s;
    // Ứng viên kết thúc: các ngày bắt đầu phân biệt kể từ a (cửa sổ luôn kết thúc tại ranh giới ngày bắt đầu); chọn dài nhất còn vừa giới hạn.
    const startDays = [...new Set(ok.slice(i).map((x) => x.s))];
    let best = -1; let bestSrcs: string[] = [];
    for (let c = 0; c < startDays.length; c++) {
      const e = startDays[c];
      const owned = ok.filter((x) => x.s >= a && x.s <= e);
      const reach = owned.reduce((m, x) => (x.t > m ? x.t : m), e);
      const srcs = ok.filter((x) => x.s <= reach && x.t >= a);
      const bytes = srcs.reduce((n, x) => n + x.b, 0);
      if (bytes > maxBytes || srcs.length > maxRows) break;
      best = c; bestSrcs = srcs.map((x) => x.r);
    }
    if (best < 0) return { items, noStart, unsplittable: `ngày ${a} một mình đã vượt giới hạn một lượt` };
    const to = startDays[best];
    items.push({ srcs: bestSrcs, own: { from: a, to } });
    while (i < ok.length && ok[i].s <= to) i++;
  }
  return { items, noStart, unsplittable: null };
}

export function planCross(index: CrossIndexEntry[], size: (src: string) => number, maxBytes = 3_500_000, maxRows = CROSS_MAX_ROWS): { items: PartItem[]; skipped: { family: PartFamily; reason: string }[] } {
  const items: PartItem[] = []; const skipped: { family: PartFamily; reason: string }[] = [];
  const by = (pick: (e: CrossIndexEntry) => string | undefined) => { const m = new Map<string, string[]>(); for (const e of index) { const k = pick(e); if (k) (m.get(k) ?? m.set(k, []).get(k)!).push(e.r); } return [...m]; };
  const push = (family: PartFamily, bins: string[][]) => { for (const srcs of bins) items.push({ family, srcs: [...new Set(srcs)] }); };

  // Each patient is indivisible; oversize patients are explicitly reported, never silently split.
  { const { bins, oversize } = pack(by(e => e.p), size, maxBytes, maxRows); push("interaction", bins); for (const [, rows] of oversize) skipped.push({ family: "interaction", reason: `Một nhóm người bệnh (${rows.length} dòng) vượt giới hạn; chưa đánh giá liên lượt đầy đủ` }); }
  // interval: một người bệnh không bị tách giữa các lượt (khoảng cách giữa các đợt cần thấy mọi đợt của người đó)
  { const { bins, oversize } = pack(by(e => e.q), size, maxBytes, maxRows); push("interval", bins); for (const [, rows] of oversize) skipped.push({ family: "interval", reason: `Một người bệnh có ${rows.length} dòng thuộc chuyên đề khoảng cách, vượt giới hạn một lượt` }); }
  // bedshared
  {
    const { bins, oversize } = pack(by((e) => e.b), size, maxBytes, maxRows); push("bedshared", bins);
    for (const [k] of oversize) {
      // Giường ghép/lượt giường tính độc lập từng ngày y lệnh → một giường quá lớn chia theo ngày (mỗi ngày nằm trọn trong một phân vùng).
      // Cửa sổ ngày CÓ SỞ HỮU theo ngày bắt đầu: mỗi dòng thuộc đúng một cửa sổ; cửa sổ mang theo mọi dòng giao với các ngày của dòng mình sở hữu (kể cả qua nửa đêm).
      const es = index.filter((e) => e.b === k);
      const w = planBedWindows(es, size, maxBytes, maxRows);
      for (const it of w.items) items.push({ family: "bedshared", srcs: [...new Set(it.srcs)], own: it.own });
      if (w.noStart.length) { // dòng không có ngày bắt đầu: chỉ ghi nhận thiếu dữ liệu — vẫn phải vừa giới hạn, nếu không thì báo bỏ qua có lý do
        const nb = [...new Set(w.noStart)].reduce((n, r) => n + size(r), 0);
        if (nb > maxBytes || new Set(w.noStart).size > maxRows) skipped.push({ family: "bedshared", reason: `Giường ${k.split("|").pop()}: quá nhiều dòng không có ngày bắt đầu để gửi trong một lượt` });
        else items.push({ family: "bedshared", srcs: [...new Set(w.noStart)] });
      }
      if (w.unsplittable) skipped.push({ family: "bedshared", reason: `Giường ${k.split("|").pop()}: ${w.unsplittable}` });
    }
  }
  // limit (theo ngày)
  { const { bins, oversize } = pack(by((e) => e.x), size, maxBytes, maxRows); push("limit", bins); for (const [k] of oversize) skipped.push({ family: "limit", reason: `Ngày ${k}: số dòng thuộc hạn mức toàn viện vượt giới hạn một lượt` }); }
  // exam: union-find theo mã người
  {
    const parent = new Map<string, string>();
    const find = (x: string): string => { let p = parent.get(x) ?? x; if (p !== x) { p = find(p); parent.set(x, p); } return p; };
    const rows = index.filter((e) => e.e?.length);
    for (const e of rows) { for (const k of e.e!) if (!parent.has(k)) parent.set(k, k); for (const k of e.e!.slice(1)) { const a = find(e.e![0]), b = find(k); if (a !== b) parent.set(b, a); } }
    const m = new Map<string, string[]>(); const byRoot = new Map<string, CrossIndexEntry[]>();
    for (const e of rows) { const k = find(e.e![0]); (m.get(k) ?? m.set(k, []).get(k)!).push(e.r); (byRoot.get(k) ?? byRoot.set(k, []).get(k)!).push(e); }
    const { bins, oversize } = pack([...m], size, maxBytes, maxRows); push("exam", bins);
    for (const [k] of oversize) {
      // Thành phần liên thông quá lớn: công khám tính độc lập từng ngày → chia theo ngày (mỗi ngày giữ đủ mọi dòng của thành phần trong ngày đó).
      const es = byRoot.get(k)!; const days = new Map<string, string[]>();
      let noDay = false; for (const e of es) { if (!e.y) { noDay = true; break; } (days.get(e.y) ?? days.set(e.y, []).get(e.y)!).push(e.r); }
      if (noDay) { skipped.push({ family: "exam", reason: `Nhóm bàn khám/bác sĩ "${k}" có quá nhiều dòng để gửi trong một lượt` }); continue; }
      const dp = pack([...days], size, maxBytes, maxRows); push("exam", dp.bins);
      for (const [d] of dp.oversize) skipped.push({ family: "exam", reason: `Công khám ngày ${d} của nhóm bàn khám/bác sĩ "${k}" vượt giới hạn một lượt` });
    }
  }
  // capacity: theo khoa; khoa quá lớn chia theo cửa sổ ngày có sở hữu
  {
    const depts = new Map<string, CrossIndexEntry[]>(); for (const e of index) if (e.d) (depts.get(e.d) ?? depts.set(e.d, []).get(e.d)!).push(e);
    const groups: [string, string[]][] = [...depts].map(([k, es]) => [k, es.map((e) => e.r)]);
    const { bins, oversize } = pack(groups, size, maxBytes, maxRows); push("capacity", bins);
    for (const [k] of oversize) {
      const w = windowDept(depts.get(k)!, size, maxBytes, maxRows);
      for (const it of w.items) items.push({ family: "capacity", srcs: [...new Set(it.srcs)], own: it.own });
      if (w.unsplittable) skipped.push({ family: "capacity", reason: `Khoa "${k}": ${w.unsplittable}` });
    }
  }
  return { items, skipped };
}

/** Số dòng gốc (`__SRC_ROW`) rút từ line_id `R<dòng>-<vân tay>`; không có → null (dòng không thể ánh xạ về file). */
export const srcOfLineId = (id: string | undefined | null): string | null => { const m = /^R(.+)-[^-]+$/.exec(id ?? ""); return m ? m[1] : null; };

/** Máy chủ: chỉ mục khóa phân vùng cho từng dòng, dùng CÙNG hàm/điều kiện với quy tắc (khoa đã ánh xạ theo cấu hình tổ chức). `normLines`/`bedLines` song song theo chỉ số. */
export function buildCrossIndex(normLines: ReviewLine[], bedLines: ReviewLine[], facilityLimits: ReviewLimit[], intervalCodes: ReadonlySet<string> = new Set(), intervalLine?: (l: ReviewLine) => boolean): CrossIndexEntry[] {
  const out: CrossIndexEntry[] = [];
  normLines.forEach((l, i) => {
    const r = srcOfLineId(l.line_id); if (!r) return;
    const e: CrossIndexEntry = { r };
    const bl = bedLines[i];
    if (isBed(l)) {
      if (l.bed_code && !isFoldingBedCode(l.bed_code)) {
        const b = physicalBedKey(l.bed_code, bl.department, bl.bed_department);
        if (b) {
          e.b = b;
          const st = (l.order_at ?? l.order_date)?.slice(0, 10), en = (l.result_at ?? l.result_date)?.slice(0, 10);
          if (validDay(st)) { e.bs = st; e.be = validDay(en) && en >= st ? en : st; }
        }
      }
      const bd = l.bed_department !== undefined ? l.bed_department : l.department;
      if (l.order_date && bd) { e.d = normDeptKey(bd); e.s = l.order_date; e.n = Math.max(1, Math.ceil(l.quantity ?? 1)); }
    }
    if ((isExam(l) || isAdminExamLine(l)) && l.order_date) {
      const keys = [l.ordering_staff, l.performing_staff].map((x) => String(x ?? "").trim().toLowerCase()).filter(Boolean);
      if (keys.length) { e.e = [...new Set(keys)]; e.y = l.order_date.slice(0, 10); }
    }
    if (l.order_date && facilityLimits.some((m) => limitMatches(m, l))) e.x = l.order_date;
    const p = (l.patient_code ?? "").trim().toLowerCase();
    const kind = maNhomKind(l.group_code);
    if (p && !/^(0+|unknown|null|undefined|n\/a|-)$/.test(p) && (kind === "DRUG" || kind === "UNKNOWN")) e.p = p;
    const pq = (l.patient_code ?? "").trim().toLowerCase();
    // Dòng thuộc chuyên đề khoảng cách LUÔN được gửi: đủ mã người bệnh + ngày → gom theo người bệnh; thiếu một trong hai → gom theo hồ sơ để engine ghi "chưa đánh giá được" (không để rơi ra ngoài rồi hiện Đạt).
    if (intervalCodes.has(l.item_code.trim().toLowerCase()) || intervalLine?.(l)) e.q = pq ? `p|${pq}` : `n|${(l.case_ref ?? "").trim().toLowerCase()}`; // có mã người bệnh → gom theo người bệnh (kể cả thiếu ngày, để cùng hồ sơ không bị tách); không có → gom theo hồ sơ
    if (e.b || e.d || e.e || e.x || e.p || e.q) out.push(e);
  });
  return out;
}
