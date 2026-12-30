// Điều kiện thanh toán BHYT theo văn bản gốc, dùng chung cho Danh mục kỹ thuật, Tra cứu TT23 và Tra cứu nhanh (chỉ đọc, thuần hàm).
//  - DVKT: Danh mục 1 (điều kiện, tỷ lệ, mức giá) và Danh mục 2 (điều kiện) của TT 35/2016/TT-BYT, hợp nhất tại 17/VBHN-BYT (đã sửa bởi TT 39/2024/TT-BYT).
//  - Thuốc: cột Ghi chú Phụ lục I TT 20/2022/TT-BYT và danh mục thuốc đông y, thuốc từ dược liệu (TT 05/2015/TT-BYT, hợp nhất 2025).
// Ghép theo TÊN (văn bản không có mã): kết quả là gợi ý đối chiếu, không phải kết luận xuất toán.
import { DVKT_PAY_ITEMS, type DvktPayItem } from "./bhyt-dvkt-pay-conditions.generated";
import { DRUG_PAY_ITEMS, type DrugPayItem } from "./bhyt-drug-pay-conditions.generated";
import { dm3Match } from "./bhyt-payment-condition-rules";
import { DVKT_PAY_SOURCE, DVKT_PAY_DM_LABEL, DRUG_PAY_SOURCE, STAR_DRUG_NOTE, type DrugPayHit } from "./bhyt-pay-conditions-meta";

export { DVKT_PAY_SOURCE, DVKT_PAY_DM_LABEL, DRUG_PAY_SOURCE, STAR_DRUG_NOTE };
export type { DrugPayHit };

export type { DvktPayItem, DrugPayItem };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Chuẩn hóa tên kỹ thuật: bỏ dấu, viết đầy đủ các chữ tắt hay gặp (CLVT, CHT, DSA). */
export const dvktKey = (s: string) => ` ${norm(s)} `.replace(/ clvt /g, " cat lop vi tinh ").replace(/ cht /g, " cong huong tu ").replace(/ mri /g, " cong huong tu ").replace(/ ct scanner /g, " cat lop vi tinh ").replace(/\s+/g, " ").trim();


