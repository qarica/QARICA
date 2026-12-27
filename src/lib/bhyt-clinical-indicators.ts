import type { ReviewLine } from "./bhyt-review-engine";
import { maNhomKind } from "./bhyt-ma-nhom";

/**
 * Chỉ số quản trị lâm sàng tính từ file XML/HIS theo phác đồ Bộ Y tế hiện hành (thư viện Phác đồ BYT).
 * Chạy tại trình duyệt trên các dòng đã đọc; chỉ trả số đếm (không mã người bệnh, không giá trị ô) để có thể lưu cùng báo cáo của lô.
 * Đơn vị đếm là hồ sơ (MA_LK). Nhóm bệnh lấy theo mã bệnh chính (mã đầu tiên của cột ICD).
 * Đây là số liệu tham khảo cho quản trị lâm sàng, không phải quy tắc xuất toán: file chỉ là một đợt, nên hồ sơ thiếu xét nghiệm trong file có thể đã làm ở đợt trước.
 */
export type ClinicalIndicator = {
  id: string;
  /** Mã nhóm trong thư viện Phác đồ BYT (để hiện văn bản căn cứ hiện hành và mở phác đồ). */
  group: string;
  label: string;
  population: string;
  /** Số hồ sơ đánh giá được. */
  denom: number;
  /** Số hồ sơ đạt. */
  num: number;
  /** Hồ sơ thuộc nhóm nhưng thiếu dữ liệu để đánh giá (vd thiếu giờ y lệnh). */
  unassessable: number;
  note: string;
};
export type ClinicalIndicatorSummary = { version: 1; cases: number; items: ClinicalIndicator[] };

export const fold = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();

const T = {
  hba1c: /\bhba1c\b|\bhb a1c\b|hemoglobin a1c|glycat/,
  creat: /creatinin|\begfr\b/,
  culture: /\bcay\b.*\bmau\b|\bmau\b.*\bcay\b|hemocult|blood culture/,
  bnp: /\bbnp\b|probnp|nt pro ?bnp/,
  echo: /sieu am (doppler )?tim|sieu am tim/,
  cbc: /tong phan tich te bao mau|cong thuc mau|huyet do|\bhematocrit\b|\bhct\b/,
  thyroid: /\btsh\b|\bft4\b|\bft3\b/,
  dxa: /mat do xuong|\bdxa\b|\bdexa\b/,
  electro: /dien giai|\bkali\b|ion do|\bk\+/,
};
/** Hoạt chất kháng sinh thường gặp (so trên tên thuốc đã bỏ dấu). */
const ANTIBIOTIC = /cef|amoxi|ampicil|penicil|oxacil|piperacil|tazobac|sulbactam|clavul|imipenem|meropenem|ertapenem|doripenem|vancomy|teicoplan|linezol|daptomy|gentami|amikac|tobramy|netilmi|ciproflo|levoflo|moxiflo|ofloxa|azithro|clarithro|erythromy|roxithro|spiramy|doxycy|minocy|tigecy|metronid|tinidaz|clindamy|lincomy|colistin|polymyxin|fosfomy|cotrimox|sulfamethox|trimethoprim|rifamp|nitrofur|aztreonam/;

type Case = { main: Set<string>; names: string[]; drugs: string[]; inpatient: boolean; times: { name: string; at: string | null; drug: boolean }[] };
const mainOf = (icd: string | null | undefined) => (icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase().replace(/\./g, "")).find(Boolean) ?? "";
// MA_NHOM 4, 5, 6 là thuốc (QĐ 130/4750); file không có MA_NHOM thì nhận theo cột liều, cách dùng, số đăng ký.
const isDrug = (l: ReviewLine) => maNhomKind(l.group_code) === "DRUG" || !!(l.drug_days || l.dose_text || l.usage_text || l.registration_number || l.route || l.dosage_form);
const INPATIENT_TYPES = new Set(["3", "4", "9"]);

