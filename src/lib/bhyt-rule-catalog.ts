import { ADMIN_RULE_CODES } from "./bhyt-admin-rules";
import { legalStatusOf } from "./bhyt-rule-legal";
import { DATA_QUALITY_LABEL } from "./bhyt-data-quality";
import { DVKT_RULE_CODES } from "./bhyt-dvkt-rules";
import { caseGuide } from "./bhyt-explain";
import { withGuidelineRef } from "./bhyt-rule-guideline-refs";
import { EXAM_FEE_RULE_LABEL } from "./bhyt-exam-fee-rules";
import { INPATIENT_RULE_LABEL } from "./bhyt-inpatient-rules";
import { LAB_DRUG_RULE_CODES } from "./bhyt-lab-drug-rules";
import { NOTICE_RULE_LABEL } from "./bhyt-notice-rules";
import { PTTT_CDHA_RULE_CODES } from "./bhyt-pttt-cdha-rules";
import { REFERENCE_RULE_CODES } from "./bhyt-reference-rules";
import { STAFF_REGISTRATION_RULE_LABEL } from "./bhyt-staff-registration";
import { RULE_LABEL } from "./bhyt-rule-labels";
import type { FindingDraft } from "./bhyt-review-engine";
import { RULE_GUIDE_OVERRIDES, RULE_META } from "./bhyt-rule-meta";
import { ruleAssurance, type RuleAssurance } from "./bhyt-rule-assurance";
import { RULE_OWNER, type ResponsibilityGroup } from "./bhyt-rule-owner";
import { TENDER_RULE_CODES, TENDER_RULE_GROUP } from "./bhyt-vtyt-tender-rules";
import { REFERRAL_RULE_CODES, REFERRAL_RULE_GROUP } from "./bhyt-referral-one-year";
import { defaultEnabled, withDefaultSettings } from "./bhyt-rule-defaults";

// Danh mục quy tắc rà soát BHYT, dựng từ chính các bảng nhãn/hướng dẫn mà bộ quy tắc đang dùng → luôn khớp với quy tắc đang chạy.
// Chỉ bật/tắt và chỉnh mức nguy cơ được cấu hình theo tổ chức; logic của quy tắc nằm trong mã.
export type RuleCatalogEntry = { code: string; label: string; group: string; guide: string; topic: string; config: string; owner: ResponsibilityGroup | null; assurance: RuleAssurance; legal: "VERIFIED" | "PARTIAL" | "UNVERIFIED"; default_enabled: boolean };
/** Nhãn quy tắc đối chiếu danh mục thầu/thiết bị (bộ quy tắc v3) thuộc nhóm hiển thị `g`. */
const tenderLabels = (g: string) => Object.fromEntries(Object.entries({ ...TENDER_RULE_CODES, ...REFERRAL_RULE_CODES }).filter(([k]) => ({ ...TENDER_RULE_GROUP, ...REFERRAL_RULE_GROUP })[k] === g));
export type RuleSetting = { rule_code: string; enabled: boolean; risk_override: "LOW" | "MEDIUM" | "HIGH" | null; note?: string | null };

// dvkt đứng sau các nhóm cụ thể: DVKT_RULE_CODES gộp cả mã xét nghiệm/thuốc/PTTT/tham chiếu/hành chính nên phải để nhóm riêng đi trước khi khử trùng mã.
const GROUPS: { id: string; title: string; labels: Record<string, string> }[] = [
  { id: "core", title: "Giá, ICD, khoa và trùng lặp", labels: { ...Object.fromEntries(Object.entries(RULE_LABEL).filter(([k]) => !k.startsWith("XML_"))), ...tenderLabels("core") } },
  { id: "xml", title: "Chuẩn dữ liệu XML (QĐ 130/3176/3556/3276, CV 8216)", labels: Object.fromEntries(Object.entries(RULE_LABEL).filter(([k]) => k.startsWith("XML_"))) },
  { id: "dq", title: "Chất lượng dữ liệu", labels: { ...(DATA_QUALITY_LABEL as Record<string, string>), ...tenderLabels("dq") } },
  { id: "inpatient", title: "Giường, nằm ghép và công khám nội trú", labels: INPATIENT_RULE_LABEL as Record<string, string> },
  { id: "examfee", title: "Công khám", labels: EXAM_FEE_RULE_LABEL as Record<string, string> },
  { id: "labdrug", title: "Xét nghiệm, thuốc, vật tư y tế, máu", labels: { ...LAB_DRUG_RULE_CODES, ...tenderLabels("labdrug") } },
  { id: "pttt", title: "Phẫu thuật thủ thuật và chẩn đoán hình ảnh", labels: PTTT_CDHA_RULE_CODES },
  { id: "ref", title: "Đối chiếu danh mục tham chiếu", labels: { ...REFERENCE_RULE_CODES, ...STAFF_REGISTRATION_RULE_LABEL, ...tenderLabels("ref") } },
  { id: "admin", title: "Hành chính, kê đơn và thời gian", labels: ADMIN_RULE_CODES },
  { id: "dvkt", title: "Dịch vụ kỹ thuật và dữ liệu đối chiếu", labels: DVKT_RULE_CODES as Record<string, string> },
  { id: "notice", title: "Thông báo của BHXH/Bộ Y tế", labels: NOTICE_RULE_LABEL as Record<string, string> },
];

export const RULE_GROUP_TITLES = GROUPS.map((g) => ({ id: g.id, title: g.title }));

export function buildRuleCatalog(): RuleCatalogEntry[] {
  const seen = new Set<string>();
  const out: RuleCatalogEntry[] = [];
  for (const g of GROUPS) for (const [code, label] of Object.entries(g.labels)) {
    if (seen.has(code)) continue;
    seen.add(code);
    const guide = caseGuide(code);
    const base = guide && guide.title !== code ? guide.todo : "";
    out.push({ code, label, group: g.id, guide: RULE_GUIDE_OVERRIDES[code] ? withGuidelineRef(code, RULE_GUIDE_OVERRIDES[code]) : base, topic: RULE_META[code]?.topic ?? "", config: RULE_META[code]?.config ?? "", owner: RULE_OWNER[code] ?? null, assurance: ruleAssurance(code), legal: legalStatusOf(code), default_enabled: defaultEnabled(code) });
  }
  return out;
}

/** Áp cấu hình tổ chức: bỏ phát hiện của quy tắc đã tắt; đổi mức nguy cơ nếu có cấu hình. Quy tắc không có cấu hình chạy theo mặc định (bộ v2.1 tắt sẵn các quy tắc lược bỏ). */
export function applyRuleSettings(drafts: FindingDraft[], settings: RuleSetting[]): FindingDraft[] {
  const by = new Map(withDefaultSettings(settings).map((s) => [s.rule_code, s]));
  const out: FindingDraft[] = [];
  for (const d of drafts) {
    const s = by.get(d.rule_code);
    if (!s) { out.push(d); continue; }
    if (!s.enabled) continue;
    out.push(s.risk_override ? { ...d, risk_level: s.risk_override } : d);
  }
  return out;
}
