import { icdMatches } from "./bhyt-review-engine";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { isBedGroup, isDrugGroup, isSurgeryGroup } from "./bhyt-ma-nhom";
import { visitKind } from "./bhyt-data-quality";
import { qtyOf } from "./bhyt-excess";
import { normHeader } from "./technique-sources";

/**
 * Quy tắc theo tài liệu chuyên môn Bộ Y tế ban hành tháng 12/2026 (chỉ phần kiểm được bằng dữ liệu XML/HIS):
 * - QĐ 4031/QĐ-BYT ngày 25/12/2026 "Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2" (thay QĐ 5481/QĐ-BYT ngày 30/12/2020).
 * - QĐ 3848/QĐ-BYT ngày 08/12/2026 "Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue".
 * Tài liệu chuyên môn KHÔNG phải điều kiện thanh toán BHYT: mọi phát hiện ở đây chỉ là cảnh báo cần đối chiếu hồ sơ, không tính tiền (amount_at_risk = null).
 * Trang ghi theo số trang in trên tài liệu (đã đọc bản PDF gốc ngày 27/12/2026).
 */
export const QD4031 = "QĐ 4031/QĐ-BYT ngày 25/12/2026 (Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2)";
export const QD3848 = "QĐ 3848/QĐ-BYT ngày 08/12/2026 (Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue)";
export const QD4035 = "QĐ 4035/QĐ-BYT ngày 25/12/2026 (Hướng dẫn chẩn đoán và điều trị bệnh theo YHCT, kết hợp YHCT với YHHĐ, tập IV)";
const NOT_PAYMENT = "Tài liệu chuyên môn, không phải điều kiện thanh toán BHYT: chỉ cảnh báo đối chiếu hồ sơ, không tính tiền.";

export const GUIDELINE_2026_RULE_CODES: Record<string, string> = {
  DM_FRUCTOSAMINE_WITH_HBA1C: "Fructosamin cùng lần khám có HbA1c ở người bệnh ĐTĐ típ 2",
  DM_INSULIN_WITH_C_PEPTIDE: "Định lượng insulin và C-peptide cùng lần ở người bệnh ĐTĐ típ 2",
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: "Glucose máu mao mạch nội trú ở người bệnh ĐTĐ típ 2 vượt số lần/ngày theo Bảng 11.1",
  DM_ACEI_WITH_ARB: "Phối hợp thuốc ức chế men chuyển với ức chế thụ thể ở người bệnh ĐTĐ típ 2",
  DENGUE_NSAID: "Thuốc NSAID (aspirin, ibuprofen, diclofenac…) ở người bệnh sốt xuất huyết Dengue",
  DENGUE_CORTICOID_UNCOMPLICATED: "Corticoid toàn thân ở sốt xuất huyết Dengue chưa có biến chứng",
  DENGUE_ADMISSION_NO_CRITERIA: "Nhập viện sốt xuất huyết Dengue không dấu hiệu cảnh báo, dữ liệu không thấy tiêu chí nhập viện",
};