function buildCases(lines: ReviewLine[]): Map<string, Case> {
  const out = new Map<string, Case>();
  for (const l of lines) {
    const key = (l.visit_id || l.case_ref || "").trim();
    if (!key) continue;
    const c = out.get(key) ?? { main: new Set<string>(), names: [], drugs: [], inpatient: false, times: [] };
    const m = mainOf(l.icd); if (m) c.main.add(m);
    const name = fold(l.item_name);
    const drug = isDrug(l);
    (drug ? c.drugs : c.names).push(name);
    if (INPATIENT_TYPES.has(String(l.visit_type ?? "").trim()) || l.inpatient_admit_date) c.inpatient = true;
    c.times.push({ name, at: l.order_at || l.exec_at || null, drug });
    out.set(key, c);
  }
  return out;
}
const inGroup = (c: Case, prefixes: string[]) => [...c.main].some((m) => prefixes.some((p) => m.startsWith(p)));
const hasTest = (c: Case, re: RegExp) => c.names.some((n) => re.test(n));

type Def = { id: string; group: string; label: string; population: string; icd: string[]; inpatient?: boolean; note: string } & (
  | { kind: "has"; tests: RegExp[]; all?: boolean }
  | { kind: "cultureBeforeAbx" }
);

export const INDICATOR_DEFS: Def[] = [
  { id: "dtd_hba1c", group: "dai-thao-duong-tip-2-va-dtd-chung", kind: "has", tests: [T.hba1c], icd: ["E10", "E11", "E12", "E13", "E14"], label: "Có xét nghiệm HbA1c", population: "Hồ sơ đái tháo đường (E10–E14)", note: "Phác đồ ghi HbA1c mỗi 3 tháng khi theo dõi. File chỉ là một đợt khám, nên hồ sơ thiếu HbA1c có thể đã làm trong 3 tháng trước." },
  { id: "dtd_creat", group: "dai-thao-duong-tip-2-va-dtd-chung", kind: "has", tests: [T.creat], icd: ["E10", "E11", "E12", "E13", "E14"], label: "Có xét nghiệm creatinin", population: "Hồ sơ đái tháo đường (E10–E14)", note: "Phác đồ ghi ure, creatinin mỗi lần khám; metformin ngừng khi eGFR dưới 30." },
  { id: "nkh_culture", group: "nhiem-khuan-huyet-nhiem-khuan-nang", kind: "has", tests: [T.culture], icd: ["A40", "A41"], label: "Có cấy máu", population: "Hồ sơ nhiễm khuẩn huyết (A40, A41)", note: "Phác đồ ghi cấy máu rồi dùng kháng sinh phổ rộng đường tĩnh mạch ngay trong giờ đầu." },
  { id: "nkh_culture_first", group: "nhiem-khuan-huyet-nhiem-khuan-nang", kind: "cultureBeforeAbx", icd: ["A40", "A41"], label: "Cấy máu trước liều kháng sinh đầu tiên", population: "Hồ sơ nhiễm khuẩn huyết có cả cấy máu và kháng sinh, có giờ y lệnh", note: "So giờ y lệnh cấy máu với giờ y lệnh kháng sinh sớm nhất trong file. Kháng sinh nhận theo tên hoạt chất." },
  { id: "vp_culture_first", group: "viem-phoi-cong-dong-nhiem-khuan-ho-hap-duoi", kind: "cultureBeforeAbx", inpatient: true, icd: ["J13", "J14", "J15", "J16", "J17", "J18"], label: "Cấy máu trước liều kháng sinh đầu tiên", population: "Hồ sơ viêm phổi nội trú có cả cấy máu và kháng sinh, có giờ y lệnh", note: "Phác đồ ghi cấy máu 2 vị trí 2 chai trước kháng sinh ở người nhập viện." },
  { id: "suytim_bnp", group: "suy-tim", kind: "has", tests: [T.bnp, T.echo], icd: ["I50"], label: "Có NT-proBNP/BNP hoặc siêu âm tim", population: "Hồ sơ suy tim (I50)", note: "Phác đồ chẩn đoán suy tim bằng NT-proBNP/BNP và siêu âm tim, phân loại theo EF." },
  { id: "dengue_cbc", group: "sot-xuat-huyet-dengue", kind: "has", tests: [T.cbc], icd: ["A97"], label: "Có công thức máu (hematocrit, tiểu cầu)", population: "Hồ sơ sốt xuất huyết Dengue (A97, theo danh mục ICD-10 hiện hành)", note: "Phác đồ theo dõi hematocrit và tiểu cầu; ra viện khi Hct ổn, tiểu cầu tăng." },
  { id: "giap_tsh", group: "benh-tuyen-giap", kind: "has", tests: [T.thyroid], icd: ["E03", "E05"], label: "Có TSH hoặc FT4/FT3", population: "Hồ sơ suy giáp, cường giáp (E03, E05)", note: "Phác đồ chẩn đoán Basedow bằng FT3/FT4 tăng, TSH giảm; suy giáp theo dõi bằng hormon tuyến giáp." },
  { id: "lx_dxa", group: "loang-xuong", kind: "has", tests: [T.dxa], icd: ["M80", "M81"], label: "Có đo mật độ xương (DXA)", population: "Hồ sơ loãng xương (M80, M81)", note: "Phác đồ chẩn đoán theo WHO bằng đo DXA cột sống thắt lưng và cổ xương đùi. Người bệnh tái khám có thể đã đo ở đợt trước." },
  { id: "stc_lab", group: "suy-than-cap-ton-thuong-than-cap", kind: "has", all: true, tests: [T.creat, T.electro], icd: ["N17"], label: "Có creatinin và điện giải (kali)", population: "Hồ sơ tổn thương thận cấp (N17)", note: "Phác đồ ghi xét nghiệm điện giải (đặc biệt kali), ure, creatinin cho mọi người bệnh." },
];

