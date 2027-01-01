// Tìm DVKT theo tên vắn tắt bác sĩ ghi trong tường trình (ví dụ "PTNS cắt RT", "mổ KHX cổ xương đùi") và chỉ ra điểm khác
// giữa các DVKT gần giống (nội soi hay mổ mở, gây mê hay gây tê, một hay hai bên...). Hàm thuần, không đọc dữ liệu.

/** Bỏ dấu, chữ thường, chỉ giữ chữ số và khoảng trắng. */
export function normVi(s: string): string {
  return String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
/** Chữ thường, giữ dấu, thống nhất cách bỏ dấu kiểu cũ (thuỷ → thủy) để so có dấu. */
export function lowerVi(s: string): string {
  return String(s ?? "").normalize("NFC").toLowerCase()
    .replace(/o([àáảãạ])/g, (_, a) => ({ "à": "òa", "á": "óa", "ả": "ỏa", "ã": "õa", "ạ": "ọa" } as Record<string, string>)[a])
    .replace(/u([ỳýỷỹỵ])/g, (_, y) => ({ "ỳ": "ùy", "ý": "úy", "ỷ": "ủy", "ỹ": "ũy", "ỵ": "ụy" } as Record<string, string>)[y])
    .replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
}
const hasAccent = (w: string) => normVi(w) !== w;

// Chữ viết tắt hay gặp trong tường trình và tên dịch vụ trên HIS. Khóa là chữ đã bỏ dấu; chỉ mở rộng khi đứng riêng một từ.
export const SHORT_FORMS: Record<string, string> = {
  pt: "phẫu thuật", ptns: "phẫu thuật nội soi", ns: "nội soi", tt: "thủ thuật",
  khx: "kết hợp xương", cs: "cột sống", cstl: "cột sống thắt lưng", csc: "cột sống cổ", csn: "cột sống ngực",
  rt: "ruột thừa", tm: "tĩnh mạch", dm: "động mạch", gm: "gây mê", gt: "gây tê",
  tmh: "tai mũi họng", rhm: "răng hàm mặt", xq: "x quang", sa: "siêu âm", cht: "cộng hưởng từ", mri: "cộng hưởng từ",
  tc: "tử cung", ctc: "cổ tử cung", bt: "buồng trứng", tv: "thoát vị", tvb: "thoát vị bẹn", tvdd: "thoát vị đĩa đệm",
  dc: "dây chằng", dcct: "dây chằng chéo trước", dccs: "dây chằng chéo sau", mlt: "lấy thai", ttt: "thủy tinh thể",
  iol: "thủy tinh thể nhân tạo", dd: "dạ dày", dt: "đại tràng", nq: "niệu quản", tsnq: "tán sỏi niệu quản",
  xd: "xương đùi", xc: "xương chày", ct: "cắt lớp vi tính", nsdd: "nội soi dạ dày", nsdt: "nội soi đại tràng",
  tg: "tuyến giáp", ob: "ổ bụng", pq: "phế quản", vpm: "viêm phúc mạc",
};

// Từ nối bỏ qua. Không bỏ các từ trùng chữ khi bỏ dấu (cổ/có, thể/thế, tai/tại, ổ/ở, vá/và, độ/do).
const STOP = new Set(["hoặc", "của", "cho", "các", "những", "hoac", "cua", "cac", "nhung"]);
// Từ chỉ loại việc: không bắt buộc có trong tên (nhiều tên mổ mở không ghi "phẫu thuật", vd "Cắt ruột thừa đơn thuần").
const SOFT = new Set(["phau", "thuat", "thu"]);

export type ShortQuery = { core: string[]; soft: string[]; anaes: string[]; endoscopic: boolean; open: boolean };
/** Phân tích câu tìm: từ bắt buộc (core), từ phụ, vô cảm, và cách làm (nội soi / mổ mở). */
export function parseShortName(q: string): ShortQuery {
  let s = lowerVi(q);
  const open = /(^|\s)mổ (mở|hở)(\s|$)/.test(s) || /(^|\s)mo (mo|ho)(\s|$)/.test(normVi(q));
  s = s.replace(/(^|\s)mổ (mở|hở)(?=\s|$)/g, " ").replace(/(^|\s)mổ(?=\s|$)/g, " phẫu thuật ");
  const out: ShortQuery = { core: [], soft: [], anaes: [], endoscopic: false, open };
  const words: string[] = [];
  for (const w of s.split(" ").filter(Boolean)) { const exp = SHORT_FORMS[normVi(w)]; words.push(...(exp && !hasAccent(w) ? exp : w).split(" ")); }
  for (let i = 0; i < words.length; i++) {
    const w = words[i], p = normVi(w);
    if (STOP.has(w) || STOP.has(p)) continue;
    if (p === "noi" && normVi(words[i + 1] ?? "") === "soi") { out.endoscopic = true; i++; continue; }
    // Vô cảm ("gây mê", "gây tê"): không bắt buộc, có thì được cộng điểm. "gãy" (gãy xương) không phải vô cảm.
    const next = normVi(words[i + 1] ?? "");
    if (p === "gay" && w !== "gãy" && (next === "me" || next === "te")) { out.anaes.push(w, words[i + 1]); i++; continue; }
    const bucket = SOFT.has(p) ? out.soft : out.core;
    if (!bucket.includes(w)) bucket.push(w);
  }
  if (out.open) out.endoscopic = false;
  return out;
}

/** Có viết tắt hoặc chữ "mổ" trong câu tìm: nên chạy tìm theo tên vắn tắt. */
export function looksShortName(q: string): boolean {
  return /(^|\s)mổ(\s|$)/i.test(q) || normVi(q).split(" ").some((w) => Object.hasOwn(SHORT_FORMS, w));
}

// So một từ tìm với các từ của tên: từ có dấu so có dấu, từ không dấu so không dấu; từ từ 4 chữ trở lên khớp đầu từ.
function wordHit(t: string, lower: string[], plain: string[]): boolean {
  const accent = hasAccent(t);
  const words = accent ? lower : plain;
  const key = accent ? t : normVi(t);
  return words.some((w) => w === key || (key.length >= 4 && w.startsWith(key)));
}

/** Tên dịch vụ trên HIS cũng hay viết tắt ("PT KHX gãy cổ xương đùi"): mở rộng các từ viết hoa có trong bảng viết tắt. */
export function expandName(name: string): string {
  return String(name ?? "").split(/(\s+)/).map((w) => { const k = normVi(w); return /^[A-ZĐ]{2,5}$/.test(w.trim()) && Object.hasOwn(SHORT_FORMS, k) ? SHORT_FORMS[k] : w; }).join("");
}

/** Điểm khớp: null nếu không đạt (thiếu từ chính hoặc sai cách làm), ngược lại số càng lớn càng khớp. */
export function shortNameScore(name: string, sq: ShortQuery): number | null {
  const full = expandName(name);
  const lower = lowerVi(full).split(" "), plain = normVi(full).split(" ");
  const endo = /\bnoi soi\b/.test(plain.join(" "));
  if (sq.endoscopic && !endo) return null;
  if (sq.open && endo) return null;
  if (!sq.core.length) return null;
  const hit = sq.core.filter((t) => wordHit(t, lower, plain)).length;
  const ratio = hit / sq.core.length;
  if (sq.core.length <= 2 ? ratio < 1 : ratio < 0.75) return null;
  const bonus = sq.anaes.filter((t) => wordHit(t, lower, plain)).length * 0.05;
  return ratio + bonus;
}

/** Điểm nhận biết của một DVKT để phân biệt với DVKT gần giống. */
export function variantTraits(name: string, code?: string | null): string[] {
  const n = normVi(expandName(name));
  const raw = String(name ?? "");
  const out: string[] = [];
  if (/\bnoi soi\b/.test(n)) out.push(/\bho tro\b/.test(n) ? "Nội soi hỗ trợ" : "Nội soi");
  else if (/\bphau thuat\b/.test(n) && !/^(gay me|gay te|hoi suc|cham te)\b/.test(n)) out.push("Mổ mở");
  if (/\bgay (te|me) hoac gay (me|te)\b/.test(n)) out.push("Gây tê hoặc gây mê");
  else if (/_GT$/i.test(String(code ?? "")) || /\bgay te\b/.test(n)) out.push("Gây tê");
  else if (/\bgay me\b/.test(n)) out.push("Gây mê");
  if (/\brobot\b/.test(n)) out.push("Robot");
  if (/\bvi phau\b/.test(n)) out.push("Vi phẫu");
  if (/\blaser\b/.test(n)) out.push("Laser");
  if (/\b(hai|2) ben\b/.test(n)) out.push("Hai bên"); else if (/\b(mot|1) ben\b/.test(n)) out.push("Một bên");
  if (/\bgan toan phan\b/.test(n)) out.push("Gần toàn phần"); else if (/\btoan phan\b/.test(n)) out.push("Toàn phần"); else if (/\bban phan\b/.test(n)) out.push("Bán phần");
  if (/\bphuc tap\b/.test(n)) out.push("Phức tạp"); else if (/\bdon gian\b/.test(n)) out.push("Đơn giản");
  const degree = /\bdo (i{1,3}|iv)\b/.exec(n); if (degree) out.push("Độ " + degree[1].toUpperCase());
  // Ghi chú trong ngoặc của tên (vd "(chưa bao gồm khớp nhân tạo)"): giữ nguyên chữ, tối đa 40 ký tự; bỏ tên bác sĩ.
  for (const m of raw.matchAll(/\(([^()]{2,80})\)/g)) { const t = m[1].trim(); if (/^bs\b/i.test(t) || /gây (mê|tê)/i.test(t)) continue; if (!out.includes(t)) out.push(t.length > 40 ? t.slice(0, 39) + "…" : t); }
  return out.slice(0, 6);
}

// Từ chỉ cách làm hoặc mức độ: bỏ đi để gom các DVKT cùng một việc làm (cùng "họ").
const FAMILY_DROP = /\b(phau thuat|thu thuat|noi soi|ho tro|gay me|gay te|hoac|robot|vi phau|laser|mot ben|hai ben|1 ben|2 ben|gan toan phan|toan phan|ban phan|phuc tap|don gian|don thuan|do (i{1,3}|iv))\b/g;
/** Khóa "họ" của DVKT: tên đã bỏ ngoặc và các từ chỉ cách làm. Rỗng nếu còn quá ngắn để so, hoặc là dịch vụ gây mê/hồi sức riêng. */
export function familyKey(name: string): string {
  const n = normVi(expandName(String(name ?? "")).replace(/\([^()]*\)/g, " "));
  if (/^(gay me|gay te|hoi suc|gmhs|an than|cham te|dien cham|thuy cham|dien nhi cham)\b/.test(n)) return "";
  const k = n.replace(FAMILY_DROP, " ").replace(/\s+/g, " ").trim();
  return k.split(" ").length >= 2 ? k : "";
}

/** Các chữ của khóa "họ", để so họ gần nhau (vd "cắt ruột thừa" với "cắt ruột thừa + rửa bụng"). */
export function familyTokens(name: string): string[] {
  const k = familyKey(name);
  return k ? [...new Set(k.split(" ").filter((t) => t && !["va", "kem", "co", "cac", "cua", "cho", "hoac"].includes(t)))] : [];
}

export type FamilyGroup = { key: string; tokens: string[]; members: { code: string; name: string; group?: string | null }[] };
/**
 * DVKT cùng họ hoặc họ gần: cùng khóa họ trước, rồi họ mà một bên chứa đủ chữ của bên kia và chỉ hơn tối đa 2 chữ
 * (vd PTNS cắt ruột thừa ↔ Cắt ruột thừa đơn thuần ↔ PTNS cắt ruột thừa + rửa bụng). Bỏ chính nó; tối đa `max` mục.
 */
export function familySiblings(item: { code: string; name: string }, families: FamilyGroup[], max = 6): { code: string; name: string; group?: string | null }[] {
  const key = familyKey(item.name);
  if (!key) return [];
  const mine = familyTokens(item.name);
  const scored: { extra: number; m: { code: string; name: string; group?: string | null } }[] = [];
  for (const f of families) {
    let extra: number;
    if (f.key === key) extra = 0;
    else {
      const [small, big] = f.tokens.length <= mine.length ? [f.tokens, mine] : [mine, f.tokens];
      if (small.length < 2 || big.length - small.length > 2 || !small.every((t) => big.includes(t))) continue;
      extra = big.length - small.length;
    }
    for (const m of f.members) if (m.code !== item.code) scored.push({ extra, m });
  }
  const seen = new Set<string>();
  return scored.sort((a, b) => a.extra - b.extra || a.m.name.length - b.m.name.length || a.m.code.localeCompare(b.m.code))
    .filter((x) => !seen.has(x.m.code) && (seen.add(x.m.code), true)).slice(0, max).map((x) => x.m);
}

/** "03. NHI KHOA" → "Chương Nhi khoa": để phân biệt hai DVKT trùng tên ở hai chương (vd PTNS cắt ruột thừa chương Nhi và chương PTNS). */
export function chapterLabel(group: string | null | undefined): string {
  const t = String(group ?? "").replace(/^\s*[0-9IVXLC]+\s*[.)-]?\s*/i, "").trim();
  if (!t) return "";
  const low = t.toLocaleLowerCase("vi");
  return "Chương " + low.charAt(0).toLocaleUpperCase("vi") + low.slice(1);
}