type Rule = (k: string, chapter: string) => boolean;
const has = (k: string, re: RegExp) => re.test(` ${k} `);
const CT = / cat lop vi tinh /;
const MRI = / cong huong tu /;
/** Mục có tên nhóm hoặc tên khác cách viết trong TT23: luật riêng. Mục không có ở đây ghép theo tên (mọi từ của tên mục có trong tên kỹ thuật). */
const RULES: Record<string, Rule> = {
  "1-1": (k) => has(k, / loc mau cap cuu /),
  "1-2": (k) => has(k, / tam dieu tri /) && has(k, / bong /) && !has(k, / (hoi suc|cap cuu) /),
  "1-3": (k) => has(k, CT) && has(k, / 1 32 (day|lat) /),
  "1-4": (k) => has(k, CT) && has(k, / 64 (128 |day den 128 )?(day|lat) /),
  "1-5": (k) => has(k, CT) && has(k, / 256 /),
  "1-7": (k) => has(k, / pet ct /),
  "1-8": (k) => has(k, / tong phan tich te bao mau ngoai vi /) && has(k, / tu dong hoan toan /),
  "1-9": (k) => has(k, / bnp /) && !has(k, / (pro bnp|probnp) /),
  "1-10": (k) => has(k, / (cea|afp|alpha fetoprotein|ca 125|ca 19 9|ca 15 3|ca 72 4|psa|cyfra 21 1|nse|pro grp|progrp|he4|scc) /),
  "1-11": (k) => has(k, / crp /),
  "1-12": (k) => has(k, / pro ?calcitonin /),
  "1-13": (k) => has(k, / liqui ?prep /),
  "1-15": (k) => has(k, / robot /) && has(k, / (phau thuat|noi soi) /),
  "2-1": (k) => has(k, / picco /),
  "2-3": (k) => has(k, / hap phu /) && has(k, / resin /),
  "2-4": (k) => has(k, / (hdf|hemodiafiltration|tham tach sieu loc mau) /),
  "2-6": (k) => has(k, / noi khi quan /) && has(k, / cua hut /),
  "2-10": (k) => has(k, / noi khi quan /) && has(k, / (2|hai) nong /),
  "2-8": (k) => has(k, / dien nao do video /),
  "2-13": (k) => has(k, / tiem (noi )?(khop|gan|diem bam gan|canh cot song|ngoai mang cung) /),
  "2-16": (k) => has(k, / tam dieu tri /) && has(k, / bong /) && has(k, / (hoi suc|cap cuu) /),
  "2-17": (k) => has(k, / oxy cao ap /),
  "2-18": (_k, ch) => ch === "17",
  "2-39": (k) => has(k, / tap nuot /),
  "2-40": (k) => has(k, / (bon xoay|be suc) /),
  "2-41": (k) => has(k, / botulinum /) && has(k, / bang quang /),
  "2-42": (k) => has(k, / botulinum /) && has(k, / (co cung|diem van dong) /),
  "2-45": (k, ch) => ch === "08" && has(k, / (cham|cuu|dien cham|thuy cham|on cham|hao cham|nhi cham|dien mang cham) /) && !has(k, / cham (soc|te) /),
  "2-46": (k) => has(k, / cham te /),
  "2-47": (k) => has(k, / sieu am tim /) && has(k, / can am /),
  "2-48": (k) => has(k, / sieu am tim qua thuc quan /),
  "2-49": (k) => has(k, / (sieu|siem) am /) && has(k, / tim /) && has(k, / (4d|3d 4d) /),
  "2-51": (k) => has(k, / (ivus|ffr|sieu am trong long mach|du tru luu luong|sieu am noi mach) /),
  "2-52": (k) => has(k, / sieu am doppler /) && has(k, / (mach|dong mach|tinh mach|xuyen so) /) && !has(k, / tim /),
  "2-53": (k) => has(k, CT) && has(k, / dong mach vanh /),
  "2-59": (k) => has(k, MRI) && has(k, / tim bam sinh /) && has(k, / (tiem|tuong phan) /),
  "2-60": (k) => has(k, MRI) && has(k, / tim bam sinh /) && !has(k, / (tiem|tuong phan) /),
  "2-61": (k) => has(k, MRI) && has(k, / tim /) && has(k, / suc cang /),
  "2-62": (k) => has(k, MRI) && has(k, / gan /) && has(k, / dac hieu mo /),
  "2-63": (k) => has(k, MRI) && has(k, / co tim /),
  "2-64": (k) => has(k, MRI) && has(k, / dong mach vanh /),
  "2-66": (k) => has(k, / chup (va can thiep )?dong mach vanh /) && !has(k, CT) && !has(k, MRI),
  "2-75": (k) => has(k, / giai trinh tu gen(e)? /),
  "2-83": (k) => has(k, / (pro bnp|probnp) /),
  "2-84": (k) => has(k, / hba1c /),
  "2-85": (k) => has(k, / clostridium /),
  "2-86": (k) => has(k, / cmv /) && has(k, / (real ?time|pcr) /),
  "2-87": (k) => has(k, / hbv /) && has(k, / tai luong /),
  "2-88": (k) => has(k, / hcv /) && has(k, / tai luong /),
  "2-89": (k) => has(k, / (helicobacter|h pylori) /) && has(k, / nuoi cay /),
  "2-100": (k) => has(k, / scc /),
  "2-101": (_k, ch) => ch === "25",
  "2-104": (k) => has(k, / lap trinh may tao nhip /),
  "2-109": (k) => has(k, / doppler tim /) || (has(k, / sieu am doppler /) && has(k, / tim /) && !has(k, / thai /)),
};
const STOP = new Set(["cac", "dich", "vu", "ky", "thuat", "dvkt", "bang", "va", "cho", "de", "tren", "trong", "hoac", "khac", "mau"]);
const itemKey = (it: DvktPayItem) => `${it.dm}-${it.stt}`;
const ITEMS = DVKT_PAY_ITEMS.map((it) => ({ it, key: itemKey(it), words: dvktKey(it.name).split(" ").filter((w) => w.length >= 2 && !STOP.has(w)) }));

