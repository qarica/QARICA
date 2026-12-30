"use client";
import { inspectSheet, sheetTable } from "@/lib/bhyt-supplemental";
import { summarizeXmlInspection } from "@/lib/bhyt-xml-field-summary";
import { compactEvidence, mergeEvidence, type RuleEvidence } from "@/lib/bhyt-rule-evidence";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NumberedPager as Pager, ResultCount } from "@/components/numbered-pager";
import { VnDateInput } from "@/components/vn-date-input";
import { caseGuide, RISK_ICON } from "@/lib/bhyt-explain";
import { BhytGuidelineLibraryPanel } from "@/components/bhyt-guideline-library-panel";
import { RuleGuidelineHint } from "@/components/bhyt-guideline-data";
import { BhytClinicalIndicatorsPanel, ClinicalIndicatorTable } from "@/components/bhyt-clinical-indicators-panel";
import type { ClinicalIndicatorSummary } from "@/lib/bhyt-clinical-indicators";
import { ruleAssurance } from "@/lib/bhyt-rule-assurance";
import { legalStatusOf } from "@/lib/bhyt-rule-legal";
import { BATCH_KINDS, BATCH_KIND_LABEL, OBJECT_TYPES, OBJECT_LABEL, batchTitle, type BatchKind } from "@/lib/bhyt-batches";
import { NOTICE_RULE_LABEL } from "@/lib/bhyt-notice-rules";
import { DATA_QUALITY_LABEL } from "@/lib/bhyt-data-quality";
import { BhytRulesPanel } from "@/components/bhyt-rules-panel";
import { RULE_LABEL } from "@/lib/bhyt-rule-labels";
import { INPATIENT_RULE_LABEL } from "@/lib/bhyt-inpatient-rules";
import { DVKT_RULE_CODES } from "@/lib/bhyt-dvkt-rules";
import { detectFileKind, type FileKind } from "@/lib/bhyt-file-detect";
import { BhytLookupPanel } from "@/components/bhyt-lookup-panel";
import { BhytCheckCasePanel } from "@/components/bhyt-check-case-panel";
import { ADD_ICD_RULE_EVENT } from "@/components/pay-sheet";
import { BhytGapsPanel } from "@/components/bhyt-gaps-panel";
import { BhytTopicsPanel } from "@/components/bhyt-topics-panel";
import { BhytReportPanel } from "@/components/bhyt-report-panel";
import { BhytReferencePanel } from "@/components/bhyt-reference-panel";
import { BhytDrugCatalogPanel } from "@/components/bhyt-drug-catalog-panel";
import { BhytVtytCatalogPanel } from "@/components/bhyt-vtyt-catalog-panel";
import { BhytDepartmentCodesPanel } from "@/components/bhyt-department-codes-panel";
import { BhytStaffRegistrationPanel } from "@/components/bhyt-staff-registration-panel";
import { BhytDashboardPanel } from "@/components/bhyt-dashboard-panel";
import { mergeCoverage, mergeRisk, newCoverageAgg, newRiskAgg, type CoverageAgg, type RiskAgg } from "@/lib/bhyt-coverage";
import type { CrossIndexEntry } from "@/lib/bhyt-cross-partition";
import { BhytRunReportPanel } from "@/components/bhyt-run-report-panel";
import { buildRunReport, type RunReport } from "@/lib/bhyt-run-report";
import { chunkRows, pruneUnusedColumns, readHisSheets, redactIdentifiers, buildCrossRequests, buildPartitionRequests, tagSourceRows } from "@/lib/bhyt-file-read";
import { planLineSheets } from "@/lib/bhyt-sheet-merge";
import { ChunkLedger } from "@/lib/bhyt-chunk-ledger";
import { COST_TYPE_LABEL, type CostType } from "@/lib/bhyt-cost-type";
import { groupByLine, linePos, linePosLabel, lineRisk } from "@/lib/bhyt-line-groups";
import { TENDER_STATUS_LABEL, type TenderSummary } from "@/lib/bhyt-vtyt-tender";
import { FINDING_STATUSES, NOTE_TEMPLATES, ISSUE_LABEL, ISSUE_TYPES, RISK_LABEL, RISK_LEVELS, STATUS_LABEL, statusLabelFor, statusSourceOf, type Finding } from "@/lib/bhyt-review";
import { REFUND_LABEL, batchHasRefund, isDataWarning, lineDecision, lineRefundAmount, type RefundDecision, type RefundSummary } from "@/lib/bhyt-refund";
import { REFUND_OWNER_KINDS, REFUND_OWNER_LABEL, type FinalFileLine, type OwnerTotal, type RefundOwnerKind } from "@/lib/bhyt-refund-final";