export const GUIDELINE_2026_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  DM_FRUCTOSAMINE_WITH_HBA1C: { title: GUIDELINE_2026_RULE_CODES.DM_FRUCTOSAMINE_WITH_HBA1C, todo: `${QD4031}, Bảng 2.1 (trang 18): Fructosamin máu làm "mỗi lần khám, trừ lần khám có làm HbA1c". Đối chiếu lý do làm cả hai (vd thiếu máu, bệnh hemoglobin làm HbA1c sai lệch). ${NOT_PAYMENT}` },
  DM_INSULIN_WITH_C_PEPTIDE: { title: GUIDELINE_2026_RULE_CODES.DM_INSULIN_WITH_C_PEPTIDE, todo: `${QD4031}, Bảng 2.1 (trang 18): "Làm C-peptide hoặc insulin". Đối chiếu lý do làm cả hai cùng lần (vd nghi u tiết insulin, hạ glucose máu không rõ nguyên nhân). ${NOT_PAYMENT}` },
  DM_CAPILLARY_GLUCOSE_OVER_DAILY: { title: GUIDELINE_2026_RULE_CODES.DM_CAPILLARY_GLUCOSE_OVER_DAILY, todo: `${QD4031}, Phần 11 Bảng 11.1 (trang 82), khoa thường (không phải hồi sức tích cực): ĐTĐ típ 2 không dùng thuốc 1–2 lần/ngày; dùng thuốc uống 2 lần/ngày; tiêm 2 mũi insulin hỗn hợp 3 lần/ngày; tiêm 3–4 mũi insulin 4 lần/ngày; đo thêm khi có triệu chứng hạ glucose máu; tiến triển nặng, nhiễm trùng nặng, dùng corticoid hoặc phẫu thuật thì đo ít nhất 4 lần/ngày. QARICA lấy mốc 2 lần/ngày khi ca không có insulin, 4 lần/ngày khi có insulin; bỏ qua ca có corticoid, phẫu thuật, nhiễm trùng nặng, hạ glucose máu, hôn mê/toan ceton, ĐTĐ típ 1, hồi sức. ${NOT_PAYMENT}` },
  DM_ACEI_WITH_ARB: { title: GUIDELINE_2026_RULE_CODES.DM_ACEI_WITH_ARB, todo: `${QD4031}, mục điều trị tăng huyết áp ở người bệnh ĐTĐ (trang 40): "Không phối hợp ức chế men chuyển với ức chế thụ thể". Đối chiếu y lệnh: có phải đổi thuốc trong ngày (ngừng thuốc này, bắt đầu thuốc kia) hay dùng đồng thời. ${NOT_PAYMENT}` },
  DENGUE_NSAID: { title: GUIDELINE_2026_RULE_CODES.DENGUE_NSAID, todo: `${QD3848}, mục 3.1.2 (trang 16): thuốc hạ nhiệt chỉ được dùng paracetamol đơn chất; "Không dùng các thuốc NSAID như aspirin (acetylsalicylic acid), ibuprofen, diclofenac,… vì có thể gây xuất huyết, toan máu". Aspirin liều dự phòng ở người bệnh tim mạch: mục 5.7.2 (trang 46) chỉ nêu tăng nguy cơ xuất huyết, cần đối chiếu chỉ định tiếp tục. ${NOT_PAYMENT}` },
  DENGUE_CORTICOID_UNCOMPLICATED: { title: GUIDELINE_2026_RULE_CODES.DENGUE_CORTICOID_UNCOMPLICATED, todo: `${QD3848}, mục 3.1.2 (trang 16): "Không sử dụng corticoid trong điều trị SXHD không có biến chứng". Đối chiếu chỉ định khác của corticoid (hen, COPD, dị ứng, hội chứng thực bào máu…). ${NOT_PAYMENT}` },
  DENGUE_ADMISSION_NO_CRITERIA: { title: GUIDELINE_2026_RULE_CODES.DENGUE_ADMISSION_NO_CRITERIA, todo: `${QD3848}, mục 3.1 (trang 15–16): phần lớn SXHD điều trị ngoại trú; chỉ định nhập viện khi sống một mình, nhà xa, gia đình không theo dõi được, trẻ nhũ nhi, thừa cân béo phì, phụ nữ có thai, người ≥ 60 tuổi, bệnh mạn tính kèm theo, không uống được; SXHD có dấu hiệu cảnh báo thì nhập viện (trang 17). Dữ liệu chỉ cho thấy tuổi, ICD; lý do xã hội và tình trạng uống phải đối chiếu bệnh án. ${NOT_PAYMENT}` },
};

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
const icdList = (l: ReviewLine) => (l.icd ?? "").split(/[;,|\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
export const hasIcdAny = (codes: string[], pats: string[]) => codes.some((c) => pats.some((p) => icdMatches(c, p)));
const dayOf = (l: ReviewLine) => (l.exec_date ?? l.order_date ?? "").slice(0, 10) || null;
const orderDay = (l: ReviewLine) => (l.order_date ?? "").slice(0, 10) || null;
const mk = (l: ReviewLine, rule_code: string, issue_type: FindingDraft["issue_type"], risk: FindingDraft["risk_level"], description: string): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type, risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null, description,
});