/** Chương TT23 lấy từ mã PL1 ("18.151" → "18", "1.133" → "01"). */
export const tt23Chapter = (code: string | null | undefined) => { const m = String(code ?? "").trim().match(/^(\d{1,2})\./); return m ? m[1].padStart(2, "0") : ""; };

/**
 * Mục Danh mục 1, 2 áp cho một kỹ thuật. `names` gồm tên TT23 và các tên khác (tên trên HIS, tên giá).
 * Mục 65 Danh mục 2 ("Chụp cộng hưởng từ khác") chỉ áp khi kỹ thuật cộng hưởng từ không thuộc mục cộng hưởng từ nào khác.
 */
export function matchDvktPayConditions(names: (string | null | undefined)[], code?: string | null): DvktPayItem[] {
  const keys = [...new Set(names.filter((n): n is string => !!n && !!n.trim()).map(dvktKey))];
  if (!keys.length) return [];
  const ch = tt23Chapter(code);
  // Danh mục 3 (quỹ tạm thời chưa thanh toán) đứng trước: dịch vụ giải trình tự gene thuộc Danh mục 3 không lấy điều kiện chung của mục 75, 94 Danh mục 2.
  const inDm3 = names.some((n) => !!dm3Match(n));
  const hit = ITEMS.filter(({ it, key, words }) => {
    if (key === "2-65") return false;
    if (inDm3 && it.dm === 2 && (it.stt === 75 || it.stt === 94)) return false;
    const rule = RULES[key];
    if (rule) return keys.some((k) => rule(k, ch));
    return words.length > 0 && keys.some((k) => { const set = new Set(k.split(" ")); return words.every((w) => set.has(w)); });
  }).map((x) => x.it);
  const mriOther = !hit.some((h) => h.dm === 2 && h.stt >= 59 && h.stt <= 64) && keys.some((k) => has(k, MRI) && /^(chup|cong huong tu)/.test(k));
  if (mriOther) { const it = DVKT_PAY_ITEMS.find((x) => x.dm === 2 && x.stt === 65); if (it) hit.push(it); }
  return hit.sort((a, b) => a.dm - b.dm || a.stt - b.stt);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Thuốc: ghép theo tên hoạt chất (bỏ phần trong ngoặc, dấu cách, muối hay gặp), không theo mã vì mã thuốc trên HIS/XML không phải
// lúc nào cũng là số thứ tự TT 20/2022.

const SALT = / (natri|kali|calci|magnesi|hydroclorid|hcl|dihydrat|monohydrat|trihydrat|sulfat|acetat|tartrat|maleat|fumarat|mesylat|besylat|succinat|phosphat|citrat|clorid|bromid|muoi natri|disodium|sodium|potassium) /g;
export const drugKey = (s: string) => ` ${norm(s.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\*/g, " "))} `.replace(SALT, " ").replace(/\s+/g, "");
const parts = (s: string) => s.replace(/\([^)]*\)/g, " ").split("+").filter((x) => x.trim()).length;
const DRUG_IDX = DRUG_PAY_ITEMS.map((d) => ({ d, key: drugKey(d.name), parts: parts(d.name) }));
const routeKey = (s: string) => norm(s);

/**
 * Ghi chú điều kiện thanh toán cho một thuốc theo tên hoạt chất (tên trong danh mục thuốc của cơ sở). Có `route` thì ưu tiên dòng
 * cùng đường dùng; dòng khác đường dùng vẫn trả kèm lời nhắc vì ghi chú trong văn bản gốc gắn theo từng dòng đường dùng.
 */