type Dept = { id: string; name: string };
type Row = Finding & { line_id?: string | null; created_at?: string | null; source: string; rule_code: string | null; item_code: string | null; item_name: string | null; cost_type?: string | null; tender?: TenderSummary & { outside_validity: boolean; multiple_prices: boolean; match_count: number } };
type Batch = { id: string; kind: BatchKind; label: string; period: string | null; source_file: string | null; object_type: string | null; rows_checked: number | null; finding_count: number; line_count?: number | null; data_line_count?: number | null; main_line_count?: number | null; open_line_count?: number | null; response_due_date?: string | null; run_report?: RunReport | null; refund_approved_at?: string | null; refund_approved_amount?: number | null; refund_approved_lines?: number | null; refund?: RefundSummary | null };
type Group = { rule_code: string | null; n: number; amount: number };
type Today = { insurer_open: number; high_open: number; explained: number; new_7d: number; overdue: number };
type Summary = { open: number; high_open: number; amount_open: number; amount_rejected: number; by_issue: { issue_type: string; n: number }[] | null; by_department: { department_id: string | null; n: number }[] | null };
type Preview = { timing_ms?: Record<string, number>; lineKeys?: Set<string>; flagged_lines?: number; lines: number; skipped: number; unknown_department_lines: number; age_unassessable_lines: number; findings: number; by_rule: Record<string, number>; evaluated?: Record<string, RuleEvidence>; parts?: EvidencePartClient[]; rules_loaded: number; name_rules_matched: number; staff_codes: number; staff_resolved: number; price_checked_items: number; dept_checked_items: number; sample?: { case_ref: string; description: string; risk_level: string }[]; inserted?: number; duplicates?: number; new_findings?: number; coverage?: CoverageAgg; risk?: RiskAgg };
type EvidencePartClient = { meta: unknown; sig: unknown; by_rule: Record<string, number>; e: Record<string, number[]>; r: Record<string, string[]> };
const newAgg = (): Preview => ({ lines: 0, skipped: 0, unknown_department_lines: 0, age_unassessable_lines: 0, findings: 0, by_rule: {}, evaluated: {}, parts: [], rules_loaded: 0, name_rules_matched: 0, staff_codes: 0, staff_resolved: 0, price_checked_items: 0, dept_checked_items: 0, sample: [], inserted: 0, duplicates: 0, coverage: newCoverageAgg(), risk: newRiskAgg() });
/** Cộng dồn kết quả của một phần (phản hồi API import) vào bản tổng. */
function mergePreview(agg: Preview, j: any) {
  for (const k of (j.flagged_line_keys ?? []) as string[]) (agg.lineKeys ??= new Set()).add(k);
  agg.flagged_lines = agg.lineKeys?.size ?? 0;
  agg.lines += j.lines ?? 0; agg.skipped += j.skipped ?? 0; agg.unknown_department_lines += j.unknown_department_lines ?? 0; agg.age_unassessable_lines += j.age_unassessable_lines ?? 0; agg.findings += j.findings ?? 0;
  for (const [k, n] of Object.entries((j.by_rule ?? {}) as Record<string, number>)) agg.by_rule[k] = (agg.by_rule[k] ?? 0) + n;
  mergeEvidence(agg.evaluated!, j.evaluated as Record<string, RuleEvidence> | undefined);
  // Giữ lại phần bằng chứng đã được máy chủ ký để gửi lại khi lưu lô (máy chủ xác minh, không tin số liệu trình duyệt tự cộng).
  if (j.evidence_part?.sig && j.evaluated) agg.parts!.push({ meta: j.evidence_part.meta, sig: j.evidence_part.sig, by_rule: j.by_rule ?? {}, e: compactEvidence(j.evaluated), r: Object.fromEntries(Object.entries(j.evaluated as Record<string, RuleEvidence>).filter(([, v]) => v.reasons?.length).map(([c, v]) => [c, v.reasons])) });
  agg.rules_loaded = Math.max(agg.rules_loaded, j.rules_loaded ?? 0); agg.name_rules_matched += j.name_rules_matched ?? 0;
  mergeCoverage(agg.coverage!, j.coverage); mergeRisk(agg.risk!, j.risk);
  agg.staff_codes += j.staff_codes ?? 0; agg.staff_resolved += j.staff_resolved ?? 0;
  agg.price_checked_items += j.price_checked_items ?? 0; agg.dept_checked_items += j.dept_checked_items ?? 0;
  if ((agg.sample?.length ?? 0) < 20) agg.sample = [...(agg.sample ?? []), ...((j.sample ?? []) as any[])].slice(0, 20);
  agg.inserted = (agg.inserted ?? 0) + (j.inserted ?? 0); agg.duplicates = (agg.duplicates ?? 0) + (j.duplicates ?? 0); agg.new_findings = (agg.new_findings ?? 0) + (j.new_findings ?? 0);
  for (const [k, n] of Object.entries((j.timing_ms ?? {}) as Record<string, number>)) (agg.timing_ms ??= {})[k] = (agg.timing_ms[k] ?? 0) + n;
}
const ruleLabel = (k: string) => RULE_LABEL[k] ?? (NOTICE_RULE_LABEL as Record<string, string>)[k] ?? (DATA_QUALITY_LABEL as Record<string, string>)[k] ?? (INPATIENT_RULE_LABEL as Record<string, string>)[k] ?? DVKT_RULE_CODES[k] ?? (k.startsWith("INTERVAL_") ? `Khoảng cách giữa các lần — ${k.slice(9).replace(/_/g, ".")}` : k.startsWith("BHXH_") ? `BHXH nêu — ${k.slice(5).replace(/_/g, " ").toLowerCase()}` : k);
// Khi nhận file, nhân viên chọn theo việc phải làm với file: danh sách trước giám định chỉ để xem nguy cơ; kết quả sau giám định quý,
// chuyên đề và thanh tra thì chọn đồng ý/không đồng ý xuất toán từng dòng (giải trình làm ở file Excel bên ngoài). "Khác" không còn trong luồng nhận file (lô cũ vẫn lọc được).
const IMPORT_KINDS: BatchKind[] = ["PRE_NOTICE", "QUARTERLY", "TOPIC", "INSPECTION", "SELF_CHECK"];
const IMPORT_KIND_LABEL: Partial<Record<BatchKind, string>> = { PRE_NOTICE: "Danh sách BHXH gửi trước giám định quý (chỉ xem nguy cơ)", QUARTERLY: "Kết quả sau giám định quý (chọn xuất toán)", TOPIC: "Chuyên đề (chọn xuất toán)", INSPECTION: "Thanh tra (chọn xuất toán)", SELF_CHECK: "Bệnh viện tự kiểm tra" };
// Cảnh báo dữ liệu nội bộ của bệnh viện (mã người hành nghề, trùng mục, ngày y lệnh, cấu trúc XML), không phải nội dung BHXH nêu: xếp sau và đánh dấu riêng.
const isInternalCheck = (code: string | null | undefined) => !!code && (code.startsWith("REF_") || code.startsWith("DQ_") || code.startsWith("XML_") || code === "DUPLICATE_ITEM");
const RISK_TONE: Record<string, string> = { LOW: "muted", MEDIUM: "warning", HIGH: "danger" };
const STATUS_TONE: Record<string, string> = { OPEN: "warning", EXPLAINED: "info", CORRECTED: "success", REJECTED: "danger", CLOSED: "muted" };
const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const dmy = (v: string | null | undefined) => (v ? v.split("-").reverse().join("/") : "—");
const quarterOptions = () => { const now = new Date(Date.now() + 7 * 3600_000); let y = now.getUTCFullYear(), qn = Math.floor(now.getUTCMonth() / 3) + 1; const out: { v: string; l: string }[] = []; for (let i = 0; i < 8; i++) { out.push({ v: `${y}-Q${qn}`, l: `Quý ${qn}/${y}` }); qn--; if (qn === 0) { qn = 4; y--; } } return out; };
const vnDate = (iso: string) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
const todayVn = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}
function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function BhytReviewClient({ departments, canManage, canRespond = false, initialTab, initialQuery, initialAddRule }: { departments: Dept[]; canManage: boolean; canRespond?: boolean; initialTab?: "guidelines" | "rules" | "topics"; initialQuery?: string; initialAddRule?: { code: string; name: string } }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [total, setTotal] = useState(0);
  const [filteredTotals, setFilteredTotals] = useState<{ count: number; amount: number; overlap_amount?: number; amount_distinct?: number; overlap_cases?: number } | null>(null);
  const [page, setPage] = useState(1);
  // Tài khoản khoa: mặc định ẩn ca đã đóng. Quản lý BHYT không đổi trạng thái nữa (chỉ chọn xuất toán) nên xem mọi dòng.
  const [status, setStatus] = useState(canManage ? "" : "NOT_CLOSED");
  const [refundFilter, setRefundFilter] = useState("");
  // Khi xem một lô: "main" = danh sách lỗi / xuất toán; "data" = cảnh báo dữ liệu (DQ_*), xem riêng, không xét xuất toán.
  const [lineGroup, setLineGroup] = useState<"main" | "data">("main");
  const [issue, setIssue] = useState("");
  const [risk, setRisk] = useState("");
  const [dept, setDept] = useState("");
  const [quarter, setQuarter] = useState("");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [kindFilter, setKindFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [importKind, setImportKind] = useState("");
  const [importLabel, setImportLabel] = useState("");
  const [importPeriod, setImportPeriod] = useState("");
  const [importObject, setImportObject] = useState("");
  const [tab, setTab] = useState<"ledger" | "lookup" | "drugs" | "report" | "dashboard" | "rules" | "topics" | "guidelines" | "config">(initialTab ?? "ledger");
  const [lookupMode, setLookupMode] = useState<"case" | "quick" | "gaps">("case");
  // Chuyển giữa Phác đồ BYT, Quy tắc, Chuyên đề kèm sẵn từ khóa tìm (bấm mã quy tắc trong phác đồ, hoặc "Xem đầy đủ phác đồ" ở dòng cảnh báo).
  const [jump, setJump] = useState<{ tab: string; q: string; n: number }>({ tab: initialTab ?? "", q: initialQuery ?? "", n: 0 });
  const openTab = (t: "rules" | "topics" | "guidelines", q: string) => { setJump((j) => ({ tab: t, q, n: j.n + 1 })); setTab(t); };
  // Bấm kết quả tìm kiếm chung khi đang ở trang này: địa chỉ đổi ?tab=&q= nhưng trang không tải lại, nên mở đúng màn ở đây.
  const firstUrl = useRef(true);
  useEffect(() => {
    if (firstUrl.current) { firstUrl.current = false; return; }
    if (initialTab) openTab(initialTab, initialQuery ?? "");
  }, [initialTab, initialQuery]);
  const [today, setToday] = useState<Today | null>(null);
  const [detected, setDetected] = useState<FileKind | null>(null);
  const [q, setQ] = useState("");
  const [staff, setStaff] = useState("");
  const dq = useDebounced(q);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success" | "warning"; text: string } | null>(null);
  const [form, setForm] = useState<Record<string, any> | null>(null);
  const [respond, setRespond] = useState<{ row: Row; rows: Row[]; status: "EXPLAINED" | "CORRECTED"; note: string } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [progress, setProgress] = useState("");
  const [pending, setPending] = useState<{ kind: "RULES" } | null>(null);
  const [rulesText, setRulesText] = useState<string | null>(null);
  const [clinical, setClinical] = useState<ClinicalIndicatorSummary | null>(null);
  const [localReview, setLocalReview] = useState<{ xml: { sheet: number; report: ReturnType<typeof inspectSheet> }[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const explainRef = useRef<HTMLInputElement>(null);
  const finalRef = useRef<HTMLInputElement>(null);
  // Kết quả nạp file chốt BHXH gần nhất (dòng file không khớp) và bảng quy tiền xuất toán theo đối tượng của lô đang xem.
  const [finalResult, setFinalResult] = useState<{ batchId: string; unmatched: FinalFileLine[]; unmatched_count: number } | null>(null);
  const [owners, setOwners] = useState<{ batchId: string; data: Record<RefundOwnerKind, OwnerTotal[]>; departments: Record<string, string>; people: Record<string, string> } | null>(null);
  const [ownerKind, setOwnerKind] = useState<RefundOwnerKind>("department");
  const rowSource = (r: Row) => r.status_source ?? statusSourceOf(batches.find((b) => b.id === r.batch_id)?.kind);
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const filterParams = useCallback(() => {
    const sp = new URLSearchParams();
    for (const [k, v] of [["status", status], ["issue_type", issue], ["risk_level", risk], ["department_id", dept], ["quarter", quarter], ["staff", staff], ["q", dq], ["batch_id", batchFilter], ["rule_code", groupFilter], ["refund", refundFilter]]) if (v) sp.set(k, v);
    if (batchFilter && canManage && !groupFilter.startsWith("DQ_")) sp.set("group", lineGroup);
    if (kindFilter && !batchFilter) { const ids = batches.filter((b) => b.kind === kindFilter).map((b) => b.id); sp.set("batch_ids", ids.length ? ids.join(",") : "00000000-0000-0000-0000-000000000000"); }
    return sp;
  }, [status, issue, risk, dept, quarter, staff, dq, batchFilter, groupFilter, refundFilter, kindFilter, batches, lineGroup, canManage]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = filterParams(); sp.set("page", String(page));
      const j = await call(`/api/bhyt-review?${sp}`, "GET");
      setRows(j.findings); setTotal(j.total); setFilteredTotals(j.filtered ? { count: j.filtered.count, amount: j.filtered.amount, overlap_amount: j.filtered.overlap_amount, amount_distinct: j.filtered.amount_distinct, overlap_cases: j.filtered.overlap_cases } : null); setSummary(j.summary); setToday(j.today ?? null);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, filterParams]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, issue, risk, dept, quarter, staff, dq, batchFilter, groupFilter, refundFilter, kindFilter, lineGroup]);
  useEffect(() => { setLineGroup("main"); }, [batchFilter]);
  const loadBatches = useCallback(async () => {
    if (!canManage) return;
    try { const j = await call(`/api/bhyt-review/batches${batchFilter ? `?id=${batchFilter}` : ""}`, "GET"); setBatches(j.batches ?? []); setGroups(j.groups ?? []); } catch { /* danh sách lô chỉ để lọc */ }
  }, [canManage, batchFilter]);
  useEffect(() => { loadBatches(); }, [loadBatches]);
  const importFieldsError = () => !importKind ? "Chọn loại nhập (tự kiểm tra, BHXH gửi trước, chuyên đề, giám định quý, thanh tra hoặc khác) trước khi ghi." : !importLabel.trim() ? "Nhập tên lô (ví dụ: Giám định quý 3/2026)." : (importKind === "TOPIC" || importKind === "QUARTERLY" || importKind === "INSPECTION") && !importPeriod ? "Chọn quý của lô." : null;
  const createBatch = async (fileName: string): Promise<string> => (await call("/api/bhyt-review/batches", "POST", { kind: importKind, label: importLabel.trim(), period: importPeriod || null, object_type: importObject || null, source_file: fileName })).id;

  const [basicSalary, setBasicSalary] = useState("");
  const [xmlStandard, setXmlStandard] = useState<"3176" | "3556">("3176");
  async function runImport(mode: "preview" | "commit") {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chọn file xuất từ HIS (.xlsx hoặc .csv)." }); return; }
    if (mode === "commit" && !pending && !window.confirm("Ghi các ca nghi sai lệch vào sổ rà soát thành một lô mới? Mỗi file là một lô riêng; cùng ca ở file khác vẫn hiện riêng trong lô đó.")) return;
    setBusy(true); setMsg(null); setPreview(null); setLocalReview(null); setClinical(null);
    let done = 0;
    let ledgerRef: ChunkLedger | null = null; let committedBatchId: string | null = null; let sheetNames: string[] = [];
    try {
      // Đọc file ngay trên trình duyệt rồi gửi từng phần (không cắt ngang một ca): file lớn không bị chặn 413 và hiện được tiến độ.
      setProgress("Đang đọc file…");
      const sheets = await readHisSheets(file);
      sheetNames = sheets.map((x) => x.sheet);
      const kind = detectFileKind(sheets);
      setDetected(kind);
      // Kết quả kiểm tra trường XML của lô (chỉ số đếm; kiểm tra chạy tại trình duyệt vì bảng XML có dữ liệu định danh) — lưu cùng báo cáo phạm vi khi ghi vào sổ.
      const xmlSummary = mode === "commit" ? summarizeXmlInspection(sheets.map(({ sheet, rows }) => { const id = sheetTable(sheet) || (sheets.length === 1 ? sheetTable(file.name) : ""); return id ? inspectSheet(id, rows) : null; })) : null;
      if (mode === "commit" && (kind === "LINES")) { const err = importFieldsError(); if (err) throw new Error(err); }
      if (kind === "TOPICS") throw new Error("Đây là file thư viện chuyên đề: nạp ở tab Chuyên đề. Ô này nhận file dòng HIS (cần cột Mã ca/Mã liên kết và Mã dịch vụ).");
      if (kind === "RULES") { setProgress(""); await importRules(mode, file); setBusy(false); return; }
      if (mode === "preview") {
        const xml = sheets.map(({ sheet, rows }, i) => { const id = sheetTable(sheet) || (sheets.length === 1 ? sheetTable(file.name) : ""); return { sheet: i + 1, report: id ? inspectSheet(id, rows) : null }; });
        setLocalReview({ xml });
        if (kind === "UNKNOWN" && xml.some(x => x.report)) { setProgress(""); setBusy(false); setMsg({ tone: "success", text: "Đã kiểm tra cấu trúc XML; file không có dòng chi phí nhận diện được nên chưa chạy quy tắc thanh toán." }); return; }
      }
      if (kind === "UNKNOWN") throw new Error("Không nhận ra loại file. File dòng HIS cần cột Mã ca/Mã liên kết và Mã dịch vụ; file quy tắc cần cột tên DVKT và ICD.");
      // Mọi sheet là bảng dòng dịch vụ đều được rà soát. File nhiều sheet: ghép thông tin ca (XML1) theo MA_LK và gộp các sheet chi phí (XML2, XML3…)
      // thành một bảng để quy tắc theo ca thấy đủ thuốc + DVKT của ca; mỗi dòng vẫn giữ vị trí sheet/dòng gốc (__SRC_ROW) cho sổ và file giải trình.
      // File chia chuyên đề (cùng dòng ở nhiều sheet) thì vẫn rà riêng từng sheet như cũ.
      const plan = planLineSheets(sheets.map((sh, si) => ({ sheet: sh.sheet, rows: tagSourceRows(sh.rows, si) })));
      const chunks = plan.tables.flatMap((t) => chunkRows(pruneUnusedColumns(redactIdentifiers(t))));
      // Chỉ số quản trị lâm sàng theo phác đồ: tính tại trình duyệt trên bảng đã gộp theo MA_LK (cần mã bệnh chính, tên dịch vụ/thuốc, giờ y lệnh); chỉ lưu số đếm.
      let clinicalSummary: ClinicalIndicatorSummary | null = null;
      try {
        const [{ parseReviewLines }, { computeClinicalIndicators }] = await Promise.all([import("@/lib/bhyt-review-engine"), import("@/lib/bhyt-clinical-indicators")]);
        clinicalSummary = computeClinicalIndicators(plan.tables.flatMap((t) => parseReviewLines(t).lines));
      } catch { clinicalSummary = null; }
      setClinical(clinicalSummary);
      if (!chunks.length) throw new Error("Không có dòng dữ liệu nào trong file (kiểm tra sheet/dòng tiêu đề).");
      const agg: Preview = newAgg();
      const batchId = mode === "commit" ? await createBatch(file.name) : null;
      committedBatchId = batchId;
      // Kiểm tra thử không ghi gì nên gửi song song (6 phần một lượt, mỗi phần thử lại 1 lần nếu máy chủ quá tải); ghi vào sổ vẫn tuần tự để số thứ tự dòng ổn định.
      // Quy tắc LIÊN NGƯỜI BỆNH (giường ghép, công suất, nhân sự trùng giờ…) cần thấy cả file: tách thành MỘT lượt gọi riêng chứa mọi dòng liên quan;
      // các phần còn lại chạy "local". Nếu tập dòng liên quan quá lớn để gửi một lần thì giữ cách cũ ("all") và máy chủ báo rõ là chưa đánh giá toàn file.
      // Quy tắc giường/công suất/công khám/hạn mức toàn viện: máy chủ trả chỉ mục KHÓA PHÂN VÙNG (giường vật lý, khoa, bàn khám, ngày) ở lượt local; trình duyệt gom dòng theo khóa đó
      // (không bỏ sót, không đếm trùng, không phụ thuộc cách chia lô). Nhân sự trùng giờ chia theo người thực hiện.
      const staffPlan = chunks.length > 1 ? buildCrossRequests(chunks) : null;
      const index: CrossIndexEntry[] = [];
      const scope = chunks.length > 1 ? "local" : "all";
      let ledger = new ChunkLedger({ local: chunks.length });
      ledgerRef = ledger;
      const sendChunk = async (i: number, override?: { rows: unknown[][]; family: string; own?: { from: string; to: string }; skipped?: number; part?: { k: number; total: number } }) => {
        const rowsOverride = override?.rows;
        const res = await fetch("/api/bhyt-review/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, file_name: file.name, batch_id: batchId ?? undefined, row_offset: mode === "commit" ? agg.findings : 0, chunk_total: chunks.length, chunk_index: override?.part?.k ?? i, part_total: override?.part?.total ?? chunks.length, scope: rowsOverride ? "cross" : scope, family: override?.family, cross_skipped: override?.skipped || undefined, own_from: override?.own?.from, own_to: override?.own?.to, rows: rowsOverride ?? chunks[i], basic_salary: basicSalary.trim() || undefined, xml_standard: xmlStandard }) });
        const raw = await res.text();
        let j: any = null; try { j = JSON.parse(raw); } catch { /* máy chủ trả trang lỗi, không phải JSON */ }
        if (!res.ok) throw new Error(j?.error || (res.status === 413 ? "Một phần dữ liệu quá lớn so với giới hạn máy chủ." : res.status === 504 || res.status === 502 ? "Máy chủ xử lý quá lâu, hãy thử lại hoặc tách file nhỏ hơn." : `Máy chủ báo lỗi ${res.status}.`));
        if (Array.isArray(j?.cross_index)) { for (const e of j.cross_index as CrossIndexEntry[]) index.push(e); delete j.cross_index; }
        return j;
      };
      const merge = (j: any) => mergePreview(agg, j);
      const parallel = mode === "preview" ? 6 : 1;
      for (let i = 0; i < chunks.length; i += parallel) {
        setProgress(`Đang ${mode === "commit" ? "ghi" : "kiểm tra"} phần ${Math.min(i + parallel, chunks.length)}/${chunks.length}… (${agg.lines.toLocaleString("vi-VN")} dòng đã xử lý)`);
        // Kiểm tra thử không ghi gì nên thử lại an toàn 1 lần khi một phần gặp lỗi mạng/quá tải (không đứt cả lô).
        const withRetry = async (idx: number) => { try { return await sendChunk(idx); } catch (e) { if (mode !== "preview") throw e; await new Promise((r) => setTimeout(r, 1500)); return sendChunk(idx); } };
        const batch = await Promise.all(Array.from({ length: Math.min(parallel, chunks.length - i) }, (_, k) => withRetry(i + k)));
        batch.forEach((j, k) => { if (ledger.record("local", i + k)) merge(j); }); // phần đã được ghi nhận thì không cộng lại
        done = Math.min(i + parallel, chunks.length);
      }
      if (staffPlan) {
        const part = buildPartitionRequests(chunks, index);
        const requests = [...staffPlan.requests, ...part.requests];
        const skipped = [...staffPlan.skipped, ...part.skipped];
        ledger = new ChunkLedger({ local: chunks.length, cross: requests.length }); // nạp lại: phần local đã xong được ghi nhận lại bên dưới
        for (let c = 0; c < chunks.length; c++) ledger.record("local", c);
        ledgerRef = ledger;
        for (const [k, rq] of requests.entries()) {
          setProgress(`Đang kiểm tra các quy tắc liên người bệnh trên toàn file… (${k + 1}/${requests.length})`);
          const j = await sendChunk(0, { ...rq, skipped: k === 0 ? skipped.length : undefined, part: { k, total: requests.length } }); const lines = agg.lines; merge(j); agg.lines = lines; ledger.record("cross", k); // dòng đã đếm ở các phần; lượt này chỉ thêm phát hiện/độ phủ
        }
        if (skipped.length && agg.coverage) agg.coverage.insufficient_data = [...(agg.coverage.insufficient_data ?? []), { key: "cross_family_skipped", count: skipped.length, reason: `Nhóm quy tắc liên người bệnh chưa đánh giá được toàn file: ${skipped.map((x) => x.reason).slice(0, 3).join("; ")}.` }];
      }
      if (plan.note && agg.coverage) agg.coverage.insufficient_data = [...(agg.coverage.insufficient_data ?? []), plan.note];
      setProgress("");
      if (agg.lines === 0) throw new Error("Không đọc được dòng dữ liệu nào: kiểm tra file có cột Mã ca/Mã HSBA và Mã dịch vụ/thuốc/VTYT.");
      const verdict = ledger.verify();
      if (batchId) await call("/api/bhyt-review/batches", "PATCH", { id: batchId, rows_checked: agg.lines, by_rule: agg.by_rule, parts: agg.parts, coverage: agg.coverage, integrity: { complete: verdict.complete, reason: verdict.reason }, xml_fields: xmlSummary ?? undefined, clinical: clinicalSummary ?? undefined, sheets: sheetNames });
      if (!verdict.complete) throw new Error(verdict.reason ?? "Chưa xử lý đủ các phần của file.");
      setPreview(agg);
      if (mode === "commit") { setMsg({ tone: "success", text: `Đã ghi kết quả từ ${agg.lines.toLocaleString("vi-VN")} dòng: ${(agg.flagged_lines ?? 0).toLocaleString("vi-VN")} dòng có phát hiện (${agg.inserted} nội dung mới${agg.duplicates ? `, ${agg.duplicates} nội dung đã có nên bỏ qua` : ""}). Sổ hiện mỗi dòng file một dòng, gom mọi phát hiện của dòng đó.${plan.merged.length ? ` Các sheet ${plan.merged.join(", ")} được gộp theo MA_LK để rà chung theo ca; sổ vẫn ghi đúng sheet và dòng gốc.` : plan.note ? " Các sheet chi phí được rà riêng (file chia theo chuyên đề)." : ""}` }); if (fileRef.current) fileRef.current.value = ""; setPreview(null); await Promise.all([load(), loadBatches()]); }
    } catch (e: any) {
      setProgress("");
      // Import ngắt giữa chừng: đánh dấu lô CHƯA ĐỦ DỮ LIỆU để báo cáo phạm vi không hiện "Đạt" cho phần chưa chạy.
      if (committedBatchId) { const v = ledgerRef?.verify(); try { await call("/api/bhyt-review/batches", "PATCH", { id: committedBatchId, by_rule: {}, coverage: null, integrity: { complete: false, reason: v?.reason ?? `Lần nhập bị ngắt: ${String(e?.message ?? "lỗi").slice(0, 200)}` }, sheets: sheetNames }); } catch { /* lô vẫn không có báo cáo phạm vi nên không thể hiện Đạt */ } }
      setMsg({ tone: "error", text: mode === "commit" && done > 0 ? `${e.message} Đã ghi xong ${done} phần trước đó; nhập lại cùng file là an toàn (ca đã có được giữ nguyên, không tạo trùng).` : e.message });
      if (mode === "commit" && done > 0) await load();
    }
    setBusy(false);
  }
  async function deleteBatch() {
    const b = batches.find((x) => x.id === batchFilter); if (!b) return;
    const typed = window.prompt(`Xóa lô "${b.label}" cùng ${b.finding_count} phát hiện của lô này? Danh mục, cấu hình, bộ quy tắc và các lô khác KHÔNG bị ảnh hưởng. Hành động không hoàn tác được (có ghi nhật ký).\n\nGõ đúng tên lô để xác nhận:`);
    if (typed === null) return;
    setBusy(true); setMsg(null);
    try { const j = await call("/api/bhyt-review/batches", "DELETE", { id: b.id, confirm: typed.trim() }); setMsg({ tone: "success", text: `Đã xóa lô "${b.label}" (${j.deleted_findings ?? 0} phát hiện).` }); setBatchFilter(""); setGroupFilter(""); await Promise.all([load(), loadBatches()]); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function downloadFindings() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/bhyt-review/export?${filterParams()}`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Không tải được danh sách.");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `bhyt-ca-${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date())}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không tải được danh sách." });
    } finally { setBusy(false); }
  }
  // Tải lại CHÍNH file đã nhập (đọc ngay trên trình duyệt, không gửi lên máy chủ), giữ nguyên mọi dòng, chỉ thêm 2 cột cuối bảng:
  // "Lỗi QARICA bắt" và "Xuất toán" (lựa chọn của dòng). Giải trình anh/chị làm tiếp trên file này ở Excel.
  async function exportRefundFile(file: File, b: Batch) {
    setBusy(true); setMsg(null);
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error("Chỉ ghi được vào file .xlsx. File .csv/.xls: mở bằng Excel, lưu thành .xlsx rồi nhập lại.");
      const [{ appendExplainColumn, checkAgainstFile, refundFileLines, ERRORS_COLUMN_TITLE, REFUND_COLUMN_TITLE }, { findLinesHeader }] = await Promise.all([import("@/lib/bhyt-explain-file"), import("@/lib/bhyt-review-engine")]);
      const j = await call(`/api/bhyt-review/explain-file?batch_id=${encodeURIComponent(b.id)}`, "GET");
      const { lines, unmapped } = refundFileLines(j.findings ?? [], (f) => caseGuide(f.rule_code, (f as { source_file?: string | null }).source_file)?.title ?? (f.rule_code ? ruleLabel(f.rule_code) : ""));
      if (!lines.length) throw new Error(unmapped ? "Lô này nhập trước khi QARICA lưu số dòng của file gốc nên chưa ghi ngược vào file được. Nhập lại file vào một lô mới để dùng chức năng này." : "Lô này chưa có dòng nào có phát hiện.");
      const sheets = await readHisSheets(file);
      const { matched, mismatched } = checkAgainstFile(lines, sheets.map((x) => x.rows));
      if (mismatched.length) throw new Error(matched.length ? `File này đã khác file nhập vào lô: ${mismatched.length.toLocaleString("vi-VN")} dòng có phát hiện không còn đúng vị trí/mã ca (vd dòng ${mismatched[0].row}${sheets.length > 1 ? ` sheet ${sheets[mismatched[0].sheet]?.sheet ?? mismatched[0].sheet + 1}` : ""}). Chọn đúng bản file đã nhập, chưa thêm/xóa dòng.` : "File này không khớp với lô đang xem. Chọn đúng file đã nhập vào lô.");
      const withRefund = batchHasRefund(b.kind);
      const errs = new Map<number, Map<number, string>>(), decs = new Map<number, Map<number, string>>();
      for (const l of matched) {
        (errs.get(l.sheet) ?? errs.set(l.sheet, new Map()).get(l.sheet)!).set(l.row, l.text);
        (decs.get(l.sheet) ?? decs.set(l.sheet, new Map()).get(l.sheet)!).set(l.row, l.decision);
      }
      const spec = (m: Map<number, Map<number, string>>) => [...m].map(([si, notes]) => ({ name: sheets[si].sheet, header: findLinesHeader(sheets[si].rows) + 1, notes }));
      let out = appendExplainColumn(new Uint8Array(await file.arrayBuffer()), spec(errs), ERRORS_COLUMN_TITLE);
      if (withRefund) out = appendExplainColumn(out, spec(decs), REFUND_COLUMN_TITLE);
      const url = URL.createObjectURL(new Blob([out as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const link = document.createElement("a");
      link.href = url; link.download = `${file.name.replace(/\.xlsx$/i, "")} - QARICA.xlsx`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const blank = matched.filter((l) => !l.decision).length;
      setMsg({ tone: "success", text: `Đã tạo file từ đúng file đã nhập: giữ nguyên mọi dòng, thêm ${withRefund ? "2 cột “Lỗi QARICA bắt” và “Xuất toán”" : "cột “Lỗi QARICA bắt”"} ở cuối bảng cho ${matched.length.toLocaleString("vi-VN")} dòng có phát hiện${withRefund && blank ? `; ${blank.toLocaleString("vi-VN")} dòng chưa chọn nên cột Xuất toán để trống` : ""}${unmapped ? `; ${unmapped.toLocaleString("vi-VN")} phát hiện cấp ca không gắn với dòng nào nên không ghi vào file` : ""}.` });
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không tạo được file." });
    } finally { setBusy(false); }
  }
  // Nạp file chốt của BHXH sau giải trình: đọc ngay trên trình duyệt, chỉ gửi mã liên kết + mã dịch vụ + ngày + tiền xuất toán của từng dòng.
  // Dòng của lô còn trong file = Đồng ý xuất toán (tiền theo file chốt nếu có cột), dòng không còn = Không đồng ý. Xem trước rồi mới ghi.
  async function applyFinalFile(file: File, b: Batch) {
    setBusy(true); setMsg(null); setFinalResult(null);
    try {
      if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw new Error("Chọn file Excel (.xlsx) hoặc .csv của BHXH.");
      const { parseReviewLines } = await import("@/lib/bhyt-review-engine");
      const sheets = await readHisSheets(file);
      const lines: FinalFileLine[] = [];
      for (const sh of sheets) {
        const p = parseReviewLines(sh.rows);
        for (const l of p.lines) lines.push({ case_ref: l.case_ref, item_code: l.item_code, dates: [l.order_date, l.exec_date, l.result_date].filter((d): d is string => !!d).map((d) => d.slice(0, 10)), refused_amount: typeof l.refused_amount === "number" ? l.refused_amount : null, ...(sheets.length > 1 ? { where: sh.sheet } : {}) });
      }
      if (!lines.length) throw new Error("Không đọc được dòng nào trong file chốt. File cần cột mã liên kết (MA_LK) và mã dịch vụ/thuốc/VTYT.");
      const d = await call("/api/bhyt-review/refund", "POST", { action: "APPLY_FINAL", batch_id: b.id, lines, dry: true });
      const n = (x: number) => x.toLocaleString("vi-VN");
      if (!d.agree_lines) { setFinalResult({ batchId: b.id, unmatched: d.unmatched ?? [], unmatched_count: d.unmatched_count ?? 0 }); throw new Error(`File chốt có ${n(d.file_lines)} dòng nhưng không dòng nào khớp với lô "${b.label}". Kiểm tra đúng lô và đúng file.`); }
      const ok = window.confirm(`Nạp file chốt vào lô "${b.label}":\n\n• ${n(d.agree_lines)} dòng còn trong file chốt → ${REFUND_LABEL.AGREE}${d.amount_from_file_lines ? ` (${n(d.amount_from_file_lines)} dòng lấy tiền theo cột xuất toán của file)` : " (file không có cột tiền xuất toán, giữ tiền cũ)"}\n• ${n(d.disagree_lines)} dòng không còn trong file → ${REFUND_LABEL.DISAGREE}${d.unmatched_count ? `\n• ${n(d.unmatched_count)} dòng của file không khớp dòng nào của lô (sẽ liệt kê để anh/chị xem)` : ""}\n\nTiền xuất toán sau khi nạp: ${money(d.summary?.agree_amount ?? 0)}.\nLựa chọn cũ của các dòng sẽ được thay. Ghi?`);
      if (!ok) return;
      const j = await call("/api/bhyt-review/refund", "POST", { action: "APPLY_FINAL", batch_id: b.id, lines, dry: false });
      setFinalResult({ batchId: b.id, unmatched: j.unmatched ?? [], unmatched_count: j.unmatched_count ?? 0 });
      setMsg({ tone: "success", text: `Đã nạp file chốt: ${n(j.agree_lines)} dòng đồng ý xuất toán, ${n(j.disagree_lines)} dòng không đồng ý. Danh sách đang chỉ hiện các dòng bị xuất toán.${j.unmatched_count ? ` ${n(j.unmatched_count)} dòng file chốt không khớp, xem bên dưới.` : ""} Kiểm tra lại rồi bấm Duyệt lô để chốt tiền.` });
      setRefundFilter("AGREE");
      await Promise.all([load(), loadBatches(), loadOwners(b)]);
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không nạp được file chốt." });
    } finally { setBusy(false); }
  }
  async function loadOwners(b: { id: string }) {
    try { const j = await call("/api/bhyt-review/refund", "POST", { action: "OWNERS", batch_id: b.id }); setOwners({ batchId: b.id, data: j.owners, departments: j.departments ?? {}, people: j.people ?? {} }); }
    catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }
  async function saveManual() {
    if (!form) return;
    setBusy(true); setMsg(null);
    try { await call("/api/bhyt-review", "POST", form); setForm(null); setMsg({ tone: "success", text: "Đã ghi nhận ca." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function saveRespond() {
    if (!respond) return;
    if (!respond.note.trim()) { setMsg({ tone: "error", text: "Cần ghi nội dung giải trình/điều chỉnh." }); return; }
    setBusy(true);
    // Một dòng có thể gồm nhiều phát hiện: trả lời áp cho mọi phát hiện của dòng đã gửi về khoa và còn chờ trả lời.
    let done = 0;
    try {
      for (const r of respond.rows) { if (!r.sent_at || !(r.status === "OPEN" || r.status === "EXPLAINED")) continue; await call(`/api/bhyt-review/${r.id}/respond`, "PATCH", { status: respond.status, note: respond.note, updated_at: r.updated_at }); done++; }
      setRespond(null); setMsg({ tone: "success", text: `Đã gửi trả lời về phòng QLCL/BHYT (${done} nội dung của dòng).` }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: done ? `${e.message} Đã trả lời xong ${done} nội dung trước đó.` : e.message }); if (done) await load(); } finally { setBusy(false); }
  }
  // Hạn trả file giải trình cho BHXH của lô (để trống nếu công văn/biên bản chưa ghi hạn).
  async function saveDueDate(b: Batch, due: string) {
    setBusy(true); setMsg(null);
    try { await call("/api/bhyt-review/batches", "PATCH", { id: b.id, response_due_date: due || null }); setMsg({ tone: "success", text: due ? `Đã đặt hạn trả BHXH cho lô "${b.label}": ${dmy(due)}.` : `Đã bỏ hạn trả của lô "${b.label}".` }); await loadBatches(); }
    catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  // Xuất toán: mỗi dòng file chọn Đồng ý / Không đồng ý (bấm lại nút đang chọn để bỏ chọn); quản lý BHYT duyệt cả lô để chốt tiền.
  async function decide(batchId: string, ids: string[], decision: RefundDecision | null) {
    setBusy(true); setMsg(null);
    try {
      const j = await call("/api/bhyt-review/refund", "POST", { action: "DECIDE", batch_id: batchId, finding_ids: ids, decision });
      // Cập nhật tại chỗ để dòng không nhảy khỏi trang; số liệu của lô lấy lại từ máy chủ.
      const set = new Set(ids);
      setRows((rs) => rs.map((r) => (set.has(r.id) ? { ...r, refund_decision: decision } : r)));
      if (j.summary) setBatches((bs) => bs.map((b) => (b.id === batchId ? { ...b, refund: j.summary } : b)));
      if (owners?.batchId === batchId) void loadOwners({ id: batchId });
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); await load(); }
    setBusy(false);
  }
  async function decideRest(b: Batch, decision: RefundDecision) {
    setBusy(true); setMsg(null);
    try {
      const d = await call("/api/bhyt-review/refund", "POST", { action: "DECIDE_REST", batch_id: b.id, decision, dry: true });
      if (!d.lines) { setMsg({ tone: "success", text: "Mọi dòng của lô đã có lựa chọn." }); return; }
      if (!window.confirm(`Chọn “${REFUND_LABEL[decision]}” cho ${d.lines.toLocaleString("vi-VN")} dòng chưa chọn của lô "${b.label}"? Các dòng đã chọn giữ nguyên.`)) return;
      const j = await call("/api/bhyt-review/refund", "POST", { action: "DECIDE_REST", batch_id: b.id, decision, dry: false });
      setMsg({ tone: "success", text: `Đã chọn “${REFUND_LABEL[decision]}” cho ${j.lines.toLocaleString("vi-VN")} dòng.` });
      await Promise.all([load(), loadBatches(), owners?.batchId === b.id ? loadOwners(b) : null]);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); } finally { setBusy(false); }
  }
  async function approveBatch(b: Batch) {
    const s = b.refund; if (!s) return;
    if (!window.confirm(`Duyệt lô "${b.label}" và chốt tiền xuất toán ${money(s.agree_amount)} (${s.agree_lines.toLocaleString("vi-VN")} dòng đồng ý${s.agree_no_amount_lines ? `, trong đó ${s.agree_no_amount_lines.toLocaleString("vi-VN")} dòng file không có số tiền` : ""}; ${s.disagree_lines.toLocaleString("vi-VN")} dòng không đồng ý)?\n\nSau khi duyệt, lô bị khóa. Cần chỉnh thì bấm “Mở lại lô”.`)) return;
    setBusy(true); setMsg(null);
    try {
      const j = await call("/api/bhyt-review/refund", "POST", { action: "APPROVE", batch_id: b.id });
      setMsg({ tone: "success", text: `Đã duyệt lô "${b.label}". Tiền xuất toán chốt: ${money(j.summary?.agree_amount ?? s.agree_amount)}.` });
      await Promise.all([load(), loadBatches()]);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); await loadBatches(); } finally { setBusy(false); }
  }
  async function reopenBatch(b: Batch) {
    if (!window.confirm(`Mở lại lô "${b.label}"? Tiền xuất toán đã chốt (${money(b.refund_approved_amount)}) sẽ bỏ chốt; chỉnh xong cần duyệt lại.`)) return;
    setBusy(true); setMsg(null);
    try { await call("/api/bhyt-review/refund", "POST", { action: "REOPEN", batch_id: b.id }); setMsg({ tone: "success", text: `Đã mở lại lô "${b.label}". Chỉnh lựa chọn rồi duyệt lại.` }); await Promise.all([load(), loadBatches()]); }
    catch (e: any) { setMsg({ tone: "error", text: e.message }); } finally { setBusy(false); }
  }
  // Phiếu điều kiện (Tra cứu, Kiểm một ca, Danh mục kỹ thuật, Chỗ còn thiếu căn cứ): mục chưa có quy tắc ICD → mở Cấu hình, thêm sẵn
  // một dòng ở ô Quy tắc chẩn đoán - chỉ định để điền ICD và căn cứ. Người không có quyền quản lý: báo cần phòng KHTH bổ sung.
  const [ruleDraftOpen, setRuleDraftOpen] = useState(false);
  const addRuleDraft = useCallback(async (code: string, name: string) => {
    if (!code) return;
    if (!canManage) { setTab("rules"); setMsg({ tone: "warning", text: `Chưa có quy tắc ICD cho "${name || code}". Chỉ người quản lý Rà soát BHYT thêm được quy tắc: báo phòng KHTH bổ sung, kèm căn cứ (quy trình kỹ thuật, hướng dẫn của Bộ Y tế).` }); return; }
    setTab("config"); setRuleDraftOpen(true);
    try {
      const j = await call("/api/bhyt-review/rules", "GET");
      const base = (j.rules as any[]).map((r) => [r.item_code, r.icd_prefix, r.note ?? ""].join("\t")).join("\n");
      setRulesText(`${base}${base ? "\n" : ""}${code}\t\t${name ? `${name}. ` : ""}Căn cứ: `);
      setMsg({ tone: "warning", text: `Đã thêm dòng cho "${name || code}" ở cuối ô Quy tắc chẩn đoán - chỉ định bên dưới: điền tiền tố ICD được chỉ định vào cột 2 (vd M80, M48.5), ghi căn cứ ở cột 3, rồi bấm Lưu quy tắc.` });
    } catch (err: any) { setMsg({ tone: "error", text: err.message }); }
  }, [canManage]);
  useEffect(() => {
    const onAdd = (e: Event) => { e.preventDefault(); const d = (e as CustomEvent<{ code: string; name: string }>).detail; if (d) addRuleDraft(d.code, d.name); };
    window.addEventListener(ADD_ICD_RULE_EVENT, onAdd);
    return () => window.removeEventListener(ADD_ICD_RULE_EVENT, onAdd);
  }, [addRuleDraft]);
  useEffect(() => { if (initialAddRule) addRuleDraft(initialAddRule.code, initialAddRule.name); }, [initialAddRule, addRuleDraft]);
  async function openRules() {
    try { const j = await call("/api/bhyt-review/rules", "GET"); setRulesText((j.rules as any[]).map((r) => [r.item_code, r.icd_prefix, r.note ?? ""].join("\t")).join("\n")); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }
  const [rulesPreview, setRulesPreview] = useState<{ exclusion_pairs?: number; total: number; allow: number; deny: number; services: number; sheets: { name: string; used: boolean; services: number }[] } | null>(null);
  async function importRules(mode: "preview" | "commit", given?: File) {
    const file = given ?? fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chọn file Excel quy tắc ICD (.xlsx)." }); return; }
    if (mode === "commit" && !window.confirm(`Nạp “${file.name}”? Chỉ thay nhóm có dữ liệu trong file này (quy tắc ICD hoặc cặp dịch vụ). Giữ nguyên nhóm còn lại, file khác tên và quy tắc khai tay.`)) return;
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("mode", mode);
      const res = await fetch("/api/bhyt-review/rules/import", { method: "POST", body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Không nạp được file.");
      setRulesPreview(j);
      if (mode === "preview") { setPending({ kind: "RULES" }); setMsg({ tone: "success", text: `Nhận diện: file quy tắc chẩn đoán, ${j.services} dịch vụ (${j.allow} dòng chỉ định, ${j.deny} dòng chống chỉ định, ${j.exclusion_pairs ?? 0} cặp không thanh toán đồng thời). Bấm “Nạp” để lưu (chỉ thay nhóm có dữ liệu của file trùng tên).` }); }
      if (mode === "commit") { setPending(null); setMsg({ tone: "success", text: `Đã nạp ${j.total} quy tắc ICD và ${j.exclusion_pairs ?? 0} cặp dịch vụ.` }); setRulesPreview(null); if (fileRef.current) fileRef.current.value = ""; }
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const [bulkDue, setBulkDue] = useState("");
  const [assignDept, setAssignDept] = useState("");
  const [bulkPlan, setBulkPlan] = useState<{ preview: string; skipped_by_source: number; action: "SEND" | "ASSIGN_DEPARTMENT"; affected: number; amount: number; skipped_no_department: number } | null>(null);
  async function runBulk(action: "SEND" | "ASSIGN_DEPARTMENT", dry: boolean) {
    setBusy(true); setMsg(null);
    try {
      const j = await call("/api/bhyt-review/bulk", "POST", { action, dry, preview: dry ? undefined : bulkPlan?.preview, filters: Object.fromEntries(filterParams()), due_date: bulkDue || undefined, department_id: assignDept || undefined });
      if (dry) setBulkPlan({ preview: j.preview, skipped_by_source: j.skipped_by_source, action, affected: j.affected, amount: j.amount, skipped_no_department: j.skipped_no_department ?? 0 });
      else { setBulkPlan(null); setMsg({ tone: "success", text: `${action === "SEND" ? "Đã gửi về khoa" : "Đã gán khoa cho"} ${j.affected.toLocaleString("vi-VN")} ca.` }); await load(); }
    } catch (e: any) { setBulkPlan(null); setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const [limitsText, setLimitsText] = useState<string | null>(null);
  async function openLimits() {
    try { const j = await call("/api/bhyt-review/limits", "GET"); setLimitsText((j.limits as any[]).map((l) => [l.scope, l.match_type, l.match_value, l.max_quantity, l.note ?? ""].join(" ; ")).join("\n")); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }
  async function saveLimits() {
    if (limitsText === null || !window.confirm("Thay toàn bộ giới hạn hiện có bằng danh sách này?")) return;
    setBusy(true); setMsg(null);
    try { const j = await call("/api/bhyt-review/limits", "PUT", { text: limitsText }); setMsg({ tone: "success", text: `Đã lưu ${j.count} giới hạn.` }); setLimitsText(null); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function saveRules() {
    if (rulesText === null) return;
    const rules = rulesText.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [item_code, icd_prefix, ...note] = l.split(/\t|;/); return { item_code, icd_prefix, note: note.join(" ") }; });
    if (!window.confirm(`Thay toàn bộ quy tắc khai tay bằng ${rules.length} dòng này?`)) return;
    setBusy(true); setMsg(null);
    try { const j = await call("/api/bhyt-review/rules", "PUT", { rules }); setMsg({ tone: "success", text: `Đã lưu ${j.count} quy tắc.` }); setRulesText(null); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  const deptView = !canManage && canRespond; // tài khoản khoa: chỉ thấy việc của khoa mình
  const kpis = summary ? (deptView ? [
    { label: "Ca khoa chưa trả lời", value: summary.open },
    { label: "Đã trả lời, chờ phòng QLCL/BHYT duyệt", value: today?.explained ?? 0 },
  ] : [
    { label: "Ca chưa xử lý", value: summary.open },
    { label: "Nguy cơ cao chưa xử lý", value: summary.high_open },
    { label: "Tiền chính thức chưa xử lý", value: money(summary.amount_open) },
    { label: "Xuất toán đã duyệt", value: money(batches.reduce((n, b) => n + (b.refund_approved_at ? Number(b.refund_approved_amount ?? 0) : 0), 0)) },
  ]) : [];

  return (
    <>
      {deptView ? <nav className="module-tabs" role="tablist" aria-label="Các màn của khoa">
        <button type="button" role="tab" aria-selected={tab !== "dashboard"} className={tab !== "dashboard" ? "active" : ""} onClick={() => setTab("ledger")}>Ca gửi về khoa</button>
        <button type="button" role="tab" aria-selected={tab === "dashboard"} className={tab === "dashboard" ? "active" : ""} onClick={() => setTab("dashboard")}>Số liệu của khoa</button>
      </nav> : <nav className="module-tabs" role="tablist" aria-label="Các màn của Rà soát chi phí BHYT">
        {/* Luồng chính: nhận file → xem lỗi → (giải trình ở file Excel bên ngoài) → chọn đồng ý/không đồng ý xuất toán từng dòng → duyệt cả lô. */}
        <button type="button" role="tab" aria-selected={tab === "ledger"} className={tab === "ledger" ? "active" : ""} onClick={() => setTab("ledger")}>Rà soát</button>
        <button type="button" role="tab" aria-selected={tab === "lookup"} className={tab === "lookup" ? "active" : ""} onClick={() => setTab("lookup")}>Tra cứu</button>
        <button type="button" role="tab" aria-selected={tab === "drugs"} className={tab === "drugs" ? "active" : ""} onClick={() => setTab("drugs")}>Danh mục thuốc</button>
        <button type="button" role="tab" aria-selected={tab === "dashboard" || tab === "report"} className={tab === "dashboard" || tab === "report" ? "active" : ""} onClick={() => setTab("dashboard")}>Tổng hợp cho quản lý</button>
        <button type="button" role="tab" aria-selected={tab === "rules"} className={tab === "rules" ? "active" : ""} onClick={() => setTab("rules")}>Quy tắc</button>
        <button type="button" role="tab" aria-selected={tab === "topics"} className={tab === "topics" ? "active" : ""} onClick={() => setTab("topics")}>Chuyên đề</button>
        <button type="button" role="tab" aria-selected={tab === "guidelines"} className={tab === "guidelines" ? "active" : ""} onClick={() => setTab("guidelines")}>Phác đồ BYT</button>
        {/* Cấu hình dùng chung tách tab riêng: trước nằm dưới danh sách quy tắc dài, phải cuộn rất xa mới thấy. */}
        {canManage ? <button type="button" role="tab" aria-selected={tab === "config"} className={tab === "config" ? "active" : ""} onClick={() => setTab("config")}>Cấu hình</button> : null}
      </nav>}
      {!canManage && canRespond ? <p className="scope-note">Bạn chỉ thấy các ca phòng QLCL/BHYT đã gửi về khoa của bạn. Bấm “Trả lời” để giải trình hoặc báo đã điều chỉnh; phòng QLCL/BHYT sẽ xem xét và đóng ca.</p> : null}
      {tab === "rules" ? <BhytRulesPanel key={`r${jump.tab === "rules" ? jump.n : 0}`} canManage={canManage} editable initialQuery={jump.tab === "rules" ? jump.q : ""} onOpenGuideline={(q) => openTab("guidelines", q)} /> : null}
      {tab === "lookup" ? (
        <>
          <div className="toolbar-left bhyt-lookup-mode" role="tablist" aria-label="Kiểu tra cứu">
            <button type="button" role="tab" aria-selected={lookupMode === "case"} className={`button small ${lookupMode === "case" ? "primary" : "secondary"}`} onClick={() => setLookupMode("case")}>Kiểm một ca</button>
            <button type="button" role="tab" aria-selected={lookupMode === "quick"} className={`button small ${lookupMode === "quick" ? "primary" : "secondary"}`} onClick={() => setLookupMode("quick")}>Tra cứu nhanh</button>
            <button type="button" role="tab" aria-selected={lookupMode === "gaps"} className={`button small ${lookupMode === "gaps" ? "primary" : "secondary"}`} onClick={() => setLookupMode("gaps")}>Chỗ còn thiếu căn cứ</button>
          </div>
          {lookupMode === "case" ? <BhytCheckCasePanel departments={departments} /> : lookupMode === "quick" ? <BhytLookupPanel /> : <BhytGapsPanel canManage={canManage} />}
        </>
      ) : null}
      {tab === "drugs" && !deptView ? <BhytDrugCatalogPanel /> : null}
      {tab === "topics" && !deptView ? <BhytTopicsPanel key={`t${jump.tab === "topics" ? jump.n : 0}`} canManage={canManage} initialQuery={jump.tab === "topics" ? jump.q : ""} onOpenGuideline={(q) => openTab("guidelines", q)} /> : null}
      {tab === "guidelines" && !deptView ? <BhytGuidelineLibraryPanel key={`g${jump.tab === "guidelines" ? jump.n : 0}`} canManage={canManage} initialQuery={jump.tab === "guidelines" ? jump.q : ""} onOpenRule={(c) => openTab("rules", c)} onOpenTopic={(c) => openTab("topics", c)} /> : null}
      {tab === "dashboard" && !deptView ? <><div className="tc-kpis">{kpis.map((k) => <div className="tc-kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong></div>)}</div><p className="tiny muted">Số chung toàn viện, không đổi theo bộ lọc. Xuất toán đã duyệt là tổng tiền các dòng “Đồng ý xuất toán” của những lô đã duyệt.</p></> : null}
      {tab === "dashboard" ? <BhytDashboardPanel quarters={quarterOptions()} deptName={deptName} onOpenDoctor={(code) => { setStaff(code); setTab("ledger"); }} onOpenDepartment={(id) => { setDept(id); setTab("ledger"); }} ruleLabel={ruleLabel} /> : null}
      {tab === "dashboard" && !deptView ? <BhytClinicalIndicatorsPanel onOpenGuideline={(q) => openTab("guidelines", q)} /> : null}
      {(tab === "report" || tab === "dashboard") && !deptView ? <BhytReportPanel quarters={quarterOptions()} deptName={deptName} ruleLabel={ruleLabel} /> : null}
      {(tab === "rules" || tab === "config") && msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      {canManage && tab === "config" ? (
        <section className="panel">
          <div className="panel-head"><h2>Cấu hình dùng chung</h2></div>
          <div className="panel-body">
              <h3>Mã khoa trong file HIS/XML</h3>
              <BhytDepartmentCodesPanel departments={departments} />
              <h3>Nhân sự đăng ký KCB BHYT (BHXH)</h3>
              <BhytStaffRegistrationPanel />
              <h3>Dữ liệu tham chiếu (danh mục, thiết bị, nhân sự, phim)</h3>
              <BhytReferencePanel />
              <h3>Danh mục VTYT trúng thầu (giá thầu, nhà thầu, hiệu lực)</h3>
              <BhytVtytCatalogPanel />
              <h3>Kiểm tra nâng cao</h3>
              <p className="subline">Danh mục và giới hạn đã lưu được sử dụng tự động khi rà soát. Chuẩn XML và lương cơ sở hiện áp dụng cho phiên làm việc này.</p>
              
              <label className="field">Chuẩn dữ liệu XML</label>
              <select value={xmlStandard} onChange={(e) => { setXmlStandard(e.target.value as "3176" | "3556"); setPreview(null); }} aria-label="Chuẩn dữ liệu XML" className="tc-select">
                <option value="3176">QĐ 3176 (chuẩn cổng giám định đang chạy)</option>
                <option value="3556">QĐ 3556 (chuẩn mới, cổng chưa áp dụng)</option>
              </select>
              <label className="field">Lương cơ sở (VNĐ) — kiểm trần cùng chi trả 6 TLCS</label>
  <input type="text" inputMode="numeric" value={basicSalary} onChange={(e) => { setBasicSalary(e.target.value); setPreview(null); }} placeholder="Ví dụ 2340000" aria-label="Lương cơ sở" title="Chỉ dùng cho quy tắc cùng chi trả lũy kế vượt 6 tháng lương cơ sở (QĐ 3556). Để trống thì bỏ qua quy tắc này." />
              <details className="tc-details" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && limitsText === null) openLimits(); }}>
                <summary>Giới hạn số lượng theo ngày/ca (tùy chọn)</summary>
                {limitsText !== null ? (
                  <>
                    <p className="subline">Mỗi dòng một giới hạn: <code>phạm vi ; kiểu khớp ; giá trị ; tối đa ; ghi chú</code>. Phạm vi: CASE_DAY (tổng trong một ca một ngày), CASE (tổng trong một ca), FACILITY_DAY (số ca trong ngày toàn cơ sở, vd công suất chạy thận). Kiểu khớp: CODE (đúng mã), PREFIX (đầu mã, vd 17. là phục hồi chức năng), NAME (tên chứa cụm từ). Ví dụ: <code>FACILITY_DAY ; NAME ; thận nhân tạo ; 40 ; 10 máy x 4 ca</code></p>
                    <textarea rows={5} value={limitsText} onChange={(e) => setLimitsText(e.target.value)} aria-label="Giới hạn số lượng" />
                    <button type="button" className="button primary" disabled={busy} onClick={saveLimits}>Lưu giới hạn</button>
                  </>
                ) : <p className="subline">Đang tải...</p>}
              </details>
              <details className="tc-details" open={ruleDraftOpen ? true : undefined} onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && rulesText === null) openRules(); }}>
                <summary>Quy tắc chẩn đoán - chỉ định (tùy chọn)</summary>
                <p className="subline"><strong>Nạp từ file Excel hướng dẫn</strong> (cột tên DVKT + cột ICD chỉ định/chống chỉ định): chọn file ở ô “Nhập file” trong Sổ rà soát, hệ thống tự nhận ra. Quy tắc chỉ để cảnh báo, không tự kết luận xuất toán; khớp theo tên dịch vụ, nên tên trong file HIS cần giống tên trong file quy tắc.</p>
                <div className="tc-actions">
                </div>
                {rulesPreview ? <p className="subline">{rulesPreview.services} dịch vụ: {rulesPreview.allow} dòng chỉ định, {rulesPreview.deny} dòng chống chỉ định, {rulesPreview.exclusion_pairs ?? 0} cặp không thanh toán đồng thời. Sheet dùng được: {rulesPreview.sheets.filter((x) => x.used).map((x) => `${x.name} (${x.services})`).join(", ") || "không có"}.</p> : null}
                {rulesText !== null ? (
                  <>
                    <p className="subline">Khai tay theo mã. Mỗi dòng: mã dịch vụ/thuốc, tiền tố ICD được phép (vd J18), ghi chú — cách nhau bằng Tab hoặc dấu chấm phẩy. Mã không có quy tắc thì không kiểm ICD.</p>
                    <textarea rows={6} value={rulesText} onChange={(e) => setRulesText(e.target.value)} aria-label="Quy tắc ICD" />
                    <button type="button" className="button primary" disabled={busy} onClick={saveRules}>Lưu quy tắc</button>
                  </>
                ) : <p className="subline">Đang tải...</p>}
              </details>
          </div>
        </section>
      ) : null}
      {tab === "ledger" ? (
    <>
      {deptView ? <><div className="tc-kpis">{kpis.map((k) => <div className="tc-kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong></div>)}</div>
      <p className="tiny muted">Các thẻ số liệu phía trên là số chung của khoa, không đổi theo bộ lọc. Số ca theo bộ lọc nằm ngay phía trên bảng kết quả.</p></> : null}
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      {canManage ? (
        <section className="panel bhyt-import-panel">
          <div className="panel-head"><h2>Nhận file BHXH</h2></div>
          <div className="panel-body">
            <p className="scope-note">Chỉ cần chọn một file, hệ thống tự nhận diện: file dòng dịch vụ xuất từ HIS (rà soát tự động) hoặc file quy tắc chẩn đoán. Với file HIS (.xlsx/.csv), cần có cột mã ca/mã HSBA, khoa, ICD, mã dịch vụ/thuốc/VTYT, số lượng, đơn giá, thành tiền, ngày. <strong>Không đưa họ tên, ngày sinh, CCCD</strong> (trình duyệt tự bỏ các cột này); mã người bệnh (MA_BN) được giữ để dò lại trên HIS và nối các lần khám cho quy tắc khoảng cách. Dòng dữ liệu gốc không được lưu, chỉ lưu các ca nghi sai lệch.</p>
            <div className="form-grid two">
              <label><span>Loại nhập (bắt buộc khi ghi)</span><select value={importKind} onChange={(e) => setImportKind(e.target.value)} aria-label="Loại nhập"><option value="">Chọn loại…</option>{IMPORT_KINDS.map((k) => <option key={k} value={k}>{IMPORT_KIND_LABEL[k]}</option>)}</select></label>
              <label><span>Tên lô (bắt buộc khi ghi)</span><input value={importLabel} onChange={(e) => setImportLabel(e.target.value)} placeholder="Ví dụ: Giám định quý 3/2026" aria-label="Tên lô" /></label>
              {importKind === "TOPIC" || importKind === "QUARTERLY" || importKind === "INSPECTION" ? <label><span>Quý *</span><select value={importPeriod} onChange={(e) => setImportPeriod(e.target.value)} aria-label="Quý của lô"><option value="">—</option>{quarterOptions().map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label> : null}
            </div>
            {importKind === "PRE_NOTICE" ? <p className="subline">Danh sách trước giám định chỉ để xem trước lỗi và tiền có nguy cơ bị xuất toán, chuẩn bị hồ sơ; không chọn xuất toán trên lô này. Chọn xuất toán ở lô “Kết quả sau giám định quý”.</p> : null}
            <details className="tc-details"><summary>Tùy chọn thêm</summary>
            <div className="form-grid two">
              <label><span>Loại chi phí mặc định</span><select value={importObject} onChange={(e) => setImportObject(e.target.value)} aria-label="Loại chi phí mặc định" title="Chỉ dùng cho dòng hệ thống không tự nhận được (theo nhóm chi phí trong file hoặc danh mục VTYT/kỹ thuật). Dòng đã nhận được không bị ghi đè. Để trống được."><option value="">—</option>{OBJECT_TYPES.map((k) => <option key={k} value={k}>{OBJECT_LABEL[k]}</option>)}</select></label>
            </div>
            </details>
            <p className="subline">Không có file, chỉ có biên bản (ví dụ thanh tra xuống trực tiếp)? <button type="button" className="button small secondary" onClick={() => { setForm({ review_date: todayVn(), issue_type: "KHAC", risk_level: "MEDIUM" }); setMsg(null); }}>Ghi nhận ca thủ công</button> (ca nhập tay không thuộc lô nên không có nút xuất toán).</p>
            <p className="subline">Mỗi file là một lô: xem lại đúng thứ tự dòng như file gốc. Lô “Bệnh viện tự kiểm tra” không được cộng vào tiền theo quý, chuyên đề hay tổng hợp bác sĩ.</p>
            <div className="tc-actions">
              <input ref={fileRef} type="file" accept=".xlsx,.csv,.tsv,.txt" aria-label="Chọn file để nhập" onChange={(e) => { setLocalReview(null); setPreview(null); setPending(null); setDetected(null); const n = e.target.files?.[0]?.name; if (n && !importLabel.trim()) setImportLabel(n.replace(/\.[^.]+$/, "")); }} />
              <button type="button" className="button secondary" disabled={busy} onClick={() => runImport("preview")}>Kiểm tra thử</button>
              {pending ? <button type="button" className="button primary" disabled={busy} onClick={() => runImport("commit")}>Nạp quy tắc chẩn đoán</button> : null}
              {preview && !preview.sample ? null : preview ? <button type="button" className="button primary" disabled={busy || !(preview.new_findings ?? preview.findings)} onClick={() => runImport("commit")}>{preview.flagged_lines !== undefined ? `Ghi ${preview.flagged_lines.toLocaleString("vi-VN")} dòng có phát hiện vào sổ` : `Ghi ${preview.new_findings ?? preview.findings} ca từ file vào sổ`}</button> : null}
            </div>

            {(detected === "LINES") && (preview || pending) && importFieldsError() ? <p className="tiny" role="status"><strong>Để ghi vào sổ còn thiếu:</strong> {importFieldsError()}</p> : null}
            {progress ? <p className="tiny" role="status" aria-live="polite">{progress}</p> : null}
            {detected === "LINES" ? (
              <p className="tiny">Mọi file dòng dịch vụ xuất từ HIS đều được chạy thẳng bộ quy tắc rà soát (không phân biệt tên sheet hay cột lý do).</p>
            ) : null}
            {localReview ? <section className="bhyt-result-box" aria-label="Kết quả đối chiếu bổ sung">
              <strong>Kiểm tra cấu trúc XML trong cùng lần kiểm tra</strong>
              <p className="tiny">Phần cấu trúc XML được xử lý tại trình duyệt (không gửi dữ liệu định danh lên máy chủ), không cộng vào số ca hoặc tiền rủi ro. Không có cảnh báo không đồng nghĩa hồ sơ hợp lệ.</p>
              {localReview.xml.map(({sheet, report}) => report ? <details key={sheet}><summary>Trang {sheet} · {report.id} · {report.count} dòng · {report.fields.filter(f => f.index >= 0 && !f.duplicate).length}/{report.fields.length} cột khớp</summary>
                {report.reversed.count > 0 ? <p>Ngày kết thúc trước ngày bắt đầu: {report.reversed.count} dòng; ví dụ {report.reversed.examples.join(", ")}.</p> : null}
                <div className="table-wrap"><table><thead><tr><th>Trường</th><th>Đọc được</th><th>Trống</th><th>Quá dài</th><th>Sai số</th><th>Sai ngày</th><th>Dòng lỗi</th></tr></thead><tbody>{report.fields.map(f => <tr key={f.key}><td>{f.key}</td>{f.index < 0 || f.duplicate ? <td colSpan={6}>{f.duplicate ? "Trùng tiêu đề" : "Thiếu cột"}</td> : <><td>{f.ok}</td><td>{f.blank}</td><td>{f.length}</td><td>{f.number}</td><td>{f.date}</td><td>{f.examples.join(", ") || "—"}</td></>}</tr>)}</tbody></table></div></details> : <p key={sheet} className="tiny">Trang {sheet}: chưa nhận diện được mẫu XML, chưa kiểm tra các trường bổ sung.</p>)}
            </section> : null}
            {clinical && preview ? <details className="bhyt-result-box" open={clinical.items.length > 0}>
              <summary><strong>Chỉ số quản trị lâm sàng theo phác đồ Bộ Y tế</strong> ({clinical.items.length} chỉ số, {clinical.cases.toLocaleString("vi-VN")} hồ sơ)</summary>
              <p className="tiny">Đếm theo hồ sơ và mã bệnh chính, tính tại trình duyệt. Đây là số liệu theo dõi chất lượng điều trị, không phải cảnh báo xuất toán. Khi ghi vào sổ, chỉ số được lưu cùng lô và xem lại ở Tổng hợp cho quản lý.</p>
              <ClinicalIndicatorTable summary={clinical} onOpenGuideline={(q) => openTab("guidelines", q)} />
            </details> : null}
            {preview ? (
              <div className="bhyt-preview" aria-live="polite">
                {preview.age_unassessable_lines > 0 ? <div className="alert warning" role="status"><strong>Quy tắc theo tuổi chưa đánh giá được:</strong> {preview.age_unassessable_lines.toLocaleString("vi-VN")} dòng thuốc không có ngày sinh/tuổi (hoặc thiếu mốc ngày y lệnh và ngày vào viện) nên các quy tắc theo tuổi không đánh giá được. Thêm cột ngày sinh hoặc cột tuổi vào file xuất HIS.</div> : null}
                <details className="tc-details"><summary>Phạm vi kiểm tra và cảnh báo dữ liệu</summary>
                {preview.coverage ? <BhytRunReportPanel report={buildRunReport({ byRule: preview.by_rule, coverage: preview.coverage, evaluated: preview.evaluated })} title="Phạm vi kiểm tra của lần chạy này" /> : null}
                
                </details>
                <div className="alert bhyt-preview-summary" role="status"><strong>Kết quả kiểm tra thử:</strong> đọc {preview.lines.toLocaleString("vi-VN")} dòng, phát hiện <strong>{preview.flagged_lines !== undefined ? `${preview.flagged_lines.toLocaleString("vi-VN")} dòng có dấu hiệu sai lệch (${preview.findings.toLocaleString("vi-VN")} nội dung)` : `${preview.findings.toLocaleString("vi-VN")} ca nghi sai lệch`}</strong>{preview.new_findings !== undefined ? ` (${preview.new_findings.toLocaleString("vi-VN")} ca mới sẽ được ghi, ${(preview.duplicates ?? 0).toLocaleString("vi-VN")} ca đã có trong sổ nên sẽ bỏ qua)` : ""}. Đây là cảnh báo cần đối chiếu hồ sơ, chưa phải kết luận.</div>
                <div className="alert warning" role="status"><strong>Lưu ý khi đọc kết quả:</strong> “Không có phát hiện” KHÔNG có nghĩa là hồ sơ đúng. Chỉ các quy tắc đã chạy và đủ dữ liệu/danh mục mới được đánh giá (xem “Phạm vi kiểm tra” và các cảnh báo thiếu dữ liệu/danh mục ở trên). Mọi phát hiện là cảnh báo cần đối chiếu, không phải quyết định xuất toán; quy tắc chưa xác minh pháp lý chỉ là gợi ý chuyên môn.</div>
                {Object.keys(preview.by_rule).length ? <div className="table-wrap"><table><thead><tr><th>Quy tắc</th><th>Số ca</th></tr></thead><tbody>{Object.entries(preview.by_rule).sort((a, b) => b[1] - a[1]).map(([k, n]) => <tr key={k}><td>{ruleLabel(k)}</td><td>{n.toLocaleString("vi-VN")}</td></tr>)}</tbody></table></div> : null}
                {preview.sample?.length ? <><p className="tiny muted">Ví dụ (tối đa 5 ca):</p><ul>{preview.sample.slice(0, 5).map((s, i) => <li key={i}>{s.case_ref} — {s.description}</li>)}</ul></> : null}
                <details>
                  <summary className="tiny muted">Chi tiết kỹ thuật của lần đọc file</summary>
                  <p className="tiny muted">Bỏ {preview.skipped} dòng; kiểm giá {preview.price_checked_items} mã, kiểm phạm vi khoa {preview.dept_checked_items} mã, {preview.rules_loaded} quy tắc ICD (khớp tên {preview.name_rules_matched} dịch vụ trong file); người chỉ định: {preview.staff_codes} mã, nối được hồ sơ hành nghề {preview.staff_resolved}; {preview.unknown_department_lines} dòng có khoa không nhận dạng được (không kiểm theo khoa).</p>
                  {preview.timing_ms ? <p className="tiny muted">Thời gian xử lý ở máy chủ (cộng dồn các phần, mili-giây): {Object.entries(preview.timing_ms).map(([k, n]) => `${k} ${n}`).join("; ")}.</p> : null}
                </details>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {canManage && !deptView && tab === "ledger" ? (() => {
        // Lô xuất toán: chỉ lô BHXH gửi chính thức. Lô chưa duyệt lên trước (hạn trả BHXH gần nhất trước), lô đã duyệt xếp sau.
        const today = todayVn();
        const list = batches.filter((b) => batchHasRefund(b.kind) && b.finding_count > 0)
          .sort((a, b) => Number(!!a.refund_approved_at) - Number(!!b.refund_approved_at) || (a.response_due_date ? 0 : 1) - (b.response_due_date ? 0 : 1) || String(a.response_due_date ?? "").localeCompare(String(b.response_due_date ?? "")));
        if (!list.length) return null;
        return <section className="panel bhyt-due" aria-label="Lô xuất toán">
          <h2 className="panel-title">Lô xuất toán</h2>
          <div className="table-wrap"><table><thead><tr><th>Lô</th><th>Hạn trả BHXH</th><th>Đã chọn</th><th>Tiền đồng ý xuất toán</th><th>Trạng thái</th><th></th></tr></thead><tbody>
            {list.map((b) => { const s = b.refund; const late = !b.refund_approved_at && !!b.response_due_date && b.response_due_date < today; return <tr key={b.id}>
              <td>{batchTitle(b)}</td>
              <td>{b.response_due_date ? <span className={late ? "status-badge danger" : b.response_due_date === today ? "status-badge warning" : undefined}>{dmy(b.response_due_date)}{late ? " · quá hạn" : ""}</span> : <span className="subline">Chưa đặt hạn</span>}</td>
              <td>{s ? `${(s.lines - s.undecided_lines).toLocaleString("vi-VN")}/${s.lines.toLocaleString("vi-VN")} dòng` : <span className="subline">Cần cập nhật cơ sở dữ liệu</span>}</td>
              <td>{b.refund_approved_at ? money(b.refund_approved_amount) : s ? money(s.agree_amount) : "—"}</td>
              <td>{b.refund_approved_at ? <span className="status-badge success">Đã duyệt {vnDate(b.refund_approved_at)}</span> : <span className="status-badge warning">Chờ duyệt</span>}</td>
              <td><button type="button" className="button small" onClick={() => { setBatchFilter(b.id); setGroupFilter(""); }}>Mở</button></td>
            </tr>; })}
          </tbody></table></div>
        </section>;
      })() : null}

      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã ca, mã BN, mã dịch vụ, mô tả..." aria-label="Tìm ca" /></label>
            {deptView ? null : <select value={batchFilter} onChange={(e) => { setBatchFilter(e.target.value); setGroupFilter(""); }} aria-label="Lô (file)" className="tc-select"><option value="">Mọi lô (file)</option>{batches.filter((b) => !kindFilter || b.kind === kindFilter).map((b) => <option key={b.id} value={b.id}>{batchTitle(b)} ({b.finding_count})</option>)}</select>}
            {deptView || !batchFilter || !canManage ? null : <button type="button" className="button small danger" disabled={busy} onClick={deleteBatch} title="Xóa phát hiện và dòng lô này; không ảnh hưởng danh mục, cấu hình, bộ quy tắc hay lô khác">Xóa lô này</button>}
            {deptView ? <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className="tc-select"><option value="NOT_CLOSED">Chưa đóng (mặc định)</option><option value="">Tất cả, kể cả đã đóng</option>{FINDING_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
              : <select value={refundFilter} onChange={(e) => setRefundFilter(e.target.value)} aria-label="Lựa chọn xuất toán" className="tc-select"><option value="">Mọi dòng</option><option value="NONE">Chưa chọn</option><option value="AGREE">{REFUND_LABEL.AGREE}</option><option value="DISAGREE">{REFUND_LABEL.DISAGREE}</option></select>}
            {deptView ? null : <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Khoa" className="tc-select"><option value="">Mọi khoa</option><option value="NONE">Chưa gắn khoa</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
            {deptView ? <><select value={quarter} onChange={(e) => setQuarter(e.target.value)} aria-label="Quý" className="tc-select"><option value="">Mọi quý</option>{quarterOptions().map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select><select value={issue} onChange={(e) => setIssue(e.target.value)} aria-label="Loại sai lệch" className="tc-select"><option value="">Mọi loại</option>{ISSUE_TYPES.map((s) => <option key={s} value={s}>{ISSUE_LABEL[s]}</option>)}</select><select value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Mức nguy cơ" className="tc-select"><option value="">Mọi mức</option>{RISK_LEVELS.map((s) => <option key={s} value={s}>{RISK_LABEL[s]}</option>)}</select></> : <details className="tc-details"><summary>Lọc thêm</summary>
            <select value={quarter} onChange={(e) => setQuarter(e.target.value)} aria-label="Quý" className="tc-select"><option value="">Mọi quý</option>{quarterOptions().map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
            <select value={issue} onChange={(e) => setIssue(e.target.value)} aria-label="Loại sai lệch" className="tc-select"><option value="">Mọi loại</option>{ISSUE_TYPES.map((s) => <option key={s} value={s}>{ISSUE_LABEL[s]}</option>)}</select>
            <select value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Mức nguy cơ" className="tc-select"><option value="">Mọi mức</option>{RISK_LEVELS.map((s) => <option key={s} value={s}>{RISK_LABEL[s]}</option>)}</select>
            {deptView ? null : <select value={kindFilter} onChange={(e) => { setKindFilter(e.target.value); setBatchFilter(""); setGroupFilter(""); }} aria-label="Loại nhập" className="tc-select"><option value="">Mọi loại nhập</option>{BATCH_KINDS.map((k) => <option key={k} value={k}>{BATCH_KIND_LABEL[k]}</option>)}</select>}
            {deptView || !batchFilter ? null : <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} aria-label="Nhóm lỗi" className="tc-select"><option value="">Mọi nhóm lỗi trong file</option>{groups.map((g) => <option key={g.rule_code ?? ""} value={g.rule_code ?? ""}>{caseGuide(g.rule_code)?.title ?? ruleLabel(g.rule_code ?? "")} ({g.n})</option>)}</select>}
            </details>}

          </div>
        </div>

        {deptView || !batchFilter ? null : (() => { const rr = batches.find((x) => x.id === batchFilter)?.run_report; return rr ? <BhytRunReportPanel report={rr} /> : <p className="subline">Lô này chưa có báo cáo phạm vi kiểm tra (lô cũ hoặc chưa áp cập nhật CSDL).</p>; })()}
        {canManage ? <details className="tc-details"><summary>Thao tác cho quản lý: tải Excel, gửi khoa, gán khoa</summary><div className="toolbar" style={{flexWrap:"wrap"}}>
          <div className="toolbar-left"><strong>Thao tác kết quả · {total.toLocaleString("vi-VN")} dòng{filteredTotals ? ` (${filteredTotals.count.toLocaleString("vi-VN")} phát hiện)` : ""} đang lọc</strong></div>
          <p className="subline">Mọi thao tác dưới đây dùng đúng bộ lọc đang chọn ở trên (khoa, quý, loại…). Luôn xem trước số ca rồi mới thực hiện. Gợi ý: chọn một khoa rồi bấm Gửi khoa.</p>
          <div className="tc-actions">
            <button type="button" className="button secondary" onClick={downloadFindings} disabled={busy}>Tải danh sách (Excel)</button>
          </div>
          {canManage ? (
            <>
              <details className="tc-details"><summary>Gửi khoa</summary>
              <h3>Gửi các ca “Mới phát hiện” về khoa</h3>
              <div className="tc-actions">
                <label><span>Hạn trả lời *</span><VnDateInput aria-label="Hạn trả lời" value={bulkDue} onChange={(e) => { setBulkDue(e.target.value); setBulkPlan(null); }} /></label>
                <button type="button" className="button secondary" disabled={busy || !bulkDue} onClick={() => runBulk("SEND", true)}>Xem trước</button>
                {bulkPlan?.action === "SEND" && bulkPlan.affected > 0 ? <button type="button" className="button primary" disabled={busy} onClick={() => runBulk("SEND", false)}>Gửi {bulkPlan.affected.toLocaleString("vi-VN")} ca</button> : null}
              </div>
              {bulkPlan?.action === "SEND" ? <p className="subline">Sẽ gửi {bulkPlan.affected.toLocaleString("vi-VN")} ca{bulkPlan.skipped_no_department ? ` · bỏ qua ${bulkPlan.skipped_no_department} ca chưa gắn khoa` : ""}.</p> : null}
              </details><details className="tc-details"><summary>Gán khoa</summary>
              <h3>Gán khoa cho ca chưa có khoa</h3>
              <p className="subline">Chỉ đổi các ca chưa có khoa trong tập đang lọc (ca đã có khoa giữ nguyên). Nên lọc “Chưa gắn khoa” và một quy tắc/nguồn file rồi mới gán; thao tác được ghi nhật ký kèm danh sách ca để hoàn tác.</p>
              <div className="tc-actions">
                <select value={assignDept} onChange={(e) => { setAssignDept(e.target.value); setBulkPlan(null); }} aria-label="Khoa cần gán" className="tc-select"><option value="">Chọn khoa…</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
                <button type="button" className="button secondary" disabled={busy || !assignDept} onClick={() => runBulk("ASSIGN_DEPARTMENT", true)}>Xem trước</button>
                {bulkPlan?.action === "ASSIGN_DEPARTMENT" && bulkPlan.affected > 0 ? <button type="button" className="button primary" disabled={busy} onClick={() => { if (window.confirm(`Gán “${departments.find((d) => d.id === assignDept)?.name ?? ""}” cho ${bulkPlan.affected.toLocaleString("vi-VN")} ca chưa có khoa?`)) void runBulk("ASSIGN_DEPARTMENT", false); }}>Gán cho {bulkPlan.affected.toLocaleString("vi-VN")} ca</button> : null}
              </div>
              {bulkPlan?.action === "ASSIGN_DEPARTMENT" ? <p className="subline">Sẽ gán khoa cho {bulkPlan.affected.toLocaleString("vi-VN")} ca chưa có khoa.{bulkPlan.skipped_by_source > 0 ? ` Bỏ qua ${bulkPlan.skipped_by_source} ca do trạng thái không áp dụng cho nguồn này.` : ""}</p> : null}
              </details>
            </>
          ) : null}
        </div></details> : null}
        {batchFilter ? (() => { const b = batches.find((x) => x.id === batchFilter); return b ? <><p className="scope-note">Đang xem lô <strong>{batchTitle(b)}</strong>: {typeof b.line_count === "number" ? `${b.line_count.toLocaleString("vi-VN")} dòng có phát hiện (${b.finding_count.toLocaleString("vi-VN")} nội dung)` : `${b.finding_count.toLocaleString("vi-VN")} ca`}, đúng thứ tự dòng như file gốc{b.kind === "SELF_CHECK" ? ` · đã kiểm ${b.rows_checked?.toLocaleString("vi-VN") ?? "?"} dòng, phát hiện ${b.finding_count.toLocaleString("vi-VN")} ca lỗi (không cộng vào tiền quý/chuyên đề)` : ""}. {statusSourceOf(b.kind) === "official" ? <span className="bhyt-due-edit"> Hạn trả BHXH: <VnDateInput aria-label="Hạn trả file giải trình cho BHXH" value={b.response_due_date ?? ""} onChange={(e) => { const v = e.target.value; if (v && v >= "2020-01-01" && v !== (b.response_due_date ?? "")) void saveDueDate(b, v); }} />{b.response_due_date ? <button type="button" className="button small secondary" disabled={busy} onClick={() => void saveDueDate(b, "")}>Bỏ hạn</button> : null} </span> : null}{statusSourceOf(b.kind) !== "official" ? <span>{b.kind === "PRE_NOTICE" ? "Lô trước giám định: chỉ xem lỗi và tiền có nguy cơ, không chọn xuất toán." : "Lô chỉ để xem lỗi, không chọn xuất toán."}</span> : null}</p>
          <div className="bhyt-refund-bar" role="group" aria-label="Xuất toán của lô">
            {!batchHasRefund(b.kind) ? null : !b.refund ? <span>Nút xuất toán chưa dùng được: cần cập nhật cơ sở dữ liệu cho luồng xuất toán.</span> : <>
              <strong>Xuất toán:</strong> {b.refund.agree_lines.toLocaleString("vi-VN")} dòng đồng ý ({money(b.refund.agree_amount)}{b.refund.agree_no_amount_lines ? `, ${b.refund.agree_no_amount_lines.toLocaleString("vi-VN")} dòng file không có số tiền` : ""}) · {b.refund.disagree_lines.toLocaleString("vi-VN")} dòng không đồng ý · {b.refund.undecided_lines.toLocaleString("vi-VN")} dòng chưa chọn.{" "}
              {b.refund_approved_at ? <><span className="status-badge success">Đã duyệt {vnDate(b.refund_approved_at)} · chốt {money(b.refund_approved_amount)}</span> <button type="button" className="button small secondary" disabled={busy} onClick={() => void reopenBatch(b)}>Mở lại lô</button></> : <>
                {b.refund.undecided_lines ? <><button type="button" className="button small secondary" disabled={busy} onClick={() => void decideRest(b, "AGREE")}>Đồng ý cho các dòng chưa chọn</button> <button type="button" className="button small secondary" disabled={busy} onClick={() => void decideRest(b, "DISAGREE")}>Không đồng ý cho các dòng chưa chọn</button> </> : null}
                <button type="button" className="button small primary" disabled={busy || !b.refund.lines || b.refund.undecided_lines > 0} title={b.refund.undecided_lines ? "Chọn hết các dòng rồi mới duyệt được lô." : "Chốt tiền xuất toán của lô; lô bị khóa sau khi duyệt."} onClick={() => void approveBatch(b)}>Duyệt lô</button>
              </>}
              {" "}{b.refund_approved_at ? null : <><button type="button" className="button small primary" disabled={busy} onClick={() => finalRef.current?.click()} title="Chọn file kết quả BHXH chốt sau giải trình: dòng còn trong file là đồng ý xuất toán, dòng không còn là không đồng ý. Xem trước rồi mới ghi.">Nạp file chốt BHXH</button><input ref={finalRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void applyFinalFile(f, b); }} /> </>}
              <button type="button" className={`button small ${refundFilter === "AGREE" ? "primary" : "secondary"}`} aria-pressed={refundFilter === "AGREE"} disabled={busy} onClick={() => setRefundFilter(refundFilter === "AGREE" ? "" : "AGREE")}>Chỉ dòng xuất toán</button>
              {" "}<button type="button" className="button small secondary" disabled={busy || !b.refund.agree_lines} onClick={() => void loadOwners(b)}>Quy tiền cho khoa / người</button>
            </>}
            {" "}<button type="button" className="button small" disabled={busy} onClick={() => explainRef.current?.click()} title="Chọn lại đúng file đã nhập vào lô này: tải về chính file đó, giữ nguyên mọi dòng và nội dung, chỉ thêm cột lỗi QARICA bắt (và cột xuất toán) ở cuối bảng.">{batchHasRefund(b.kind) ? "Tải file gốc kèm lỗi và xuất toán" : "Tải file gốc kèm lỗi"}</button><input ref={explainRef} type="file" accept=".xlsx" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void exportRefundFile(f, b); }} />
          </div>
          {finalResult?.batchId === b.id && finalResult.unmatched_count ? <details className="bhyt-refund-panel" open><summary>{finalResult.unmatched_count.toLocaleString("vi-VN")} dòng file chốt không khớp dòng nào của lô</summary>
            <p className="subline">Thường là lỗi BHXH bắt thêm mà QARICA không bắt, hoặc mã/ngày trong file chốt khác file gốc. Các dòng này chưa được tính vào tiền xuất toán.{finalResult.unmatched_count > finalResult.unmatched.length ? ` Đang hiện ${finalResult.unmatched.length.toLocaleString("vi-VN")} dòng đầu.` : ""}</p>
            <div className="table-wrap"><table className="bhyt-owner-table"><thead><tr><th>Mã liên kết</th><th>Mã dịch vụ</th><th>Ngày</th><th>Tiền xuất toán</th>{finalResult.unmatched.some((l) => l.where) ? <th>Sheet</th> : null}</tr></thead>
              <tbody>{finalResult.unmatched.map((l, i) => <tr key={i}><td>{l.case_ref}</td><td>{l.item_code}</td><td>{l.dates[0] ? dmy(l.dates[0]) : ""}</td><td>{l.refused_amount === null ? "" : money(l.refused_amount)}</td>{finalResult.unmatched.some((x) => x.where) ? <td>{l.where ?? ""}</td> : null}</tr>)}</tbody></table></div>
          </details> : null}
          {owners?.batchId === b.id ? <details className="bhyt-refund-panel" open><summary>Tiền xuất toán theo {REFUND_OWNER_LABEL[ownerKind].toLowerCase()}{b.refund_approved_at ? " (đã chốt)" : " (chưa duyệt lô)"}</summary>
            <div className="chip-row" role="group" aria-label="Quy tiền theo">{REFUND_OWNER_KINDS.map((k) => <button key={k} type="button" className={`button small ${ownerKind === k ? "primary" : "secondary"}`} aria-pressed={ownerKind === k} onClick={() => setOwnerKind(k)}>{REFUND_OWNER_LABEL[k]}</button>)}</div>
            <div className="table-wrap"><table className="bhyt-owner-table"><thead><tr><th>{REFUND_OWNER_LABEL[ownerKind]}</th><th>Số dòng</th><th>Tiền xuất toán</th></tr></thead>
              <tbody>{owners.data[ownerKind].map((o) => <tr key={o.key ?? "none"}><td>{o.key === null ? (ownerKind === "department" ? "Chưa rõ khoa" : "File không có mã nhân viên") : ownerKind === "department" ? owners.departments[o.key] ?? "Khoa chưa cấu hình" : o.practitioner_id && owners.people[o.practitioner_id] ? `${owners.people[o.practitioner_id]} (${o.code})` : o.code}</td><td>{o.lines.toLocaleString("vi-VN")}{o.no_amount_lines ? ` (${o.no_amount_lines.toLocaleString("vi-VN")} dòng không có tiền)` : ""}</td><td>{money(o.amount)}</td></tr>)}
              {owners.data[ownerKind].length ? null : <tr><td colSpan={3}>Lô chưa có dòng đồng ý xuất toán.</td></tr>}</tbody></table></div>
          </details> : null}
          </> : null; })() : null}
        {batchFilter && canManage && !groupFilter.startsWith("DQ_") ? (() => { const b = batches.find((x) => x.id === batchFilter); const n = (v: number | null | undefined) => (typeof v === "number" ? ` (${v.toLocaleString("vi-VN")} dòng)` : ""); return <div className="chip-row" role="group" aria-label="Nhóm dòng của lô">
          <button type="button" className={`button small ${lineGroup === "main" ? "primary" : "secondary"}`} aria-pressed={lineGroup === "main"} onClick={() => setLineGroup("main")}>{batchHasRefund(b?.kind) ? "Lỗi cần xét xuất toán" : "Lỗi"}{n(b?.main_line_count)}</button>
          <button type="button" className={`button small ${lineGroup === "data" ? "primary" : "secondary"}`} aria-pressed={lineGroup === "data"} onClick={() => setLineGroup("data")} title="Lỗi nhập liệu trên HIS (vd số ngày điều trị lệch ngày vào/ra): sửa dữ liệu, không phải lý do xuất toán.">Cảnh báo dữ liệu{n(b?.data_line_count)}</button>
        </div>; })() : null}
        {lineGroup === "data" && batchFilter && canManage ? <p className="subline">Cảnh báo dữ liệu là lỗi nhập liệu cần sửa trên HIS. Các dòng này không có nút xuất toán và không tính vào số dòng chưa chọn hay tiền xuất toán của lô.</p> : null}
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table className="bhyt-grid">
            <thead>
              <tr><th>Mức nguy cơ</th><th>Ca / người bệnh</th>{deptView ? null : <th>Khoa</th>}<th>Mục</th><th>Vì sao / cần làm</th><th>{deptView ? "Trạng thái / thao tác" : "Xuất toán"}</th></tr>
            </thead>
            <tbody>
              {groupByLine(rows).map((g) => {
                // Một dòng file gốc = một dòng sổ; mọi quy tắc bắt lỗi trên dòng đó đánh số 1, 2, 3… trong cùng ô.
                const r = g.rows[0];
                const risk = lineRisk(g.rows) as Row["risk_level"];
                const rowLabel = linePosLabel(linePos(g.rows), r.batch_id ? batches.find((b) => b.id === r.batch_id)?.run_report?.sheets : null);
                const many = g.rows.length > 1;
                const statuses = [...new Set(g.rows.map((x) => x.status))];
                const overdue = g.rows.some((x) => x.status === "OPEN" && x.due_date && x.due_date < todayVn());
                const sent = g.rows.find((x) => x.sent_at);
                const canAnswer = g.rows.filter((x) => x.sent_at && x.department_id && (x.status === "OPEN" || x.status === "EXPLAINED"));
                return (
                  <tr key={g.key} className={`risk-${risk.toLowerCase()}`}>
                    <td><div className="bhyt-cell"><span className={`status-badge ${RISK_TONE[risk]}`}>{RISK_ICON[risk]} {RISK_LABEL[risk]}</span>{many ? <><br /><span className="subline">{g.rows.length} phát hiện trên dòng</span></> : null}</div></td>
                    <td><div className="bhyt-cell"><strong>{r.case_ref}</strong>{r.patient_code ? <><br /><span className="subline">BN {r.patient_code}</span></> : null}<br /><span className="subline">{dmy(r.review_date)}{rowLabel ? ` · ${rowLabel}` : ""}</span></div></td>
                    {deptView ? null : <td><div className="bhyt-cell">{r.department_id ? deptName.get(r.department_id) || "—" : "Chưa gắn khoa"}</div></td>}
                    <td><div className="bhyt-cell">{r.item_name || r.item_code || ISSUE_LABEL[r.issue_type]}{r.item_name && r.item_code ? <><br /><span className="subline">{r.item_code}</span></> : null}{r.cost_type ? <><br /><span className="subline">{COST_TYPE_LABEL[r.cost_type as CostType] ?? r.cost_type}</span></> : null}{r.tender ? <TenderNote t={r.tender} /> : null}</div></td>
                    <td><div className="bhyt-cell">{[...g.rows].sort((x, y) => Number(isInternalCheck(x.rule_code)) - Number(isInternalCheck(y.rule_code))).map((f, i) => {
                      const guide = caseGuide(f.rule_code, f.source_file);
                      const a = f.rule_code && !f.rule_code.startsWith("BHXH_") ? ruleAssurance(f.rule_code) : null;
                      const internal = isInternalCheck(f.rule_code);
                      const hasDetail = !f.rule_code?.startsWith("BHXH_") || !!guide || !!a;
                      // Mỗi lỗi một dòng ngắn (tên lỗi); lời giải thích, việc cần làm và mức chắc chắn gấp trong “Chi tiết” để bảng dễ nhìn.
                      return (
                        <div key={f.id} className={`bhyt-why${internal ? " internal" : ""}`}>
                          <strong>{many ? `${i + 1}. ` : ""}{guide?.title ?? (f.rule_code ? ruleLabel(f.rule_code) : ISSUE_LABEL[f.issue_type])}</strong>
                          {internal ? <span className="subline"> · cảnh báo dữ liệu nội bộ</span> : null}
                          {many && statuses.length > 1 ? <span className="subline">{` · ${statusLabelFor(rowSource(f), f.status)}`}</span> : null}
                          {hasDetail ? <details><summary>Chi tiết</summary>
                            {f.rule_code?.startsWith("BHXH_") ? null : <span className="subline">{f.description}</span>}
                            {guide ? <><br /><strong>Cần làm:</strong> {guide.todo}</> : null}
                            <RuleGuidelineHint ruleCode={f.rule_code} text={`${guide?.todo ?? ""} ${f.description ?? ""}`} onOpen={deptView ? undefined : (q) => openTab("guidelines", q)} />
                            {a ? <><br /><span className="subline" title={a.note}><strong>Kết quả:</strong> {a.outcome === "FAIL" ? "lỗi dữ liệu xác định" : "cảnh báo, cần đối chiếu hồ sơ"}{f.rule_code ? ({ VERIFIED: "; căn cứ đã đối chiếu văn bản gốc", PARTIAL: "; căn cứ mới đối chiếu một phần", UNVERIFIED: "; căn cứ pháp lý chưa xác minh" } as const)[legalStatusOf(f.rule_code)] : ""}</span></> : null}
                          </details> : null}
                          {f.resolution_note ? <><br /><span className="subline"><strong>{f.sent_at ? "Khoa trả lời:" : "Đã xử lý:"}</strong> {f.resolution_note}</span></> : null}
                        </div>
                      );
                    })}</div></td>
                    <td><div className="bhyt-cell">
                      {deptView ? <>{statuses.map((st) => <span key={st} className={`status-badge ${STATUS_TONE[st]}`} style={{ marginRight: 4 }}>{statusLabelFor(rowSource(r), st)}</span>)}
                      {overdue ? <> <span className="status-badge danger">Quá hạn</span></> : null}<br /></> : null}
                      <span className="subline">{sent?.sent_at ? `Đã gửi khoa ${dmy(sent.sent_at.slice(0, 10))}${sent.due_date ? ` · hạn ${dmy(sent.due_date)}` : ""}` : r.source_file && !deptView ? `Nguồn: ${r.source_file}` : r.source === "MANUAL" ? "Nhập tay" : ""}</span>
                      <br />
                      {!canManage && canRespond && canAnswer.length ? <button type="button" className="button small primary" onClick={() => setRespond({ row: canAnswer[0], rows: canAnswer, status: rowSource(r) === "official" ? "EXPLAINED" : "CORRECTED", note: canAnswer[0].resolution_note ?? "" })}>Trả lời</button> : null}
                      {canManage ? (() => {
                        // Hai nút cho cả DÒNG file (mọi phát hiện của dòng cùng một lựa chọn); bấm lại nút đang chọn để bỏ chọn. Lô đã duyệt: chỉ hiện lựa chọn.
                        const b = r.batch_id ? batches.find((x) => x.id === r.batch_id) : undefined;
                        if (!b || !batchHasRefund(b.kind)) return b ? <span className="subline">Lô chỉ để xem lỗi</span> : null;
                        if (g.rows.every((x) => isDataWarning(x.rule_code))) return <span className="subline">Cảnh báo dữ liệu: sửa trên HIS, không xét xuất toán</span>;
                        const d = lineDecision(g.rows);
                        const amt = lineRefundAmount(g.rows);
                        const badge = d ? <span className={`status-badge ${d === "AGREE" ? "danger" : "info"}`}>{REFUND_LABEL[d]}</span> : <span className="subline">Chưa chọn</span>;
                        return <div className="bhyt-refund">
                          <span className="subline">Tiền dòng: {amt === null ? "file không có số tiền" : money(amt)}</span><br />
                          {b.refund_approved_at || !b.refund ? badge : <div className="chip-row">
                            <button type="button" className={`button small ${d === "AGREE" ? "danger" : "secondary"}`} aria-pressed={d === "AGREE"} disabled={busy} onClick={() => void decide(b.id, g.rows.map((x) => x.id), d === "AGREE" ? null : "AGREE")}>Đồng ý xuất toán</button>
                            <button type="button" className={`button small ${d === "DISAGREE" ? "primary" : "secondary"}`} aria-pressed={d === "DISAGREE"} disabled={busy} onClick={() => void decide(b.id, g.rows.map((x) => x.id), d === "DISAGREE" ? null : "DISAGREE")}>Không đồng ý xuất toán</button>
                          </div>}
                        </div>;
                      })() : null}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="table-wrap">
          {!loading && !rows.length ? <div className="empty-state">Chưa có ca nào.{canManage ? " Nhận file BHXH ở trên, hoặc ghi nhận ca thủ công khi chỉ có biên bản." : ""}</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>

      {form ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>Ghi nhận ca nghi sai lệch</h2></div>
            <div className="modal-body">
              <p className="scope-note">Chỉ ghi mã ca/mã HSBA nội bộ, không ghi họ tên, ngày sinh hay CCCD người bệnh.</p>
              <div className="form-grid two">
                <label><span>Ngày rà soát *</span><VnDateInput aria-label="Ngày rà soát" value={form.review_date || ""} onChange={(e) => setForm({ ...form, review_date: e.target.value })} /></label>
                <label><span>Mã ca / mã HSBA *</span><input value={form.case_ref || ""} onChange={(e) => setForm({ ...form, case_ref: e.target.value })} /></label>
                <label><span>Loại sai lệch *</span><select value={form.issue_type} onChange={(e) => setForm({ ...form, issue_type: e.target.value })}>{ISSUE_TYPES.map((t) => <option key={t} value={t}>{ISSUE_LABEL[t]}</option>)}</select></label>
                <label><span>Mức nguy cơ</span><select value={form.risk_level} onChange={(e) => setForm({ ...form, risk_level: e.target.value })}>{RISK_LEVELS.map((t) => <option key={t} value={t}>{RISK_LABEL[t]}</option>)}</select></label>
                <label><span>Khoa/phòng</span><select value={form.department_id || ""} onChange={(e) => setForm({ ...form, department_id: e.target.value || null })}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
                <label><span>Mã hành nghề người chỉ định (số CCHN)</span><input value={form.ordering_staff_code || ""} onChange={(e) => setForm({ ...form, ordering_staff_code: e.target.value })} /></label>
                <label><span>Số tiền nguy cơ (đ)</span><input type="number" min={0} value={form.amount_at_risk ?? ""} onChange={(e) => setForm({ ...form, amount_at_risk: e.target.value })} /></label>
                <label className="span-2"><span>Mô tả sai lệch *</span><textarea rows={3} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              </div>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !(form.case_ref || "").trim() || !(form.description || "").trim() || !form.review_date} onClick={saveManual}>Lưu</button></div>
          </div>
        </div>
      ) : null}
      {respond ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>Trả lời ca {respond.row.case_ref}</h2></div>
            <div className="modal-body form-grid">
              <p className="scope-note">{respond.rows.map((r) => r.description).join(" · ")}</p>
              <label><span>Khoa trả lời</span><select value={respond.status} onChange={(e) => setRespond({ ...respond, status: e.target.value as "EXPLAINED" | "CORRECTED" })}>{rowSource(respond.row) === "official" ? <option value="EXPLAINED">Đã giải trình (chỉ định đúng, có lý do)</option> : null}<option value="CORRECTED">Đã điều chỉnh trên HIS</option></select></label>
              <div className="chip-row">{NOTE_TEMPLATES.map((t) => <button type="button" key={t.label} className="button small secondary" onClick={() => setRespond({ ...respond, note: t.text })}>{t.label}</button>)}</div>
              <label><span>Nội dung *</span><textarea rows={3} maxLength={1000} value={respond.note} onChange={(e) => setRespond({ ...respond, note: e.target.value })} /></label>
              <p className="scope-note">Phòng QLCL/BHYT sẽ xem xét và đóng ca. Không ghi họ tên, ngày sinh, CCCD người bệnh.</p>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setRespond(null)}>Hủy</button><button type="button" className="button primary" disabled={busy} onClick={saveRespond}>Gửi trả lời</button></div>
          </div>
        </div>
      ) : null}
    </>
      ) : null}
    </>
  );
}


const tenderMoney = (v: number | null) => (v === null ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const tenderDmy = (v: string | null) => (v ? v.split("-").reverse().join("/") : "?");
/** Thông tin thầu của vật tư trong ca: giá thầu, giá BHYT, nhà thầu, hiệu lực và nguyên văn quy định thanh toán (chỉ để nhắc rà soát). */
function TenderNote({ t }: { t: TenderSummary & { outside_validity: boolean; multiple_prices: boolean; match_count: number } }) {
  return (
    <span className="subline">
      <br /><strong>Danh mục thầu:</strong> giá thầu {tenderMoney(t.price)} · giá BHYT {tenderMoney(t.price_bh)}{t.pay_ratio !== null ? ` · tỷ lệ ${t.pay_ratio}%` : ""}
      <br />{t.supplier ?? "—"} · {tenderDmy(t.valid_from)}–{tenderDmy(t.valid_to)} · {TENDER_STATUS_LABEL[t.status]}{t.tender_decision ? ` · QĐ ${t.tender_decision}` : ""}
      {t.outside_validity ? <><br /><span className="text-danger">Ngày của ca (ngày y lệnh, nếu file không có thì ngày ghi nhận) nằm ngoài khoảng hiệu lực thầu của mã này — đối chiếu hợp đồng thầu.</span></> : null}
      {t.multiple_prices ? <><br />Mã có {t.match_count} giai đoạn thầu cùng hiệu lực với đơn giá khác nhau — kiểm tra đúng gói thầu.</> : null}
      {t.payment_rule ? <><br />Quy định thanh toán: {t.payment_rule}</> : null}
      {t.dvkt_codes.length ? <><br />DVKT liên quan: {t.dvkt_codes.slice(0, 6).join(", ")}{t.dvkt_codes.length > 6 ? ` … (+${t.dvkt_codes.length - 6})` : ""}</> : null}
    </span>
  );
}