export function computeClinicalIndicators(lines: ReviewLine[]): ClinicalIndicatorSummary {
  const cases = buildCases(lines);
  const items: ClinicalIndicator[] = [];
  for (const d of INDICATOR_DEFS) {
    let denom = 0, num = 0, unassessable = 0;
    for (const c of cases.values()) {
      if (!inGroup(c, d.icd) || (d.inpatient && !c.inpatient)) continue;
      if (d.kind === "has") {
        denom++;
        if (d.all ? d.tests.every((re) => hasTest(c, re)) : d.tests.some((re) => hasTest(c, re))) num++;
        continue;
      }
      const cultures = c.times.filter((t) => !t.drug && T.culture.test(t.name));
      const abx = c.times.filter((t) => t.drug && ANTIBIOTIC.test(t.name));
      if (!cultures.length || !abx.length) continue;
      const ct = cultures.map((t) => t.at).filter((x): x is string => !!x && x.length >= 16).sort()[0];
      const at = abx.map((t) => t.at).filter((x): x is string => !!x && x.length >= 16).sort()[0];
      if (!ct || !at) { unassessable++; continue; }
      denom++;
      if (ct <= at) num++;
    }
    if (denom || unassessable) items.push({ id: d.id, group: d.group, label: d.label, population: d.population, denom, num, unassessable, note: d.note });
  }
  return { version: 1, cases: cases.size, items };
}

/** Nhận lại số liệu do trình duyệt gửi: chỉ giữ chỉ số đã biết, số nguyên không âm, nhãn lấy từ định nghĩa (không tin chuỗi gửi lên). */
export function sanitizeClinicalIndicators(raw: unknown): ClinicalIndicatorSummary | null {
  const src = raw as { cases?: unknown; items?: unknown } | null;
  if (!src || !Array.isArray(src.items)) return null;
  const n = (v: unknown) => { const x = Math.floor(Number(v)); return Number.isFinite(x) && x >= 0 ? Math.min(x, 10_000_000) : 0; };
  const items: ClinicalIndicator[] = [];
  for (const it of src.items.slice(0, 50) as Record<string, unknown>[]) {
    const d = INDICATOR_DEFS.find((x) => x.id === it?.id);
    if (!d || items.some((x) => x.id === d.id)) continue;
    const denom = n(it.denom), num = Math.min(n(it.num), denom), unassessable = n(it.unassessable);
    if (!denom && !unassessable) continue;
    items.push({ id: d.id, group: d.group, label: d.label, population: d.population, denom, num, unassessable, note: d.note });
  }
  return { version: 1, cases: n(src.cases), items };
}
