import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Người thực hiện làm kỹ thuật ngoài phạm vi hành nghề (TT 32/2023/TT-BYT). Phần tra phạm vi là hàm truyền vào
// (RPC qlcl_practice_scope_check_v1 theo hồ sơ hành nghề + danh mục kỹ thuật của tổ chức) nên quy tắc kiểm thử được không cần cơ sở dữ liệu.
// Nguyên tắc: "không tìm thấy / không ánh xạ được / thiếu danh mục" KHÔNG phải "ngoài phạm vi" — các dòng đó được ghi vào thống kê
// (coverage) với lý do cụ thể thay vì bị bỏ qua âm thầm; chỉ trạng thái OUT_OF_SCOPE do RPC trả về mới sinh phát hiện.
export type ScopeStatus = { technique_id: string; status: string };
export type StaffScopeDeps = {
  resolvePractitioner: (code: string | null | undefined) => string | null;
  pl1Of: Map<string, string>;
  catalogId: Map<string, string>;
  checkScope: (practitionerId: string, techniqueIds: string[]) => Promise<ScopeStatus[]>;
  /** Mã nhân sự khớp nhiều hồ sơ (không xác định được một người). Không truyền = coi như không có trùng. */
  isAmbiguous?: (code: string | null | undefined) => boolean;
  /** Dòng này có phải dòng dịch vụ kỹ thuật cần người thực hiện không. Không truyền = dòng có mã Phụ lục 1 hoặc mã danh mục. */
  isTechniqueLine?: (line: ReviewLine) => boolean;
  /** Ngày hết hạn GPHN của hồ sơ (yyyy-mm-dd). So với NGÀY THỰC HIỆN dịch vụ, không dùng ngày hiện tại. */
  licenseExpiry?: (practitionerId: string) => string | null | undefined;
  /** Đã xác định đăng ký KCB BHYT của người hành nghề chưa: true/false/null (null = chưa xác định). */
  bhytRegistered?: (practitionerId: string) => boolean | null | undefined;
  /** Có văn bản cho phép thực hiện kỹ thuật này (khoản 3 Điều 10 NĐ 96/2023) cho người này không. */
  /** Có văn bản cho phép/phân quyền thực hiện kỹ thuật hiệu lực tại ngày `onDate`? true/false; "UNKNOWN_DATE" = có phân quyền nhưng không xét được hiệu lực vì thiếu ngày dịch vụ. */
  hasAuthorization?: (practitionerId: string, techniqueId: string, onDate: string | null) => boolean | "UNKNOWN_DATE";
};

export type StaffScopeReason =
  | "NOT_TECHNIQUE_LINE" | "MISSING_PERFORMER" | "PRACTITIONER_UNMAPPED" | "PRACTITIONER_AMBIGUOUS" | "TECHNIQUE_UNMAPPED"
  | "SCOPE_CATALOG_MISSING" | "SCOPE_NOT_CONFIGURED" | "LICENSE_EXPIRED_AT_SERVICE" | "LICENSE_DATE_UNKNOWN"
  | "BHYT_REGISTRATION_UNKNOWN" | "UNRECOGNIZED_STATUS" | "AUTHORIZED_BY_DOCUMENT" | "AUTHORIZATION_DATE_UNKNOWN" | "IN_SCOPE" | "OUT_OF_SCOPE" | "ASSESSED_BY_ORDERER";
export type StaffScopeCoverage = {
  lines: number;
  assessed: number; // dòng đã có kết luận trong/ngoài phạm vi từ RPC
  notAssessed: number; // dòng cần đánh giá nhưng không đánh giá được (có lý do)
  byReason: Partial<Record<StaffScopeReason, number>>;
  /** Danh mục tham chiếu còn thiếu theo RESULT: để hiển thị REFERENCE_MISSING. */
  referenceMissing: string[];
};

const NOT_ASSESSED: StaffScopeReason[] = ["MISSING_PERFORMER", "PRACTITIONER_UNMAPPED", "PRACTITIONER_AMBIGUOUS", "TECHNIQUE_UNMAPPED", "SCOPE_CATALOG_MISSING", "SCOPE_NOT_CONFIGURED", "LICENSE_EXPIRED_AT_SERVICE", "LICENSE_DATE_UNKNOWN", "UNRECOGNIZED_STATUS"];
const SCOPE_TEXT = "không có trong phạm vi hành nghề đã cấu hình của người thực hiện (TT 32/2023/TT-BYT); cần văn bản cho phép của người chịu trách nhiệm chuyên môn (khoản 3 Điều 10 NĐ 96/2023) kèm chứng nhận đào tạo/chuyển giao kỹ thuật.";