/** ĐTĐ típ 2 theo ICD-10 (E11). */
export const DM2 = ["E11"];
/** Mã sốt xuất huyết Dengue theo danh mục ICD-10 hiện hành (A97.0 không dấu hiệu cảnh báo, A97.1 có dấu hiệu cảnh báo, A97.2 nặng, A97.9 không xác định). */
const DENGUE = ["A97"];
const DENGUE_UNCOMPLICATED = ["A97.0"];
const DENGUE_WARNING_OR_SEVERE = ["A97.1", "A97.2"];

// ---------- ĐTĐ: xét nghiệm ----------
const FRUCTOSAMINE = /fructosamin/;
const HBA1C = /hba1c/;
/** Xét nghiệm định lượng insulin (không phải thuốc insulin). */
const INSULIN_LAB = (l: ReviewLine, k: string) => /(dinh luong|xet nghiem).*insulin|insulin \[?mau/.test(k) && !isDrugGroup(l.group_code) && !/peptid/.test(k);
const C_PEPTIDE = /c ?peptid/;
const CAPILLARY_GLUCOSE = /(glucose|duong (mau|huyet)).*(mao mach|tai giuong)|(mao mach|tai giuong).*(glucose|duong (mau|huyet))|test nhanh (glucose|duong (mau|huyet))/;
const INSULIN_DRUG = /insulin|mixtard|insulatard|actrapid|humulin|scilin|wosulin|novomix|novorapid|lantus|toujeo|levemir|tresiba|ryzodeg|apidra|humalog|glargin|detemir|degludec|aspart|lispro|glulisin/;
const CORTICOID_SYSTEMIC = /(dexamethason|methylprednisolon|methyl prednisolon|prednisolon|prednison|hydrocortison|betamethason|triamcinolon|solu ?medrol|medrol|depersolon)/;
const CORTICOID_LOCAL_FORM = /(kem|thuoc mo|mo boi|gel|nho mat|nho mui|nho tai|xit mui|xit hong|hit|khi dung|dang hit|thuoc bo|thuoc dan|dat am dao|truc trang|boi ngoai)/;
const ICU = /(hoi suc|\bicu\b|chong doc|cap cuu)/;
const DM_SEVERE_SKIP = ["E11.0", "E11.1", "E16.0", "E16.1", "E16.2", "A40", "A41", "R57", "R65", "J96", "E10"];

// ---------- ĐTĐ: thuốc ----------
const ACEI = /\b(captopril|enalapril|lisinopril|perindopril|ramipril|quinapril|benazepril|imidapril|trandolapril|zofenopril|fosinopril|cilazapril|moexipril)\b/;
const ARB = /\b(losartan|valsartan|irbesartan|telmisartan|candesartan|olmesartan|eprosartan|azilsartan|fimasartan)\b/;

// ---------- Dengue: thuốc ----------
const NSAID = /\b(aspirin|acetylsalicylic|acid acetylsalicylic|ibuprofen|dexibuprofen|diclofenac|naproxen|ketoprofen|dexketoprofen|meloxicam|piroxicam|tenoxicam|lornoxicam|celecoxib|etoricoxib|ketorolac|indomethacin|acid mefenamic|mefenamic|aceclofenac|nimesulid|loxoprofen|etodolac|nabumeton|flurbiprofen|sulindac|alpha ?chymotrypsin ?\+ ?diclofenac)\b/;
const CV_CHRONIC = ["I20~I25", "I63", "I64", "I65", "I66", "I69", "I70", "I48", "Z95"];
const CORTICOID_OTHER_INDICATION = ["J45", "J46", "J44", "T78", "T88.6", "L50", "L27", "D76.1", "D76.2", "R57", "R65", "G93.6", "E27", "D69.3", "M05", "M06", "M32", "M35", "N04", "C", "D61", "K50", "K51", "O60", "J96", "J80", "I40", "G04", "G61.0"];
/** Tiêu chí nhập viện thấy được từ ICD (bệnh mạn tính kèm, thai, béo phì) — mục 3.1 trang 16. */
const DENGUE_ADMIT_ICD = ["O", "Z33", "Z34", "Z35", "E66", "N18", "N19", "I50", "I11", "I13", "I20~I25", "I48", "K70~K77", "J44", "J45", "E10~E14", "D55~D59", "D50", "D61", "B20~B24", "C"];

export function runGuideline2026Checks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...Object.keys(GUIDELINE_2026_RULE_CODES));
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }

  for (const g of byCase.values()) {
    const keyed = g.map((l) => ({ l, k: norm(l) })).filter((x) => x.k);
    const codes = [...new Set(g.flatMap(icdList))];
    const dm2 = hasIcdAny(codes, DM2);
    const pregnant = hasIcdAny(codes, ["O", "Z33", "Z34", "Z35"]);

    if (dm2) {
      // Fructosamin cùng ngày thực hiện với HbA1c (Bảng 2.1 trang 18).
      const fru = keyed.filter((x) => FRUCTOSAMINE.test(x.k));
      const hba = keyed.filter((x) => HBA1C.test(x.k));
      for (const x of fru) {
        if (!dayOf(x.l)) { R.noData("DM_FRUCTOSAMINE_WITH_HBA1C", "Thiếu ngày thực hiện/ngày y lệnh"); continue; }
        if (pregnant || hasIcdAny(codes, ["D50~D64"])) { R.ok("DM_FRUCTOSAMINE_WITH_HBA1C"); continue; } // thai, thiếu máu: HbA1c có thể không tin cậy
        R.ok("DM_FRUCTOSAMINE_WITH_HBA1C");
        const h = hba.find((y) => dayOf(y.l) === dayOf(x.l));
        if (h) out.push(mk(x.l, "DM_FRUCTOSAMINE_WITH_HBA1C", "CAN_LAM_SANG_LAP", "LOW", `Fructosamin cùng ngày ${dayOf(x.l)} với ${h.l.item_code}${h.l.item_name ? ` (${h.l.item_name})` : ""} ở người bệnh ĐTĐ típ 2. ${QD4031}, Bảng 2.1 trang 18: Fructosamin "mỗi lần khám, trừ lần khám có làm HbA1c". ${NOT_PAYMENT}`));
      }
      // Insulin và C-peptide cùng ngày (Bảng 2.1 trang 18: "Làm C-peptide hoặc insulin").
      if (!hasIcdAny(codes, ["E16", "E10", "D13.7", "C25.4"])) {
        const ins = keyed.filter((x) => INSULIN_LAB(x.l, x.k));
        const cpe = keyed.filter((x) => C_PEPTIDE.test(x.k) && !isDrugGroup(x.l.group_code));
        for (const x of cpe) {
          if (!dayOf(x.l)) { R.noData("DM_INSULIN_WITH_C_PEPTIDE", "Thiếu ngày thực hiện/ngày y lệnh"); continue; }
          R.ok("DM_INSULIN_WITH_C_PEPTIDE");
          const y = ins.find((i) => dayOf(i.l) === dayOf(x.l));
          if (!y) continue;
          const [keep, flag] = (x.l.amount ?? 0) >= (y.l.amount ?? 0) ? [x.l, y.l] : [y.l, x.l];
          out.push(mk(flag, "DM_INSULIN_WITH_C_PEPTIDE", "CAN_LAM_SANG_LAP", "LOW", `Định lượng insulin và C-peptide cùng ngày ${dayOf(x.l)} (dòng còn lại: ${keep.item_code}) ở người bệnh ĐTĐ típ 2. ${QD4031}, Bảng 2.1 trang 18: "Làm C-peptide hoặc insulin". ${NOT_PAYMENT}`));
        }
      }
      // Glucose mao mạch nội trú (Bảng 11.1 trang 82).
      const cap = keyed.filter((x) => CAPILLARY_GLUCOSE.test(x.k) && !isDrugGroup(x.l.group_code));
      if (cap.length) {
        const inpatient = g.some((l) => { const v = visitKind(l.visit_type); return v === "INPATIENT" || v === "DAY_INPATIENT"; });
        const kinds = new Set(g.map((l) => visitKind(l.visit_type)));
        if (kinds.has("MISSING") && kinds.size === 1) R.noData("DM_CAPILLARY_GLUCOSE_OVER_DAILY", "Thiếu loại KCB (MA_LOAI_KCB), không biết nội trú");
        else if (!inpatient) R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
        else {
          const icu = g.some((l) => ICU.test(normHeader(l.department ?? "")) || ICU.test(normHeader(l.exec_department ?? "")) || (isBedGroup(l.group_code) && /hoi suc/.test(norm(l))));
          const corticoid = keyed.some((x) => isDrugGroup(x.l.group_code) && CORTICOID_SYSTEMIC.test(x.k) && !CORTICOID_LOCAL_FORM.test(x.k));
          const surgery = keyed.some((x) => /^phau thuat/.test(x.k) || isSurgeryGroup(x.l.group_code));
          if (icu || corticoid || surgery || hasIcdAny(codes, DM_SEVERE_SKIP)) R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
          else {
            const insulin = keyed.some((x) => isDrugGroup(x.l.group_code) && INSULIN_DRUG.test(x.k));
            const limit = insulin ? 4 : 2;
            const perDay = new Map<string, ReviewLine[]>();
            for (const x of cap) {
              const d = dayOf(x.l); const q = qtyOf(x.l);
              if (!d || q === null) { R.noData("DM_CAPILLARY_GLUCOSE_OVER_DAILY", "Thiếu ngày hoặc số lượng của dòng glucose mao mạch"); continue; }
              R.ok("DM_CAPILLARY_GLUCOSE_OVER_DAILY");
              perDay.set(d, [...(perDay.get(d) ?? []), x.l]);
            }
            for (const [d, ls] of perDay) {
              const n = ls.reduce((a, l) => a + (qtyOf(l) ?? 0), 0);
              if (n > limit + 1e-9) out.push(mk(ls[ls.length - 1], "DM_CAPILLARY_GLUCOSE_OVER_DAILY", "CAN_LAM_SANG_LAP", "LOW", `Glucose máu mao mạch ${n} lần ngày ${d}, ca nội trú ĐTĐ típ 2 ${insulin ? "có dùng insulin (mốc 4 lần/ngày)" : "không thấy y lệnh insulin trong dữ liệu (mốc 2 lần/ngày)"}. ${QD4031}, Bảng 11.1 trang 82; đo thêm khi có triệu chứng hạ glucose máu. Đối chiếu bảng theo dõi và số mũi insulin. ${NOT_PAYMENT}`));
            }
          }
        }
      }
      // ƯCMC + ƯCTT cùng ngày y lệnh (trang 40).
      const drugs = keyed.filter((x) => isDrugGroup(x.l.group_code) || !x.l.group_code);
      const acei = drugs.filter((x) => ACEI.test(x.k)); const arb = drugs.filter((x) => ARB.test(x.k));
      for (const x of arb) {
        if (!acei.length) break;
        if (!orderDay(x.l)) { R.noData("DM_ACEI_WITH_ARB", "Thiếu ngày y lệnh"); continue; }
        R.ok("DM_ACEI_WITH_ARB");
        const y = acei.find((a) => orderDay(a.l) === orderDay(x.l));
        if (y) out.push(mk(x.l, "DM_ACEI_WITH_ARB", "THUOC_NGOAI_PHAC_DO", "MEDIUM", `Ức chế thụ thể ${x.l.item_name ?? x.l.item_code} cùng ngày y lệnh ${orderDay(x.l)} với ức chế men chuyển ${y.l.item_name ?? y.l.item_code} ở người bệnh ĐTĐ típ 2. ${QD4031}, trang 40: "Không phối hợp ức chế men chuyển với ức chế thụ thể". Đối chiếu có phải đổi thuốc trong ngày. ${NOT_PAYMENT}`));
      }
    }

    // ---------- Sốt xuất huyết Dengue ----------
    if (hasIcdAny(codes, DENGUE)) {
      const drugs = keyed.filter((x) => isDrugGroup(x.l.group_code) || !x.l.group_code);
      for (const x of drugs) {
        if (!NSAID.test(x.k)) continue;
        R.ok("DENGUE_NSAID");
        const aspirinCv = /aspirin|acetylsalicylic/.test(x.k) && hasIcdAny(codes, CV_CHRONIC);
        out.push(mk(x.l, "DENGUE_NSAID", "THUOC_NGOAI_PHAC_DO", aspirinCv ? "LOW" : "MEDIUM", `${x.l.item_name ?? x.l.item_code} ở ca có chẩn đoán sốt xuất huyết Dengue. ${QD3848}, mục 3.1.2 trang 16: chỉ dùng paracetamol đơn chất, không dùng NSAID (aspirin, ibuprofen, diclofenac…).${aspirinCv ? " Ca có bệnh tim mạch mạn tính: aspirin có thể là thuốc dự phòng đang dùng (mục 5.7.2 trang 46 nêu tăng nguy cơ xuất huyết), đối chiếu chỉ định tiếp tục." : ""} ${NOT_PAYMENT}`));
      }
      if (!drugs.some((x) => NSAID.test(x.k))) R.ok("DENGUE_NSAID");

      const uncomplicated = hasIcdAny(codes, DENGUE_UNCOMPLICATED) && !hasIcdAny(codes, DENGUE_WARNING_OR_SEVERE);
      const corticoids = drugs.filter((x) => CORTICOID_SYSTEMIC.test(x.k) && !CORTICOID_LOCAL_FORM.test(x.k));
      if (corticoids.length) {
        R.ok("DENGUE_CORTICOID_UNCOMPLICATED");
        if (uncomplicated && !hasIcdAny(codes, CORTICOID_OTHER_INDICATION)) for (const x of corticoids) out.push(mk(x.l, "DENGUE_CORTICOID_UNCOMPLICATED", "THUOC_NGOAI_PHAC_DO", "LOW", `${x.l.item_name ?? x.l.item_code} (corticoid toàn thân) ở ca sốt xuất huyết Dengue mã không dấu hiệu cảnh báo, không thấy chẩn đoán biến chứng hay chỉ định corticoid khác. ${QD3848}, mục 3.1.2 trang 16: không sử dụng corticoid trong SXHD không có biến chứng. ${NOT_PAYMENT}`));
      }

      // Nhập viện SXHD không dấu hiệu cảnh báo, không thấy tiêu chí nhập viện trong dữ liệu (trang 15–16).
      const inpatient = g.some((l) => visitKind(l.visit_type) === "INPATIENT");
      if (inpatient && uncomplicated) {
        const ages = g.map((l) => ageOf(l)).filter((a): a is number => a !== null);
        if (!ages.length) R.noData("DENGUE_ADMISSION_NO_CRITERIA", "Thiếu ngày sinh/tuổi để xét tiêu chí nhũ nhi, người ≥ 60 tuổi");
        else {
          R.ok("DENGUE_ADMISSION_NO_CRITERIA");
          const age = Math.min(...ages);
          if (age >= 1 && age < 60 && !hasIcdAny(codes, DENGUE_ADMIT_ICD)) {
            const anchor = g.find((l) => isBedGroup(l.group_code)) ?? g[0];
            out.push(mk(anchor, "DENGUE_ADMISSION_NO_CRITERIA", "CHI_DINH_KHONG_PHU_HOP_CHAN_DOAN", "LOW", `Ca nội trú sốt xuất huyết Dengue mã không dấu hiệu cảnh báo (${codes.filter((c) => DENGUE.some((d) => icdMatches(c, d))).join(", ")}), tuổi ${age}, không thấy thai, béo phì hay bệnh mạn tính kèm theo trong ICD. ${QD3848}, mục 3.1 trang 15–16: phần lớn điều trị ngoại trú; đối chiếu bệnh án lý do nhập viện (sống một mình, nhà xa, gia đình không theo dõi được, không uống được, dấu hiệu cảnh báo xuất hiện sau). ${NOT_PAYMENT}`));
          }
        }
      }
    }
  }
  return out;
}

/** Tuổi (năm tròn) theo ngày sinh tại ngày vào viện/ngày y lệnh; dự phòng cột tuổi. */
function ageOf(l: ReviewLine): number | null {
  const at = (l.admit_date ?? l.order_date ?? "").slice(0, 10);
  const b = (l.birth_date ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(b) && /^\d{4}-\d{2}-\d{2}$/.test(at)) {
    let a = Number(at.slice(0, 4)) - Number(b.slice(0, 4));
    if (at.slice(5) < b.slice(5)) a -= 1;
    return a >= 0 && a <= 130 ? a : null;
  }
  return typeof l.age_years === "number" && Number.isFinite(l.age_years) && l.age_years >= 0 && l.age_years <= 130 ? Math.floor(l.age_years) : null;
}