export type ShortNameCandidate = { code: string; name: string; via?: string | null };
/** Xếp hạng ứng viên theo tên vắn tắt. Dịch vụ gây mê, hồi sức, châm tê đi kèm chỉ đưa lên khi câu tìm có nhắc tới. */
export function rankShortName<T extends ShortNameCandidate>(q: string, pool: T[], limit = 12): (T & { score: number })[] {
  const sq = parseShortName(q);
  if (!sq.core.length) return [];
  const asksSupport = sq.anaes.length > 0 || sq.core.some((t) => ["hồi", "hoi", "châm", "cham", "gmhs"].includes(t));
  const best = new Map<string, T & { score: number }>();
  for (const c of pool) {
    let s = shortNameScore(c.name, sq);
    if (s === null) continue;
    if (!asksSupport && /^(gay me|gay te|hoi suc|gmhs|an than|cham te|dien cham|thuy cham|dien nhi cham)\b/.test(normVi(c.name))) continue;
    if (c.via) s -= 0.001; // tên HIS chỉ là đường dẫn tới mục danh mục: ưu tiên tên trong danh mục khi điểm bằng nhau
    const prev = best.get(c.code);
    if (!prev || s > prev.score) best.set(c.code, { ...c, score: s });
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.name.length - b.name.length || a.code.localeCompare(b.code)).slice(0, limit);
}
