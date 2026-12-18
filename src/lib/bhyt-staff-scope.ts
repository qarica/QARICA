import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { normGroup, practitionerIdsRaw } from "./bhyt-technique-dept";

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
  /** Kỹ thuật (*) Phụ lục XII được phân công kèm chứng chỉ đào tạo cho người này tại ngày `onDate` (chưa có nguồn dữ liệu trong QARICA). */
  pl12Assigned?: (practitionerId: string, techniqueId: string, onDate: string) => boolean;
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

/** Ngoại lệ chuyển tiếp kỹ thuật đánh dấu (*) Phụ lục XII theo đặc tả người dùng (dẫn TT 25/2026, CHƯA xác minh văn bản): có phân công kèm chứng chỉ đào tạo thì hợp lệ đến hết ngày này. */
export const PL12_TRANSITION_END = "2029-12-31";
const SCOPE_GROUPS = new Set(["1", "2", "3", "8", "9", "18"]);

export async function runStaffScopeChecksDetailed(lines: ReviewLine[], deps: StaffScopeDeps, rec?: EvidenceRecorder): Promise<{ findings: FindingDraft[]; coverage: StaffScopeCoverage }> {
  const R = rec ?? new EvidenceRecorder(); const RS = "REF_STAFF_OUT_OF_SCOPE"; R.ran(RS);
  const findings: FindingDraft[] = [];
  const byReason: Partial<Record<StaffScopeReason, number>> = {};
  const REF_REASON: Partial<Record<StaffScopeReason, string>> = { TECHNIQUE_UNMAPPED: "Chưa ánh xạ mã dịch vụ HIS → danh mục kỹ thuật", SCOPE_CATALOG_MISSING: "Chưa có danh mục phạm vi hành nghề của chức danh", SCOPE_NOT_CONFIGURED: "Chưa cấu hình phạm vi hành nghề của hồ sơ/khoa" };
  const DATA_REASON: Partial<Record<StaffScopeReason, string>> = { MISSING_PERFORMER: "Dòng kỹ thuật thiếu người thực hiện (NGUOI_THUC_HIEN)", PRACTITIONER_UNMAPPED: "Mã người thực hiện chưa gắn với hồ sơ người hành nghề", PRACTITIONER_AMBIGUOUS: "Mã người thực hiện khớp nhiều hồ sơ người hành nghề", LICENSE_DATE_UNKNOWN: "Thiếu ngày thực hiện để xét hiệu lực chứng chỉ", LICENSE_EXPIRED_AT_SERVICE: "Chứng chỉ hết hạn tại ngày thực hiện — không đánh giá phạm vi", AUTHORIZATION_DATE_UNKNOWN: "Thiếu ngày thực hiện để xét văn bản cho phép", UNRECOGNIZED_STATUS: "Kết quả tra phạm vi không nhận diện được" };
  const count = (r: StaffScopeReason, n = 1) => {
    byReason[r] = (byReason[r] ?? 0) + n;
    if (REF_REASON[r]) R.noRef(RS, REF_REASON[r]!, n); else if (DATA_REASON[r]) R.noData(RS, DATA_REASON[r]!, n);
    else if (r === "IN_SCOPE" || r === "AUTHORIZED_BY_DOCUMENT" || r === "OUT_OF_SCOPE") R.ok(RS, n);
  };
  const refMissing = new Set<string>();
  // Mỗi dòng: kỹ thuật + các hồ sơ người thực hiện (một dòng có thể nhiều người, cách nhau ';').
  type Pending = { line: ReviewLine; tid: string; pids: string[]; day: string | null };
  const pending: Pending[] = [];
  const techByPractitioner = new Map<string, Set<string>>();
  const registrationUnknown = new Set<string>();
  const isTech = deps.isTechniqueLine ?? ((l: ReviewLine) => deps.pl1Of.has((l.item_code ?? "").toLowerCase()));
  let considered = 0;
  for (const l of lines) {
    // Đặc tả: chỉ MA_NHOM 1, 2, 3, 8, 9, 18 (file không có MA_NHOM thì theo mã kỹ thuật); bỏ dịch vụ chuyển gửi CLS (.K.).
    const g = normGroup(l.group_code);
    if (g ? !SCOPE_GROUPS.has(g) : !isTech(l)) { count("NOT_TECHNIQUE_LINE"); continue; }
    if (/\.K\./i.test(l.item_code ?? "")) { count("NOT_TECHNIQUE_LINE"); continue; }
    considered++;
    // Chỉ NGUOI_THUC_HIEN; không lấy người chỉ định (MA_BAC_SI) thay thế.
    const ids = practitionerIdsRaw(l.performing_staff);
    if (!ids.length) { count("MISSING_PERFORMER"); continue; }
    const day = (l.exec_date ?? l.exec_at ?? l.order_date)?.slice(0, 10) ?? null;
    const pids: string[] = []; let ambiguous = false, expired = false, dateUnknown = false;
    for (const id of ids) {
      if (deps.isAmbiguous?.(id)) { ambiguous = true; continue; }
      const pid = deps.resolvePractitioner(id);
      if (!pid) continue;
      const expiry = deps.licenseExpiry?.(pid);
      if (expiry) { if (!day) { dateUnknown = true; continue; } if (expiry < day) { expired = true; continue; } }
      if (!pids.includes(pid)) pids.push(pid);
    }
    if (!pids.length) { count(ambiguous ? "PRACTITIONER_AMBIGUOUS" : expired ? "LICENSE_EXPIRED_AT_SERVICE" : dateUnknown ? "LICENSE_DATE_UNKNOWN" : "PRACTITIONER_UNMAPPED"); continue; }
    const pl1 = deps.pl1Of.get((l.item_code ?? "").toLowerCase()); const tid = pl1 ? deps.catalogId.get(pl1.toLowerCase()) : undefined;
    if (!tid) { count("TECHNIQUE_UNMAPPED"); refMissing.add("Ánh xạ mã dịch vụ HIS → Phụ lục 1 → danh mục kỹ thuật của tổ chức"); continue; }
    for (const pid of pids) {
      if (deps.bhytRegistered) { const reg = deps.bhytRegistered(pid); if (reg === null || reg === undefined) registrationUnknown.add(pid); }
      const set = techByPractitioner.get(pid) ?? new Set<string>(); set.add(tid); techByPractitioner.set(pid, set);
    }
    pending.push({ line: l, tid, pids, day });
  }
  if (registrationUnknown.size) { count("BHYT_REGISTRATION_UNKNOWN", registrationUnknown.size); refMissing.add("Đăng ký KCB BHYT của người hành nghề"); }
  const statusOf = new Map<string, string>(); // `${pid}|${tid}` → trạng thái RPC
  for (const [pid, techs] of techByPractitioner) {
    const ids = [...techs];
    for (let offset = 0; offset < ids.length; offset += 300) {
      const requested = ids.slice(offset, offset + 300);
      const results = await deps.checkScope(pid, requested);
      const byId = new Map<string, string[]>();
      for (const r of results) byId.set(r.technique_id, [...(byId.get(r.technique_id) ?? []), r.status]);
      // RPC phải trả đủ từng technique ID đã yêu cầu; thiếu → dừng, không suy ra "trong/ngoài phạm vi".
      if (requested.some((id) => !byId.has(id))) throw new Error("Không đủ kết quả tra phạm vi hành nghề (thiếu kỹ thuật được yêu cầu); vui lòng thử lại.");
      for (const id of requested) { const st = byId.get(id)!; statusOf.set(`${pid}|${id}`, new Set(st).size === 1 ? st[0] : "CONFLICT"); }
    }
  }
  let assessed = 0;
  for (const { line: l, tid, pids, day } of pending) {
    // Hợp lệ nếu BẤT KỲ người thực hiện nào có PVHN phù hợp (TT 32) hoặc có văn bản cho phép/phân quyền kỹ thuật (DVKT khác đã duyệt).
    let ok = false, authDateUnknown = false; const unsure: StaffScopeReason[] = [];
    for (const pid of pids) {
      const st = statusOf.get(`${pid}|${tid}`);
      if (st === "IN_SCOPE") { ok = true; count("IN_SCOPE"); break; }
      const auth = deps.hasAuthorization?.(pid, tid, day) ?? false;
      if (auth === true) { ok = true; count("AUTHORIZED_BY_DOCUMENT"); break; }
      if (auth === "UNKNOWN_DATE") authDateUnknown = true;
      if (st === "NO_DATA") { unsure.push("SCOPE_CATALOG_MISSING"); refMissing.add("Danh mục phạm vi hành nghề (TT 32/2023) của chức danh"); }
      else if (st === "NO_SCOPE_CONFIG") { unsure.push("SCOPE_NOT_CONFIGURED"); refMissing.add("Cấu hình phạm vi hành nghề của hồ sơ/khoa"); }
      else if (st !== "OUT_OF_SCOPE") unsure.push("UNRECOGNIZED_STATUS");
    }
    if (ok) { assessed++; continue; }
    // Ngoại lệ (*) Phụ lục XII đến hết 31/12/2029: chỉ áp khi đã cấu hình phân công kèm chứng chỉ đào tạo.
    if (deps.pl12Assigned && day && day <= PL12_TRANSITION_END && pids.some((pid) => deps.pl12Assigned!(pid, tid, day))) { assessed++; count("AUTHORIZED_BY_DOCUMENT"); continue; }
    if (unsure.length) { count(unsure[0]); continue; }
    if (authDateUnknown) { count("AUTHORIZATION_DATE_UNKNOWN"); continue; }
    assessed++; count("OUT_OF_SCOPE");
    findings.push({ line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "REF_STAFF_OUT_OF_SCOPE", issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: 0,
      description: `Không tìm thấy người thực hiện (NGUOI_THUC_HIEN) có PVHN hoặc phân công kèm chứng chỉ đào tạo phù hợp với kỹ thuật "${l.item_name ?? l.item_code}". ${SCOPE_TEXT} Chỉ cảnh báo, không tính tiền.` });
  }
  const notAssessed = NOT_ASSESSED.reduce((s, r) => s + (byReason[r] ?? 0), 0);
  return { findings, coverage: { lines: considered, assessed, notAssessed, byReason, referenceMissing: [...refMissing] } };
}

export async function runStaffScopeChecks(lines: ReviewLine[], deps: StaffScopeDeps): Promise<FindingDraft[]> {
  return (await runStaffScopeChecksDetailed(lines, deps)).findings;
}