export function matchDrugPayConditions(active: string | null | undefined, route?: string | null, list?: DrugPayItem["list"]): DrugPayHit[] {
  const k = drugKey(active ?? "");
  if (k.length < 4) return [];
  const np = parts(active ?? "");
  let found = DRUG_IDX.filter((x) => (!list || x.d.list === list) && x.key === k);
  // Tên của cơ sở dài hơn (thêm muối, dạng bào chế) thì vẫn nhận, nhưng phải cùng số hoạt chất: "Amlodipin + valsartan" không lấy ghi chú của "Amlodipin".
  if (!found.length && k.length >= 6) found = DRUG_IDX.filter((x) => (!list || x.d.list === list) && x.key.length >= 6 && x.parts === np && k.startsWith(x.key));
  const r = routeKey(route ?? "");
  const out = found.map(({ d }) => {
    const dr = routeKey(d.route);
    const same = !r || !dr || r.split(" ").some((w) => w.length >= 3 && dr.includes(w));
    return { ...d, route_note: same ? null : `Ghi chú này ghi cho đường dùng “${d.route}”, thuốc của cơ sở dùng đường “${route}”.` };
  });
  const sameRoute = out.filter((o) => !o.route_note);
  return sameRoute.length ? sameRoute : out;
}

export const isStarDrug = (name: string | null | undefined) => /\*\s*(\)|$|\s)/.test(String(name ?? "").trim()) && !/\(\*\)/.test(String(name ?? ""));

/** Tìm trong danh mục ghi chú theo chữ gõ vào (tên hoạt chất), dùng cho Tra cứu nhanh khi thuốc chưa có trong danh mục của cơ sở. */
export function searchDrugPayConditions(q: string, limit = 12): DrugPayItem[] {
  const k = norm(q);
  if (k.length < 3) return [];
  return DRUG_PAY_ITEMS.filter((d) => norm(d.name).includes(k)).slice(0, limit);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Tra cứu nhanh: thuốc trong danh mục thuốc của cơ sở (bhyt_reference_items, kind DRUG_CATALOG) kèm điều kiện thanh toán.

export type DrugCatalogRow = { code: string | null; name: string | null; attrs: Record<string, unknown> | null };
export type DrugLookupRoute = { route: string; hits: DrugPayHit[] };
export type DrugLookupItem = { code: string; active: string; brands: string[]; his_names: string[]; routes: DrugLookupRoute[]; star: boolean };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
/** Gộp các dòng danh mục thuốc theo hoạt chất, lọc theo chữ gõ vào (mã, hoạt chất, tên thuốc, tên trên HIS). */
export function drugLookup(rows: DrugCatalogRow[], q: string, limit = 8): DrugLookupItem[] {
  if (norm(q).length < 3) return [];
  return drugCatalogList(rows, q).slice(0, limit);
}

/** Cả danh mục thuốc của cơ sở gộp theo hoạt chất (chữ rỗng = tất cả), xếp theo tên hoạt chất. Dùng cho màn Danh mục thuốc. */
export function drugCatalogList(rows: DrugCatalogRow[], q = ""): DrugLookupItem[] {
  const needle = norm(q);
  const by = new Map<string, DrugLookupItem & { routeSet: Set<string> }>();
  for (const r of rows) {
    const variants = (Array.isArray(r.attrs?.variants) ? r.attrs!.variants : []) as Record<string, unknown>[];
    const vs = variants.length ? variants : [{}];
    for (const v of vs) {
      const active = str(v.active_ingredient) || str(r.name);
      const fields = [str(r.code), active, str(r.name), str(v.name), str(v.his_name), str(v.his_code), str(v.bhyt_code)];
      if (needle && !fields.some((f) => f && norm(f).includes(needle))) continue;
      const key = drugKey(active) || norm(active);
      const cur = by.get(key) ?? { code: str(v.bhyt_code) || str(r.code), active, brands: [], his_names: [], routes: [], star: false, routeSet: new Set<string>() };
      if (str(v.name) && !cur.brands.includes(str(v.name))) cur.brands.push(str(v.name));
      if (str(v.his_name) && !cur.his_names.includes(str(v.his_name))) cur.his_names.push(str(v.his_name));
      cur.routeSet.add(str(v.route));
      cur.star = cur.star || isStarDrug(active);
      by.set(key, cur);
    }
  }
  return [...by.values()].sort((a, b) => a.active.localeCompare(b.active, "vi")).map(({ routeSet, ...d }) => {
    const ydct = /^05/.test(d.code);
    const routes = [...routeSet].map((route) => ({ route: route || "—", hits: matchDrugPayConditions(d.active, route || null, ydct ? "YDCT" : "TT20") }));
    return { ...d, routes };
  });
}