export async function runStaffScopeChecksDetailed(lines: ReviewLine[], deps: StaffScopeDeps, rec?: EvidenceRecorder): Promise<{ findings: FindingDraft[]; coverage: StaffScopeCoverage }> {
  const R = rec ?? new EvidenceRecorder(); const RS = "REF_STAFF_OUT_OF_SCOPE"; R.ran(RS);
  const findings: FindingDraft[] = [];
  const byReason: Partial<Record<StaffScopeReason, number>> = {};
  const REF_REASON: Partial<Record<StaffScopeReason, string>> = { TECHNIQUE_UNMAPPED: "Chưa ánh xạ mã dịch vụ HIS → danh mục kỹ thuật", SCOPE_CATALOG_MISSING: "Chưa có danh mục phạm vi hành nghề của chức danh", SCOPE_NOT_CONFIGURED: "Chưa cấu hình phạm vi hành nghề của hồ sơ/khoa" };
  const DATA_REASON: Partial<Record<StaffScopeReason, string>> = { MISSING_PERFORMER: "Dòng kỹ thuật thiếu người thực hiện/chỉ định", PRACTITIONER_UNMAPPED: "Mã nhân viên chưa gắn với hồ sơ người hành nghề", PRACTITIONER_AMBIGUOUS: "Mã nhân viên khớp nhiều hồ sơ người hành nghề", LICENSE_DATE_UNKNOWN: "Thiếu ngày thực hiện để xét hiệu lực chứng chỉ", LICENSE_EXPIRED_AT_SERVICE: "Chứng chỉ hết hạn tại ngày thực hiện — không đánh giá phạm vi", AUTHORIZATION_DATE_UNKNOWN: "Thiếu ngày thực hiện để xét văn bản cho phép", UNRECOGNIZED_STATUS: "Kết quả tra phạm vi không nhận diện được" };
  const count = (r: StaffScopeReason, n = 1) => {
    byReason[r] = (byReason[r] ?? 0) + n;
    if (REF_REASON[r]) R.noRef(RS, REF_REASON[r]!, n); else if (DATA_REASON[r]) R.noData(RS, DATA_REASON[r]!, n);
    else if (r === "IN_SCOPE" || r === "AUTHORIZED_BY_DOCUMENT" || r === "OUT_OF_SCOPE") R.ok(RS, n);
  };
  const refMissing = new Set<string>();
  type Occ = { line: ReviewLine; byOrderer: boolean };
  const techByPractitioner = new Map<string, Map<string, Occ[]>>();
  const registrationUnknown = new Set<string>();
  const isTech = deps.isTechniqueLine ?? ((l: ReviewLine) => deps.pl1Of.has((l.item_code ?? "").toLowerCase()));
  let considered = 0;
  for (const l of lines) {
    if (!isTech(l)) { count("NOT_TECHNIQUE_LINE"); continue; }
    considered++;
    // Ưu tiên người thực hiện; chỉ khi dòng KHÔNG có người thực hiện mới xét người chỉ định (ghi rõ trong mô tả).
    const performer = (l.performing_staff ?? "").trim(); const orderer = (l.ordering_staff ?? "").trim();
    const code = performer || orderer;
    if (!code) { count("MISSING_PERFORMER"); continue; }
    if (deps.isAmbiguous?.(code)) { count("PRACTITIONER_AMBIGUOUS"); continue; }
    const pid = deps.resolvePractitioner(code);
    if (!pid) { count("PRACTITIONER_UNMAPPED"); continue; }
    const pl1 = deps.pl1Of.get((l.item_code ?? "").toLowerCase()); const tid = pl1 ? deps.catalogId.get(pl1.toLowerCase()) : undefined;
    if (!tid) { count("TECHNIQUE_UNMAPPED"); refMissing.add("Ánh xạ mã dịch vụ HIS → Phụ lục 1 → danh mục kỹ thuật của tổ chức"); continue; }
    const expiry = deps.licenseExpiry?.(pid);
    if (expiry) {
      if (!l.order_date) { count("LICENSE_DATE_UNKNOWN"); continue; }
      if (expiry < l.order_date) { count("LICENSE_EXPIRED_AT_SERVICE"); continue; }
    }
    if (deps.bhytRegistered) { const reg = deps.bhytRegistered(pid); if (reg === null || reg === undefined) registrationUnknown.add(pid); }
    const m = techByPractitioner.get(pid) ?? new Map<string, Occ[]>(); const occ = m.get(tid) ?? [];
    occ.push({ line: l, byOrderer: !performer }); m.set(tid, occ); techByPractitioner.set(pid, m);
  }
  if (registrationUnknown.size) { count("BHYT_REGISTRATION_UNKNOWN", registrationUnknown.size); refMissing.add("Đăng ký KCB BHYT của người hành nghề"); }
  let assessed = 0;
  for (const [pid, techs] of techByPractitioner) {
    const ids = [...techs.keys()];
    for (let offset = 0; offset < ids.length; offset += 300) {
      const requested = ids.slice(offset, offset + 300);
      const results = await deps.checkScope(pid, requested);
      const byId = new Map<string, string[]>();
      for (const r of results) byId.set(r.technique_id, [...(byId.get(r.technique_id) ?? []), r.status]);
      // RPC phải trả đủ từng technique ID đã yêu cầu; thiếu → dừng, không suy ra "trong/ngoài phạm vi".
      if (requested.some((id) => !byId.has(id))) throw new Error("Không đủ kết quả tra phạm vi hành nghề (thiếu kỹ thuật được yêu cầu); vui lòng thử lại.");
      for (const id of requested) {
        const occs = techs.get(id) ?? []; const st = byId.get(id)!;
        // Nhiều trạng thái mâu thuẫn cho cùng một kỹ thuật → không chọn tùy ý.
        const status = new Set(st).size === 1 ? st[0] : "CONFLICT";
        if (status === "NO_DATA") { count("SCOPE_CATALOG_MISSING", occs.length); refMissing.add("Danh mục phạm vi hành nghề (TT 32/2023) của chức danh"); continue; }
        if (status === "NO_SCOPE_CONFIG") { count("SCOPE_NOT_CONFIGURED", occs.length); refMissing.add("Cấu hình phạm vi hành nghề của hồ sơ/khoa"); continue; }
        if (status === "IN_SCOPE") { assessed += occs.length; count("IN_SCOPE", occs.length); continue; }
        if (status !== "OUT_OF_SCOPE") { count("UNRECOGNIZED_STATUS", occs.length); continue; }
        const unauthorized: typeof occs = [];
        for (const o of occs) {
          const auth = deps.hasAuthorization?.(pid, id, o.line.order_date ?? null) ?? false;
          if (auth === true) { assessed++; count("AUTHORIZED_BY_DOCUMENT"); }
          else if (auth === "UNKNOWN_DATE") count("AUTHORIZATION_DATE_UNKNOWN");
          else { assessed++; count("OUT_OF_SCOPE"); unauthorized.push(o); }
        }
        for (const { line: l, byOrderer } of unauthorized) {
          if (byOrderer) count("ASSESSED_BY_ORDERER");
          findings.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "REF_STAFF_OUT_OF_SCOPE", issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: null,
            description: `Kỹ thuật "${l.item_name}" ${SCOPE_TEXT} Đối chiếu văn bản cho phép thực hiện, chứng nhận đào tạo và ngoại lệ chuyển tiếp theo TT25/2026; chưa xác định tiền giảm trừ.${byOrderer ? " (Dòng không có người thực hiện nên xét theo người chỉ định; cần xác minh người thực hiện thực tế.)" : ""}` });
        }
      }
    }
  }
  const notAssessed = NOT_ASSESSED.reduce((s, r) => s + (byReason[r] ?? 0), 0);
  return { findings, coverage: { lines: considered, assessed, notAssessed, byReason, referenceMissing: [...refMissing] } };
}

export async function runStaffScopeChecks(lines: ReviewLine[], deps: StaffScopeDeps): Promise<FindingDraft[]> {
  return (await runStaffScopeChecksDetailed(lines, deps)).findings;
}
