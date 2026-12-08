// Dịch mã hành động / tên bảng trong nhật ký hệ thống sang tiếng Việt dễ đọc.
// Chỉ ảnh hưởng hiển thị; giá trị gốc trong DB và bộ lọc tìm kiếm không đổi.
const VERBS: Record<string, string> = {
  CREATE: "Tạo", UPDATE: "Cập nhật", DELETE: "Xoá", EDIT: "Sửa", SAVE: "Lưu", SUBMIT: "Gửi", APPROVE: "Duyệt", REJECT: "Từ chối",
  RETURN: "Trả lại", CLOSE: "Đóng", START: "Bắt đầu", COMPLETE: "Hoàn tất", PUBLISH: "Ban hành", IMPORT: "Nhập", UPLOAD: "Tải lên",
  REMOVE: "Gỡ", VERIFY: "Xác minh", ASSIGN: "Giao", ADD: "Thêm", SET: "Thiết lập", LINK: "Liên kết", GENERATE: "Tạo tự động",
  CANCEL: "Huỷ", RESTORE: "Khôi phục", ACTIVATE: "Kích hoạt", DEACTIVATE: "Ngưng", REACTIVATE: "Kích hoạt lại", NOTIFY: "Thông báo",
  CONFIRM: "Xác nhận", ESCALATE: "Chuyển cấp", ACCEPT: "Chấp nhận", RETIRE: "Ngưng áp dụng", EVALUATE: "Đánh giá", SYNC: "Đồng bộ",
  FINALIZE: "Chốt", RECONCILE: "Đối soát", CONFIGURE: "Cấu hình", MATERIALIZE: "Sinh việc định kỳ", ADVANCE: "Chuyển bước", TRIAGE: "Phân loại",
  LOCK: "Khoá", ASSESS: "Đánh giá", CLASSIFY: "Phân loại", REDATE: "Đổi ngày", VOID: "Huỷ phiếu", RECLASSIFY: "Phân loại lại",
};
const NOUNS: Record<string, string> = {
  INCOMING: "công văn đến", DOCUMENT: "văn bản", PUBLICATION: "ban hành", TASK: "công việc", FILE: "tệp", EMR: "EMR", ITEM: "hạng mục",
  LAB: "kho", SUPPLY: "vật tư", MEDICAL: "thiết bị y tế", EQUIPMENT: "thiết bị y tế", CRITERIA: "tiêu chí", CRITERION: "tiêu chí", ASSESSMENT: "đánh giá",
  DEPARTMENT: "khoa/phòng", RECORD: "hồ sơ", DOMAIN: "lĩnh vực", PLAN: "kế hoạch", DRAFT: "nháp", INDICATOR: "chỉ số", INCIDENT: "sự cố",
  FINDING: "phát hiện", CAPA: "CAPA", ACTION: "Việc khắc phục", RISK: "rủi ro", FMEA: "FMEA", AUDIT: "audit", SESSION: "phiên", FEEDBACK: "phản ánh",
  IMPROVEMENT: "cải tiến", PROJECT: "dự án", PROPOSAL: "đề xuất", MILESTONE: "mốc", OBJECTIVE: "mục tiêu", PROCUREMENT: "mua sắm", REQUEST: "đề xuất",
  BGD: "Ban Giám đốc", TGD: "Tổng Giám đốc", USER: "người dùng", ACCESS: "quyền", ORGANIZATION: "tổ chức", SETTINGS: "cấu hình", HOLIDAY: "ngày nghỉ",
  WORK: "công việc", GROUP: "nhóm", MONITORING: "giám sát", INSPECTION: "kiểm tra", DIRECTIVE: "chỉ đạo", REPORT: "báo cáo", SAFETY: "an toàn",
  ALERT: "cảnh báo", HSBA: "HSBA", CHECKLIST: "bảng kiểm", TEMPLATE: "mẫu", VERSION: "phiên bản", RCA: "RCA", ROOT: "nguyên nhân gốc", CAUSE: "nguyên nhân",
  LESSON: "bài học", FACTORS: "yếu tố", CONTRIBUTING: "góp phần", STRUCTURE: "cấu trúc", QUALITY: "chất lượng", DOMAINS: "lĩnh vực",
  AUTOMATION: "tự động hoá", RECURRING: "định kỳ", RUN: "lượt chạy", BATCH: "lô", RECEIPT: "nhập kho", ISSUE: "xuất kho", LEDGER: "sổ kho",
  EXCEL: "Excel", PRICE: "giá", STOCK: "tồn", PROVISIONAL: "tạm", PERIOD: "kỳ", CLOSING: "chốt", PRACTITIONER: "hành nghề", CREDENTIAL: "chứng chỉ",
  INFECTION: "nhiễm khuẩn", CONTROL: "kiểm soát", CASE: "ca", EXTERNAL: "ngoài", SCORE: "điểm", LINKED: "liên kết", BASELINE: "ban đầu", RESIDUAL: "còn lại",
  FAILURE: "lỗi", MODE: "kiểu", STEP: "bước", EVIDENCE: "minh chứng", EFFECTIVENESS: "hiệu lực", RESOURCES: "nguồn lực", FOLLOW: "theo dõi", UP: "",
  COUNTDOWN: "đếm ngược", VISIT: "đợt thăm", SCOPE: "phạm vi", ROUND: "đợt", LEAD: "chủ trì", DEPARTMENTS: "khoa/phòng", COMPARISON: "so sánh",
  SELF: "tự", RECEIVED: "đã nhận", PREPARING: "soạn", CONTENT: "nội dung", COORDINATION: "phối hợp", REVIEW: "xét duyệt", RECHECK: "kiểm tra lại",
  ATTEMPT: "lần", INITIAL: "ban đầu", RESULTS: "kết quả", SCHEDULE: "lên lịch", DIRECT: "trực tiếp", COLLECTING: "lấy ý kiến", DRAFTING: "soạn thảo",
  REVISING: "chỉnh sửa", APPROVING: "phê duyệt", PUBLISHED: "đã ban hành", IN: "", PROGRESS: "đang thực hiện", ON: "", HOLD: "tạm dừng", PENDING: "chờ",
  COMPLETED: "hoàn thành", STATUS: "trạng thái", V4: "", V10: "", ISSUED: "đã ban hành", BUNDLE: "gói", INVESTIGATION: "điều tra", READY: "sẵn sàng", TO: "",
  LIFECYCLE: "vòng đời", BULK: "hàng loạt", TEST: "thử", NOTE: "ghi chú", TREATMENT: "xử lý", REASSESSMENT: "đánh giá lại", REQUIRE: "yêu cầu",
};
const TABLES: Record<string, string> = {
  recurring_work_runs: "Lượt việc định kỳ", emr_rollout_items: "Hạng mục EMR", document_publications: "Ban hành văn bản", lab_supply_items: "Vật tư kho",
  medical_equipment: "Thiết bị y tế", records: "Hồ sơ", criteria_items: "Tiêu chí", incoming_documents: "Công văn đến", criterion_assessments: "Chấm tiêu chí",
  lab_supply_movements: "Phiếu kho", departments: "Khoa/phòng", work_programs: "Kế hoạch", record_links: "Liên kết hồ sơ", hsba_checklist_templates: "Mẫu bảng kiểm HSBA",
  indicator_assignments: "Phân công chỉ số", findings: "Phát hiện", incidents: "Sự cố", actions: "Việc khắc phục", capas: "CAPA", incoming_document_tasks: "Công việc công văn",
  profiles: "Người dùng", risks: "Rủi ro", rca_analyses: "Phân tích RCA", improvement_proposals: "Đề xuất cải tiến", procurement_requests: "Đề xuất mua sắm",
  feedback_records: "Phản ánh", indicator_measurements: "Kỳ đo chỉ số", safety_alerts: "Cảnh báo an toàn", inspection_events: "Đợt kiểm tra",
  improvement_projects: "Dự án cải tiến", monitoring_rounds: "Đợt giám sát", external_directives: "Chỉ đạo", assessment_rounds: "Đợt đánh giá",
  reporting_obligations: "Nghĩa vụ báo cáo", audit_sessions: "Phiên audit", audits: "Đánh giá nội bộ", fmea_studies: "FMEA", reports: "Báo cáo", organizations: "Tổ chức",
  work_groups: "Nhóm công việc", practitioner_credentials: "Chứng chỉ hành nghề", infection_control_cases: "Ca nhiễm khuẩn", hsba_audits: "Kiểm tra HSBA",
};
// Sửa thứ tự từ cho các cụm danh từ ghép tiếng Anh thường gặp.
const FIXES: Array<[string, string]> = [
  ["công văn đến văn bản", "công văn đến"], ["EMR hạng mục", "hạng mục EMR"], ["kho vật tư", "vật tư kho"], ["văn bản ban hành", "văn bản"],
  ["thiết bị y tế thiết bị y tế", "thiết bị y tế"], ["người dùng quyền", "quyền người dùng"], ["tổ chức cấu hình", "cấu hình tổ chức"],
  ["lĩnh vực chất lượng", "lĩnh vực chất lượng"], ["chất lượng lĩnh vực", "lĩnh vực chất lượng"], ["công văn đến công việc", "công việc công văn đến"],
  ["công văn đến tệp", "tệp công văn đến"], ["văn bản ban hành tệp", "tệp văn bản ban hành"],
];
export function auditActionLabel(code: string | null | undefined): string {
  const raw = String(code || "").trim();
  if (!raw) return "-";
  const parts = raw.split("_");
  const vi = parts.findIndex((p) => VERBS[p]);
  if (vi < 0) return raw.toLowerCase().replace(/_/g, " ");
  const verb = VERBS[parts[vi]];
  const rest = parts.filter((_, i) => i !== vi).map((p) => (p in NOUNS ? NOUNS[p] : p.toLowerCase())).filter(Boolean).join(" ");
  let out = rest ? `${verb} ${rest}` : verb;
  for (const [a, b] of FIXES) out = out.replace(a, b);
  return out;
}
export function auditTableLabel(name: string | null | undefined): string {
  const n = String(name || "").trim();
  return TABLES[n] || n.replace(/_/g, " ") || "-";
}
