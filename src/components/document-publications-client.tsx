"use client";

import { newerGuidelinesFor } from "@/lib/byt-guideline-updates";
import { downloadXlsx } from "@/lib/xlsx-browser";
import { htmlToRows } from "@/lib/xlsx-rows";
import Link from "next/link";
import { Fragment, useDeferredValue, useMemo, useState } from "react";
import { departmentIconName } from "@/lib/department-icons";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Icon } from "@/components/icon";
import { DOCUMENT_FILE_BUCKET, DOCUMENT_FILE_MAX_SIZE, DOCUMENT_FILE_MAX_SIZE_LABEL } from "@/lib/document-publication-file-limits";
import { EVIDENCE_ALLOWED_EXTENSIONS, evidenceFilePolicy } from "@/lib/evidence-file-policy";
import { createClient } from "@/lib/supabase/client";
import { VnDateInput } from "@/components/vn-date-input";
import {
  DISSEMINATION_TYPE_LABEL,
  DISSEMINATION_TYPES,
  DOCUMENT_TYPE_LABEL,
  DOCUMENT_TYPES,
  REQUEST_TYPE_LABEL,
  REQUEST_TYPES,
  STAGE_LABEL,
  type DisseminationType,
  type DocumentPublicationRequestType,
  type DocumentPublicationStage,
  type DocumentPublicationType,
} from "@/lib/document-publication-types";

type Department = { id: string; name: string };
type Staff = { id: string; name: string };
type DocumentPublication = {
  id: string;
  title: string;
  document_type: DocumentPublicationType;
  drafting_department_id: string | null;
  requested_by_name: string | null;
  reason: string | null;
  version_label: string;
  stage: DocumentPublicationStage;
  stage_due_date: string | null;
  current_owner_label: string | null;
  document_code: string | null;
  effective_date: string | null;
  review_date: string | null;
  dissemination_type: DisseminationType | null;
  file_name: string | null;
  created_at: string;
  created_by: string;
  request_type: DocumentPublicationRequestType;
  target_document_id: string | null;
  retracted_at: string | null;
};
type VersionRow = {
  id: string;
  version_label: string;
  document_code: string | null;
  effective_date: string | null;
  file_name: string | null;
  has_file?: boolean;
  created_by: string;
  created_at: string;
};

function hcmToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
function formatDate(value: string | null) {
  if (!value) return "-";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

type StatsRow = { drafting_department_id: string | null; document_type: DocumentPublicationType; stage?: string | null; request_type?: string | null; review_date?: string | null };
type KpiBase = { total: number; inProgress: number; published: number; needsReview: number };

export function DocumentPublicationsClient({
  departments,
  initialDocuments,
  staffRoster,
  initialStatsRows,
  kpiBase,
  canManage,
  currentUserId,
  attention,
}: {
  departments: Department[];
  initialDocuments: DocumentPublication[];
  staffRoster: Staff[];
  initialStatsRows: StatsRow[];
  kpiBase: KpiBase;
  canManage: boolean;
  currentUserId: string;
  // Bộ lọc từ thanh "Cần xử lý": văn bản đang xử lý quá hạn bước / văn bản đã phát hành quá hạn rà soát.
  attention?: "stage_overdue" | "review_overdue";
}) {
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [documents, setDocuments] = useState(initialDocuments);
  // "Thống kê toàn viện" phải đếm ĐỦ mọi văn bản - documents ở trên bị giới
  // hạn 300 bản gần nhất (phục vụ danh sách làm việc), không đủ để ra tổng
  // số chính xác cho tổ chức có >300 văn bản. Nguồn riêng, không giới hạn.
  const [statsRows, setStatsRows] = useState<StatsRow[]>(initialStatsRows);
  // Mặc định đóng - liệt kê đủ mọi khoa/phòng (đa số đang là 0) từng đẩy
  // "Đề nghị văn bản mới"/"Đang xử lý" (thao tác chính, dùng hằng ngày)
  // xuống dưới fold trên mobile. Dời xuống gần Thư viện văn bản + thu gọn
  // mặc định thay vì tách hẳn sang tab/menu con riêng.
  const [listQuery, setListQuery] = useState("");
  // Gõ tìm không khóa ô nhập: danh sách lọc theo giá trị hoãn (React ưu tiên cập nhật ô nhập trước).
  const deferredListQuery = useDeferredValue(listQuery);
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState<DocumentPublicationType>(DOCUMENT_TYPES[0]);
  const [draftingDepartmentId, setDraftingDepartmentId] = useState("");
  const [requestedByName, setRequestedByName] = useState("");
  const [reason, setReason] = useState("");
  // "Nếu a muốn cập nhật hay thu hồi hay viết mới đều phải qua đề nghị văn
  // bản mới. Có thể đổi thành Tạo yêu cầu" - 1 yêu cầu giờ có 3 loại, cùng đi
  // qua pipeline 6 bước như cũ. UPDATE/RETRACT bắt buộc chọn targetDocumentId
  // (1 văn bản ĐANG Phát hành) - chọn xong tự nạp sẵn tên/loại/đơn vị soạn
  // thảo từ văn bản đó (vẫn sửa được tên nếu cần), đỡ gõ lại từ đầu.
  const [requestType, setRequestType] = useState<DocumentPublicationRequestType>("NEW");
  const [targetDocumentId, setTargetDocumentId] = useState("");
  // "Chỗ chọn văn bản cập nhật/thu hồi nên cho phép gõ tìm nhanh hơn là kéo
  // list" - thay <select> (phải kéo/dò qua hàng trăm văn bản) bằng ô gõ tìm
  // theo tên/mã, hiện tối đa 20 gợi ý khớp nhất; bấm chọn 1 gợi ý mới chốt
  // targetDocumentId (gõ dở chưa chọn thì chưa gửi được - nút Gửi yêu cầu
  // vẫn đòi targetDocumentId).
  const [targetQuery, setTargetQuery] = useState("");
  const [targetMenuOpen, setTargetMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteNotice, setDeleteNotice] = useState("");
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [documentCode, setDocumentCode] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [disseminationType, setDisseminationType] = useState<DisseminationType>(DISSEMINATION_TYPES[0]);
  // Báo cáo thực tế: "khi nhập thiếu lần phát hành để kiểm soát phiên bản đó"
  // - version_label đã có sẵn trong DB (default 'Dự thảo 01') nhưng không
  // nơi nào trong UI từng hỏi/ghi giá trị thật, nên mọi văn bản đều hiện
  // đúng y chang default. Thêm input ở cả 3 nơi version_label thật sự có ý
  // nghĩa: Phát hành tại chỗ, Nhập văn bản đã phát hành, và Sửa văn bản đã
  // phát hành - không thêm ở bước "Đề nghị" vì lúc đó chưa có bản phát hành
  // chính thức nào để gắn số.
  const [versionLabel, setVersionLabel] = useState("01");

  // Thư viện văn bản: nhóm "Đã phát hành" theo khoa/phòng soạn thảo thành
  // các thư mục đóng/mở, mỗi văn bản có thể đính kèm 1 file lưu trữ. Có ô
  // tìm kiếm riêng (lọc trong từng thư mục, không gộp phẳng) để tra nhanh
  // khi số văn bản tăng lên, không phải bấm mở từng thư mục dò bằng mắt.
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [openDocIds, setOpenDocIds] = useState<Set<string>>(new Set());
  const [folderLimit, setFolderLimit] = useState<Record<string, number>>({});
  // Báo cáo thực tế: "Lỗi ko đính nhiều file lên cùng lúc, đính cái này thì
  // cái kia ngưng" - fileBusyId trước đây là 1 giá trị DÙNG CHUNG cho mọi
  // dòng (string | null), không phải theo từng dòng. Đính/xem/xoá file ở
  // dòng A xong rồi bấm sang dòng B TRƯỚC KHI dòng A xong, fileBusyId bị
  // ghi đè sang id của B - dòng A mất luôn trạng thái "đang xử lý" (nút hết
  // disabled) dù request vẫn đang chạy ngầm, nhìn như bị dừng/đứng giữa
  // chừng. Đổi sang Set<string> để nhiều dòng cùng "đang xử lý" độc lập,
  // không dòng nào đè mất trạng thái của dòng khác.
  const [fileBusyIds, setFileBusyIds] = useState<Set<string>>(new Set());
  const [libraryQuery, setLibraryQuery] = useState("");
  const deferredLibraryQuery = useDeferredValue(libraryQuery);

  // Sửa thông tin 1 văn bản đã tạo - chữa lỗi gõ nhầm tên/đơn vị soạn thảo/
  // người đề nghị/lý do ở mọi bước. KHÔNG còn sửa được mã văn bản/ngày hiệu
  // lực/lần phát hành ở đây - những thay đổi đó giờ bắt buộc qua 1 yêu cầu
  // loại Cập nhật/Thu hồi (Tạo yêu cầu), có kiểm soát/phê duyệt.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDocumentType, setEditDocumentType] = useState<DocumentPublicationType>(DOCUMENT_TYPES[0]);
  const [editDraftingDepartmentId, setEditDraftingDepartmentId] = useState("");
  const [editRequestedByName, setEditRequestedByName] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  // Cập nhật trực tiếp phiên bản đã phát hành: văn bản đã nhập rồi mới phát hiện thực tế đã có phiên bản
  // sau đó phát hành luôn - không qua quy trình soạn thảo/phê duyệt, nhưng ghi lịch sử phiên bản + audit.
  const [bumpId, setBumpId] = useState<string | null>(null);
  const [bumpVersion, setBumpVersion] = useState("");
  const [bumpEffective, setBumpEffective] = useState("");
  const [bumpCode, setBumpCode] = useState("");
  const [bumpDissem, setBumpDissem] = useState<DisseminationType>(DISSEMINATION_TYPES[0]);
  const [bumpNote, setBumpNote] = useState("");
  const [bumpBusy, setBumpBusy] = useState(false);
  const [bumpError, setBumpError] = useState("");

  function startBump(doc: DocumentPublication) {
    setBumpId(doc.id);
    setBumpError("");
    setBumpVersion("");
    setBumpEffective("");
    setBumpCode(doc.document_code || "");
    setBumpDissem((doc.dissemination_type as DisseminationType) || DISSEMINATION_TYPES[0]);
    setBumpNote("");
  }

  async function saveBump(doc: DocumentPublication) {
    if (!bumpVersion.trim()) { setBumpError("Chưa nhập lần phát hành mới."); return; }
    if (!bumpEffective) { setBumpError("Chưa chọn ngày hiệu lực của phiên bản mới."); return; }
    setBumpBusy(true);
    setBumpError("");
    const res = await fetch(`/api/document-publications/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DIRECT_UPDATE", version_label: bumpVersion.trim(), effective_date: bumpEffective, document_code: bumpCode.trim(), dissemination_type: bumpDissem, note: bumpNote.trim() || null }),
    });
    const body = await res.json().catch(() => ({}));
    setBumpBusy(false);
    if (!res.ok) { setBumpError(body.error || "Không cập nhật được."); return; }
    setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, ...body.document } : d)));
    setBumpId(null);
  }

  // "Khi phát hành phiên bản mới phải có lịch sử chứ" - mỗi lần văn bản được
  // phát hành (lần đầu) hoặc phát hành lại (Sửa khi đã PUBLISHED), server ghi
  // thêm 1 dòng vào document_publication_versions (append-only, không mất
  // phiên bản cũ). Tải theo-yêu-cầu khi bấm "Lịch sử" trên 1 dòng, cache lại
  // theo id để không gọi lại API mỗi lần mở/đóng.
  const [historyOpenId, setHistoryOpenId] = useState<string | null>(null);
  const [versionHistory, setVersionHistory] = useState<Record<string, VersionRow[]>>({});
  const [historyBusy, setHistoryBusy] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState("");
  const staffNameById = useMemo(() => new Map(staffRoster.map((s) => [s.id, s.name])), [staffRoster]);

  async function toggleHistory(doc: DocumentPublication) {
    if (historyOpenId === doc.id) {
      setHistoryOpenId(null);
      return;
    }
    setHistoryOpenId(doc.id);
    setHistoryError("");
    if (versionHistory[doc.id]) return;
    setHistoryBusy(doc.id);
    const res = await fetch(`/api/document-publications/${doc.id}/versions`);
    const body = await res.json().catch(() => ({}));
    setHistoryBusy(null);
    if (!res.ok) {
      setHistoryError(body.error || "Không tải được lịch sử phiên bản.");
      return;
    }
    setVersionHistory((v) => ({ ...v, [doc.id]: body.versions || [] }));
  }

  // Nhập trực tiếp văn bản ĐÃ PHÁT HÀNH từ trước (QT/quy định/thông báo đã có
  // sẵn ngoài thực tế) - bỏ qua toàn bộ vòng Đề nghị -> ... -> Phê duyệt, vì
  // bắt khai lại từ đầu rồi bấm "Chuyển bước" 5 lần cho một văn bản đã xong là
  // vô nghĩa. Dùng state riêng (tiền tố direct*) để không đụng vào state của
  // luồng "Phát hành" tại chỗ (documentCode/effectiveDate/disseminationType ở
  // trên) đang gắn với 1 dòng cụ thể trong danh sách "Đang xử lý".
  const [directPublishOpen, setDirectPublishOpen] = useState(false);
  const [directTitle, setDirectTitle] = useState("");
  const [directDocumentType, setDirectDocumentType] = useState<DocumentPublicationType>(DOCUMENT_TYPES[0]);
  const [directDraftingDepartmentId, setDirectDraftingDepartmentId] = useState("");
  const [directDocumentCode, setDirectDocumentCode] = useState("");
  const [directEffectiveDate, setDirectEffectiveDate] = useState("");
  const [directVersionLabel, setDirectVersionLabel] = useState("01");
  const [directDisseminationType, setDirectDisseminationType] = useState<DisseminationType>(DISSEMINATION_TYPES[0]);
  const [directBusy, setDirectBusy] = useState(false);
  const [directError, setDirectError] = useState("");

  const today = hcmToday();
  const departmentName = (id: string | null) => departments.find((d) => d.id === id)?.name || "-";
  const documentById = new Map(documents.map((d) => [d.id, d]));
  // "Cập nhật hay thu hồi hay viết mới đều phải qua đề nghị" - 1 yêu cầu
  // UPDATE/RETRACT cũng tạm chạm stage PUBLISHED khi chạy xong (xem PATCH
  // .../[id] route.ts), nhưng KHÔNG phải là văn bản thật - lọc request_type
  // "NEW" để Thư viện văn bản/Đang xử lý/Tài liệu hết hiệu lực chỉ hiện đúng
  // văn bản thật (target), không lẫn các yêu cầu đã xử lý xong.
  const inProgress = documents
    .filter((d) => d.stage !== "PUBLISHED" && d.stage !== "RETRACTED")
    .sort((a, b) => (a.stage_due_date || "9999").localeCompare(b.stage_due_date || "9999"));
  const published = documents
    .filter((d) => d.stage === "PUBLISHED" && d.request_type === "NEW")
    .sort((a, b) => (b.effective_date || "").localeCompare(a.effective_date || ""));
  const retracted = documents
    .filter((d) => d.stage === "RETRACTED")
    .sort((a, b) => (b.retracted_at || "").localeCompare(a.retracted_at || ""));
  // KPI "Cần rà soát": cùng ngưỡng "Quá hạn rà soát" với badge trong Thư viện
  // văn bản (reviewStatus() bên dưới) - review_date đã qua hôm nay.
  const deriveKpi = (docs: DocumentPublication[]): KpiBase => {
    const pub = docs.filter((d) => d.stage === "PUBLISHED" && d.request_type === "NEW");
    return {
      total: docs.length,
      inProgress: docs.filter((d) => d.stage !== "PUBLISHED" && d.stage !== "RETRACTED").length,
      published: pub.length,
      needsReview: pub.filter((d) => d.review_date && d.review_date.slice(0, 10) < today).length,
    };
  };
  // KPI = số liệu toàn viện từ máy chủ (đủ mọi văn bản) + chênh lệch do thao tác ngay trên trang này (thêm/xoá/ban hành).
  const kpiNow = deriveKpi(documents);
  const kpiInit = deriveKpi(initialDocuments);
  const kpi: KpiBase = {
    total: kpiBase.total + kpiNow.total - kpiInit.total,
    inProgress: kpiBase.inProgress + kpiNow.inProgress - kpiInit.inProgress,
    published: kpiBase.published + kpiNow.published - kpiInit.published,
    needsReview: kpiBase.needsReview + kpiNow.needsReview - kpiInit.needsReview,
  };
  const needsReviewCount = kpi.needsReview;
  // Thư viện văn bản: thư mục theo khoa/phòng soạn thảo, giữ thứ tự xuất
  // hiện đầu tiên (khoa có văn bản phát hành gần nhất lên trước).
  const publishedGroups: { key: string; name: string; docs: DocumentPublication[] }[] = [];
  for (const d of published) {
    const key = d.drafting_department_id || "none";
    const group = publishedGroups.find((g) => g.key === key);
    if (group) group.docs.push(d);
    else publishedGroups.push({ key, name: departmentName(d.drafting_department_id), docs: [d] });
  }
  // Thống kê toàn viện: tổng số văn bản (mọi bước, không chỉ Đã phát hành)
  // theo khoa/phòng soạn thảo và theo loại văn bản - liệt kê đủ mọi khoa/
  // phòng đang hoạt động (kể cả khoa chưa có văn bản nào) để thấy rõ khoa
  // nào chưa tham gia, không chỉ khoa đã có dữ liệu. Tính từ statsRows (đếm
  // đủ), không phải từ documents (bị giới hạn 300 bản gần nhất).
  const statsByType = DOCUMENT_TYPES.map((t) => ({ key: t, name: DOCUMENT_TYPE_LABEL[t], count: statsRows.filter((row) => row.document_type === t).length }));

  function targetLabel(d: DocumentPublication) {
    return `${d.document_code ? `${d.document_code} - ` : ""}${d.title} (${d.version_label})`;
  }

  function selectTarget(doc: DocumentPublication) {
    setTargetDocumentId(doc.id);
    setTargetQuery(targetLabel(doc));
    setTargetMenuOpen(false);
    setTitle(doc.title);
    setDocumentType(doc.document_type);
    setDraftingDepartmentId(doc.drafting_department_id || "");
  }

  function selectRequestType(type: DocumentPublicationRequestType) {
    setRequestType(type);
    setTargetDocumentId("");
    setTargetQuery("");
    setTargetMenuOpen(false);
    if (type === "NEW") {
      setTitle("");
      setDraftingDepartmentId("");
    }
  }

  const targetQueryNorm = targetQuery.trim().toLocaleLowerCase("vi");
  const targetMatches = (targetQueryNorm ? published.filter((d) => d.title.toLocaleLowerCase("vi").includes(targetQueryNorm) || (d.document_code || "").toLocaleLowerCase("vi").includes(targetQueryNorm)) : published).slice(0, 20);

  async function submit() {
    if (!title.trim()) {
      setError("Chưa nhập tên văn bản.");
      return;
    }
    if (!draftingDepartmentId) {
      setError("Chưa chọn đơn vị soạn thảo.");
      return;
    }
    if (requestType !== "NEW" && !targetDocumentId) {
      setError("Chưa chọn văn bản cần cập nhật/thu hồi.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/document-publications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        document_type: documentType,
        drafting_department_id: draftingDepartmentId,
        requested_by_name: requestedByName.trim() || null,
        reason: reason.trim() || null,
        request_type: requestType,
        target_document_id: requestType === "NEW" ? null : targetDocumentId,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(body.error || "Không gửi được đề nghị.");
      return;
    }
    setDocuments((v) => [body.document as DocumentPublication, ...v]);
    setStatsRows((v) => [...v, { drafting_department_id: body.document.drafting_department_id, document_type: body.document.document_type }]);
    setTitle("");
    setRequestedByName("");
    setReason("");
    setRequestType("NEW");
    setTargetDocumentId("");
    setDraftingDepartmentId("");
  }

  async function submitDirectPublish() {
    if (!directTitle.trim()) {
      setDirectError("Chưa nhập tên văn bản.");
      return;
    }
    if (!directDraftingDepartmentId) {
      setDirectError("Chưa chọn đơn vị soạn thảo.");
      return;
    }
    if (!directDocumentCode.trim()) {
      setDirectError("Chưa nhập mã văn bản.");
      return;
    }
    if (!directEffectiveDate) {
      setDirectError("Chưa nhập ngày hiệu lực.");
      return;
    }
    if (!directVersionLabel.trim()) {
      setDirectError("Chưa nhập lần phát hành.");
      return;
    }
    setDirectBusy(true);
    setDirectError("");
    const res = await fetch("/api/document-publications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        direct_publish: true,
        title: directTitle.trim(),
        document_type: directDocumentType,
        drafting_department_id: directDraftingDepartmentId,
        document_code: directDocumentCode.trim(),
        effective_date: directEffectiveDate,
        version_label: directVersionLabel.trim(),
        dissemination_type: directDisseminationType,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setDirectBusy(false);
    if (!res.ok) {
      setDirectError(body.error || "Không lưu được văn bản.");
      return;
    }
    setDocuments((v) => [body.document as DocumentPublication, ...v]);
    setStatsRows((v) => [...v, { drafting_department_id: body.document.drafting_department_id, document_type: body.document.document_type }]);
    setDirectTitle("");
    setDirectDocumentCode("");
    setDirectEffectiveDate("");
    setDirectVersionLabel("01");
  }

  async function advance(doc: DocumentPublication, extra: Record<string, unknown> = {}) {
    setError("");
    const res = await fetch(`/api/document-publications/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADVANCE", ...extra }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Không chuyển được bước.");
      return;
    }
    setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, ...body.document } : d)));
    setPublishingId(null);
    setDocumentCode("");
    setEffectiveDate("");
    setVersionLabel("01");
    setDisseminationType(DISSEMINATION_TYPES[0]);
  }

  const canDeleteRequest = (doc: DocumentPublication) =>
    doc.stage === "REQUESTED" && (canManage || doc.created_by === currentUserId);

  async function removeDocument(doc: DocumentPublication) {
    if (!canDeleteRequest(doc) || deletingId) return;
    if (!window.confirm(`Xóa yêu cầu "${doc.title}"? Thao tác không thể hoàn tác. Văn bản đã phát hành không bị xóa.`)) return;
    setDeletingId(doc.id);
    setDeleteError("");
    setDeleteNotice("");
    try {
      const res = await fetch(`/api/document-publications/${doc.id}`, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(body.error || "Không xóa được yêu cầu.");
        return;
      }
      setDocuments((v) => v.filter((d) => d.id !== doc.id));
      setStatsRows((v) => {
        const idx = v.findIndex((row) => row.drafting_department_id === doc.drafting_department_id && row.document_type === doc.document_type);
        if (idx === -1) return v;
        return [...v.slice(0, idx), ...v.slice(idx + 1)];
      });
      setDeleteNotice("Đã xóa yêu cầu.");
    } catch {
      setDeleteError("Không kết nối được máy chủ. Vui lòng tải lại trang trước khi thử lại.");
    } finally {
      setDeletingId(null);
    }
  }

  function startPublish(doc: DocumentPublication) {
    setPublishingId(doc.id);
    setDocumentCode("");
    setEffectiveDate(today);
    setVersionLabel("01");
    setDisseminationType(DISSEMINATION_TYPES[0]);
  }

  // Theo QT.06 (quy trình thật): "Thu hồi" chỉ qua đúng 1 bước duyệt
  // (REQUESTED), không qua Soạn thảo/Góp ý/Rà soát/Phê duyệt như viết mới/
  // sửa đổi - nextStage() đã nhảy thẳng REQUESTED→PUBLISHED cho loại RETRACT
  // nên không cần form "Phát hành" (startPublish/publishingId), chỉ cần xác
  // nhận rồi advance() thẳng.
  async function confirmRetract(doc: DocumentPublication) {
    if (!window.confirm('Xác nhận thu hồi? Văn bản đích sẽ chuyển sang "Tài liệu hết hiệu lực", không còn hiện trong Thư viện văn bản và không còn nhắc rà soát lại.')) return;
    await advance(doc);
  }

  function toggleDoc(id: string) {
    setOpenDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleFolder(key: string) {
    setOpenFolders((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function markFileBusy(docId: string, busy: boolean) {
    setFileBusyIds((v) => {
      const next = new Set(v);
      if (busy) next.add(docId);
      else next.delete(docId);
      return next;
    });
  }

  async function viewFile(doc: DocumentPublication) {
    markFileBusy(doc.id, true);
    setError("");
    const res = await fetch(`/api/document-publications/${doc.id}/file`);
    const body = await res.json().catch(() => ({}));
    markFileBusy(doc.id, false);
    if (!res.ok) {
      setError(body.error || "Không mở được file.");
      return;
    }
    window.open(body.url, "_blank", "noopener,noreferrer");
  }

  // Đính kèm theo 3 bước, TẢI THẲNG lên storage (không đi qua route Vercel - body
  // của hàm Vercel bị giới hạn ~4,5 MB nên file lớn hơn trước đây lỗi chung chung):
  // (1) xin đường dẫn tải có chữ ký, (2) trình duyệt tải thẳng lên Supabase,
  // (3) server kiểm lại dung lượng/loại file thật rồi mới gắn vào văn bản.
  async function uploadFile(doc: DocumentPublication, file: File) {
    setError("");
    // Tiền kiểm ở trình duyệt để báo lỗi rõ ràng ngay; server vẫn kiểm lại tất cả.
    if (file.size <= 0) {
      setError("File đang trống.");
      return;
    }
    if (file.size > DOCUMENT_FILE_MAX_SIZE) {
      setError(`Dung lượng file tối đa là ${DOCUMENT_FILE_MAX_SIZE_LABEL} (file này ${(file.size / 1024 / 1024).toFixed(1)} MB).`);
      return;
    }
    if (!evidenceFilePolicy(file.name)) {
      setError(`Loại file không được phép. Chỉ chấp nhận: ${EVIDENCE_ALLOWED_EXTENSIONS.join(", ")}.`);
      return;
    }
    markFileBusy(doc.id, true);
    try {
      const urlRes = await fetch(`/api/document-publications/${doc.id}/file/upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file_name: file.name, size: file.size }),
      });
      const urlBody = await urlRes.json().catch(() => ({}));
      if (!urlRes.ok) {
        setError(urlBody.error || "Không tải lên được file.");
        return;
      }

      // Ép type theo chính sách loại file do server cấp (không dùng file.type do trình duyệt tự đoán).
      const typedFile = new File([file], file.name, { type: urlBody.content_type as string });
      const { error: uploadError } = await createClient().storage.from(DOCUMENT_FILE_BUCKET).uploadToSignedUrl(urlBody.path as string, urlBody.token as string, typedFile);
      if (uploadError) {
        setError(`Không tải được file lên kho lưu trữ: ${uploadError.message}`);
        return;
      }

      const confirmRes = await fetch(`/api/document-publications/${doc.id}/file/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: urlBody.path, file_name: file.name }),
      });
      const confirmBody = await confirmRes.json().catch(() => ({}));
      if (!confirmRes.ok) {
        setError(confirmBody.error || "Không đính kèm được file.");
        return;
      }
      setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, file_name: confirmBody.file_name as string } : d)));
    } catch {
      setError("Không tải lên được file. Kiểm tra kết nối mạng rồi thử lại.");
    } finally {
      markFileBusy(doc.id, false);
    }
  }

  // File của PHIÊN BẢN CŨ trong "Lịch sử" (lưu lại khi văn bản phát hành phiên bản
  // mới) - khóa theo id của chính dòng lịch sử, không đụng trạng thái bận của dòng văn bản.
  async function viewVersionFile(doc: DocumentPublication, version: VersionRow) {
    markFileBusy(version.id, true);
    setHistoryError("");
    try {
      const res = await fetch(`/api/document-publications/${doc.id}/versions/${version.id}/file`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHistoryError(body.error || "Không mở được file của phiên bản này.");
        return;
      }
      window.open(body.url, "_blank", "noopener,noreferrer");
    } finally {
      markFileBusy(version.id, false);
    }
  }

  async function removeFile(doc: DocumentPublication) {
    if (!window.confirm(`Xoá file đính kèm của "${doc.title}"?`)) return;
    markFileBusy(doc.id, true);
    setError("");
    const res = await fetch(`/api/document-publications/${doc.id}/file`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    markFileBusy(doc.id, false);
    if (!res.ok) {
      setError(body.error || "Không xoá được file.");
      return;
    }
    setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, file_name: null } : d)));
  }

  function startEdit(doc: DocumentPublication) {
    setEditingId(doc.id);
    setEditError("");
    setEditTitle(doc.title);
    setEditDocumentType(doc.document_type);
    setEditDraftingDepartmentId(doc.drafting_department_id || "");
    setEditRequestedByName(doc.requested_by_name || "");
    setEditReason(doc.reason || "");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError("");
  }

  async function saveEdit(doc: DocumentPublication) {
    if (!editTitle.trim()) {
      setEditError("Chưa nhập tên văn bản.");
      return;
    }
    if (!editDraftingDepartmentId) {
      setEditError("Chưa chọn đơn vị soạn thảo.");
      return;
    }
    setEditBusy(true);
    setEditError("");
    const res = await fetch(`/api/document-publications/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "EDIT",
        title: editTitle.trim(),
        document_type: editDocumentType,
        drafting_department_id: editDraftingDepartmentId,
        requested_by_name: editRequestedByName.trim() || null,
        reason: editReason.trim() || null,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setEditBusy(false);
    if (!res.ok) {
      setEditError(body.error || "Không lưu được.");
      return;
    }
    setDocuments((v) => v.map((d) => (d.id === doc.id ? { ...d, ...body.document } : d)));
    setStatsRows((v) => {
      const idx = v.findIndex((row) => row.drafting_department_id === doc.drafting_department_id && row.document_type === doc.document_type);
      if (idx === -1) return v;
      const next = [...v];
      next[idx] = { drafting_department_id: editDraftingDepartmentId, document_type: editDocumentType };
      return next;
    });
    setEditingId(null);
  }

  // "Rà soát thời hạn": trước đây ngày xem xét lại chỉ hiển thị thuần, phải tự
  // đối chiếu với hôm nay mới biết đã quá hạn hay chưa - nay gắn badge trực
  // quan ngay trong Thư viện văn bản, cùng ngưỡng 30 ngày với nhắc nhở nền
  // (syncDocumentPublicationReviewRemindersForUser) để không lệch luật.
  function reviewStatus(reviewDate: string | null): { label: string; tone: "danger" | "warning" | "success" } | null {
    if (!reviewDate) return null;
    const date = reviewDate.slice(0, 10);
    if (date < today) return { label: "Quá hạn rà soát", tone: "danger" };
    const soonBy = new Date(new Date(`${today}T00:00:00Z`).getTime() + 30 * 86400000).toISOString().slice(0, 10);
    if (date <= soonBy) return { label: "Sắp đến hạn", tone: "warning" };
    return { label: "Còn hạn", tone: "success" };
  }

  // Xuất Excel: xuất đúng danh sách đang tải trên trang (tối đa 300 văn bản
  // gần nhất, giống giới hạn của danh sách làm việc) - theo đúng quy ước
  // "xuất .xls bằng bảng HTML" đã dùng ở EMR/Kế hoạch, không cần route riêng.
  function exportExcel() {
    const header = ["Mã văn bản", "Tên văn bản", "Phiên bản", "Loại", "Khoa/phòng soạn thảo", "Bước", "Ngày hiệu lực", "Ngày xem xét lại", "Trạng thái rà soát", "Phổ biến"];
    const rows = documents
      .slice()
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
      .map((d) => {
        const status = reviewStatus(d.review_date);
        return [
          d.document_code || "",
          d.title,
          d.version_label,
          DOCUMENT_TYPE_LABEL[d.document_type],
          departmentName(d.drafting_department_id),
          STAGE_LABEL[d.stage],
          formatDate(d.effective_date),
          formatDate(d.review_date),
          status?.label || "",
          d.dissemination_type ? DISSEMINATION_TYPE_LABEL[d.dissemination_type] : "",
        ]
          .map((cell) => `<td>${String(cell).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</td>`)
          .join("");
      });
    const html = `<!doctype html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>table{border-collapse:collapse;font-family:Arial;font-size:10pt}th,td{border:1px solid #777;padding:5px;vertical-align:top}th{background:#e5e7eb;font-weight:bold}</style></head><body><table><thead><tr>${header.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r}</tr>`).join("") || `<tr><td colspan="${header.length}">Chưa có dữ liệu.</td></tr>`}</tbody></table></body></html>`;
    void downloadXlsx("kiem-soat-tai-lieu.xlsx", htmlToRows(html), "Tài liệu");
  }

  const libraryColumns: DataTableColumn<DocumentPublication>[] = [
    { key: "code", label: "Mã văn bản", kind: "code", sortValue: (d) => d.document_code, exportValue: (d) => d.document_code || "", render: (d) => d.document_code || "-" },
    {
      key: "title", label: "Tên văn bản", kind: "title", sortValue: (d) => d.title, exportValue: (d) => d.title,
      // Văn bản đã có file: bấm vào tên để mở file xem luôn; chưa có file thì chỉ hiện tên.
      render: (d) => {
        const newer = newerGuidelinesFor(d);
        return <>{(d.file_name ? (
          <button type="button" className="dp-title-link" disabled={fileBusyIds.has(d.id)} onClick={() => void viewFile(d)} title={`Mở file đính kèm: ${d.file_name}`} aria-label={`Mở file đính kèm của ${d.title}: ${d.file_name}`}>{d.title}</button>
        ) : d.title)}{newer.map((u) => <span key={u.id} className="subline dp-guideline-update">Bộ Y tế đã ban hành {u.doc}{u.replaces ? ` (thay ${u.replaces.label})` : ""}{u.part ? `, phần ${u.part}` : ""}: cần rà soát cập nhật phác đồ này.</span>)}</>;
      },
    },
    { key: "version", label: "Phiên bản", exportValue: (d) => d.version_label, render: (d) => d.version_label },
    { key: "type", label: "Loại", sortValue: (d) => DOCUMENT_TYPE_LABEL[d.document_type], exportValue: (d) => DOCUMENT_TYPE_LABEL[d.document_type], render: (d) => DOCUMENT_TYPE_LABEL[d.document_type] },
    { key: "effective", label: "Ngày hiệu lực", kind: "code", sortValue: (d) => d.effective_date, exportValue: (d) => formatDate(d.effective_date), render: (d) => formatDate(d.effective_date) },
    {
      key: "review", label: "Ngày xem xét lại", sortValue: (d) => d.review_date, exportValue: (d) => formatDate(d.review_date),
      render: (d) => { const status = reviewStatus(d.review_date); return <span className="dp-review"><span>{formatDate(d.review_date)}</span>{status ? <span className={`status-badge ${status.tone}`}>{status.label}</span> : null}</span>; },
    },
    {
      // Việc tự xác nhận đã đọc / theo dõi đào tạo nằm ở /procedure-trainings và /tu-doc-hieu; ở đây chỉ còn liên kết trỏ sang.
      key: "dissem", label: "Phổ biến",
      render: (d) => (d.dissemination_type === "TRAINING_REQUIRED" ? (
        <Link href="/procedure-trainings" className="dp-dissemination-link">Cần đào tạo - xem tiến độ →</Link>
      ) : d.dissemination_type === "SELF_READ" ? (
        <Link href="/tu-doc-hieu" className="dp-dissemination-link">Tự đọc hiểu - xem tiến độ →</Link>
      ) : "-"),
    },
    {
      // Cột đính kèm chỉ hiện icon: có file thì tô màu brand, bấm để xem; tên file xem qua title/aria-label.
      key: "file", label: "Tệp đính kèm",
      render: (d) => (d.file_name ? (
        <div className="dp-file-cell">
          <button type="button" className="doc-file-icon has-file" disabled={fileBusyIds.has(d.id)} onClick={() => void viewFile(d)} title={d.file_name} aria-label={`Xem file đính kèm: ${d.file_name}`}><Icon name="paperclip" size={16} /></button>
        </div>
      ) : canManage ? (
        <label className="doc-file-icon dp-file-input" title="Đính kèm file" aria-label="Đính kèm file">
          <Icon name="paperclip" size={16} />
          <input type="file" disabled={fileBusyIds.has(d.id)} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void uploadFile(d, file); }} />
        </label>
      ) : (
        <span className="doc-file-icon" aria-label="Không có tệp đính kèm" title="Không có tệp đính kèm"><Icon name="paperclip" size={16} /></span>
      )),
    },
    {
      key: "actions", label: "Thao tác",
      render: (d) => (
        <div className="dp-row-actions">
          {canManage && editingId !== d.id ? <button type="button" className="button tertiary small" onClick={() => startEdit(d)}>Sửa</button> : null}
          {canManage && d.stage === "PUBLISHED" && (d.request_type || "NEW") === "NEW" && bumpId !== d.id ? <button type="button" className="button tertiary small" onClick={() => startBump(d)} title="Văn bản đã có phiên bản mới hơn được phát hành">Cập nhật bản mới</button> : null}
          <button type="button" className="button tertiary small" disabled={historyBusy === d.id} onClick={() => void toggleHistory(d)}>{historyBusy === d.id ? "..." : `Lịch sử ${historyOpenId === d.id ? "▾" : "▸"}`}</button>
        </div>
      ),
    },
  ];

  return (
    <div className="document-publications-overview mobile-module-redesign">
      <div className="mobile-workflow-kpis dp-kpis">
        <div>
          <span className="dp-kpi-icon info"><Icon name="file-text" size={18} /></span>
          <small>Tổng văn bản</small>
          <strong>{kpi.total}</strong>
        </div>
        <div>
          <span className="dp-kpi-icon warning"><Icon name="clipboard-check" size={18} /></span>
          <small>Đang xử lý</small>
          <strong>{kpi.inProgress}</strong>
        </div>
        <div>
          <span className="dp-kpi-icon success"><Icon name="folder-check" size={18} /></span>
          <small>Đã ban hành</small>
          <strong>{kpi.published}</strong>
        </div>
        <div>
          <span className="dp-kpi-icon danger"><Icon name="triangle-alert" size={18} /></span>
          <small>Cần rà soát</small>
          <strong>{needsReviewCount}</strong>
        </div>
      </div>

      <div className="dp-toolbar">
        <button type="button" className="button secondary small" onClick={exportExcel} disabled={!documents.length}>
          <Icon name="save" size={14} /> Xuất Excel
        </button>
      </div>

      <section className="panel dp-type-panel">
        <div className="panel-title">
          <div>
            <h2><span className="dp-section-icon"><Icon name="pie-chart" size={15} /></span>Thống kê theo loại văn bản</h2>
            <p>Tỷ trọng từng loại trên toàn bộ văn bản của tổ chức.</p>
          </div>
        </div>
        <ul className="dp-type-tiles">
          {statsByType.map((row, index) => {
            const max = Math.max(1, ...statsByType.map((r) => r.count));
            return (
              <li key={row.key} className={`dp-type-tile tone-${index % 4}`} style={{ ["--w" as string]: `${Math.max(3, Math.round((row.count / max) * 100))}%` }}>
                <span className="dp-type-name">{row.name}</span>
                <strong className="dp-type-count">{row.count}</strong>
                <span className="dp-type-bar" aria-hidden="true"><span /></span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div>
            <h2><span className="dp-section-icon"><Icon name="file-input" size={15} /></span>Tạo yêu cầu</h2>
            <p>Viết văn bản mới, cập nhật phiên bản, hoặc thu hồi 1 văn bản đã phát hành - cả 3 đều đi qua đúng 1 quy trình kiểm soát/phê duyệt.</p>
          </div>
        </div>
        <button type="button" className="button secondary mobile-form-toggle dp-request-toggle" aria-expanded={mobileFormOpen} onClick={() => setMobileFormOpen((v) => !v)}>{mobileFormOpen ? "Thu gọn" : "+ Tạo yêu cầu"}</button>
        <div className={mobileFormOpen ? "dp-form mobile-collapsible-form dp-request-form is-open" : "dp-form mobile-collapsible-form dp-request-form"}>
          <select className="input" value={requestType} onChange={(e) => selectRequestType(e.target.value as DocumentPublicationRequestType)}>
            {REQUEST_TYPES.map((t) => (
              <option key={t} value={t}>
                {REQUEST_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          {requestType !== "NEW" ? (
            <div className="dp-target-picker">
              <input
                className="input"
                placeholder={published.length ? "Gõ tìm tên hoặc mã văn bản cần cập nhật/thu hồi..." : "- Chưa có văn bản nào đã phát hành -"}
                disabled={!published.length}
                value={targetQuery}
                onFocus={() => setTargetMenuOpen(true)}
                onChange={(e) => {
                  setTargetQuery(e.target.value);
                  setTargetDocumentId("");
                  setTargetMenuOpen(true);
                }}
                onBlur={() => setTimeout(() => setTargetMenuOpen(false), 150)}
              />
              {targetMenuOpen && published.length ? (
                <div className="dp-target-menu">
                  {targetMatches.length ? (
                    targetMatches.map((d) => (
                      <button type="button" key={d.id} className="dp-target-option" onClick={() => selectTarget(d)}>
                        {targetLabel(d)}
                      </button>
                    ))
                  ) : (
                    <div className="dp-target-empty">Không tìm thấy văn bản khớp.</div>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
          <input className="input" aria-label="Tên văn bản" placeholder="Tên văn bản..." value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />
          <div className="dp-form-row">
            <select className="input" value={documentType} onChange={(e) => setDocumentType(e.target.value as DocumentPublicationType)}>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DOCUMENT_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
            <select className="input" value={draftingDepartmentId} onChange={(e) => setDraftingDepartmentId(e.target.value)} disabled={!departments.length}>
              <option value="">{departments.length ? "- Chọn khoa/phòng soạn thảo -" : "- Chưa có khoa/phòng nào -"}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <input className="input" placeholder="Người đề nghị (tùy chọn)" value={requestedByName} onChange={(e) => setRequestedByName(e.target.value)} />
          <textarea className="input" rows={2} placeholder="Lý do (tùy chọn)..." value={reason} onChange={(e) => setReason(e.target.value)} />
          {error ? <div className="alert error">{error}</div> : null}
          <button className="button primary" disabled={busy || !title.trim() || !draftingDepartmentId || (requestType !== "NEW" && !targetDocumentId)} onClick={() => void submit()}>
            Gửi yêu cầu
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div><h2><span className="dp-section-icon"><Icon name="clipboard-check" size={15} /></span>Đang xử lý</h2><p>Có thể xóa yêu cầu tạo nhầm khi còn ở bước Đề nghị.</p></div>
        </div>
        <div className="mobile-workflow-filters"><input className="input" aria-label="Tìm văn bản" placeholder="Tìm tên văn bản đang xử lý..." value={listQuery} onChange={(e) => setListQuery(e.target.value)} /></div>
        {deleteError ? <div className="alert error" role="alert">{deleteError}</div> : null}
        {deleteNotice ? <p role="status">{deleteNotice}</p> : null}
        <div className="work-list">
          {inProgress.filter((d) => attention !== "stage_overdue" || (!!d.stage_due_date && d.stage_due_date.slice(0, 10) < today)).filter((d) => !deferredListQuery.trim() || d.title.toLocaleLowerCase("vi").includes(deferredListQuery.trim().toLocaleLowerCase("vi"))).map((d) => {
            const overdue = !!d.stage_due_date && d.stage_due_date < today;
            return (
              <div className="work-row" key={d.id}>
                <div className="work-main">
                  <strong>
                    {d.request_type !== "NEW" ? <span className={`status-badge ${d.request_type === "RETRACT" ? "danger" : "warning"}`}>{REQUEST_TYPE_LABEL[d.request_type]}</span> : null} {d.title}
                  </strong>
                  <small>
                    {DOCUMENT_TYPE_LABEL[d.document_type]} · {departmentName(d.drafting_department_id)} · {d.version_label}
                    {d.request_type !== "NEW" && d.target_document_id ? <> · Văn bản đích: {documentById.get(d.target_document_id)?.title || "-"}</> : null}
                    <br />
                    Bước: {STAGE_LABEL[d.stage]} · Đang xử lý: {d.current_owner_label || "-"} · Hạn:{" "}
                    <span className={overdue ? "text-danger" : ""}>{formatDate(d.stage_due_date)}</span>
                  </small>
                  {publishingId === d.id ? (
                    <div className="dp-publish-form">
                      <input className="input" aria-label="Mã văn bản" placeholder="Mã văn bản..." value={documentCode} onChange={(e) => setDocumentCode(e.target.value)} />
                      <VnDateInput className="input" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
                      <input className="input" placeholder="Lần phát hành (vd: Lần ban hành 01)..." value={versionLabel} onChange={(e) => setVersionLabel(e.target.value)} />
                      <select className="input dp-publish-dissemination" value={disseminationType} onChange={(e) => setDisseminationType(e.target.value as DisseminationType)}>
                        {DISSEMINATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {DISSEMINATION_TYPE_LABEL[t]}
                          </option>
                        ))}
                      </select>
                      <div className="dp-publish-actions">
                        <button
                          className="button primary small"
                          disabled={!documentCode.trim() || !effectiveDate || !versionLabel.trim()}
                          onClick={() => void advance(d, { document_code: documentCode.trim(), effective_date: effectiveDate, version_label: versionLabel.trim(), dissemination_type: disseminationType })}
                        >
                          Xác nhận phát hành
                        </button>
                        <button className="button tertiary small" onClick={() => setPublishingId(null)}>
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {editingId === d.id ? (
                    <div className="dp-edit-form">
                      <input className="input" aria-label="Tên văn bản" placeholder="Tên văn bản..." value={editTitle} maxLength={300} onChange={(e) => setEditTitle(e.target.value)} />
                      <div className="dp-form-row">
                        <select className="input" value={editDocumentType} onChange={(e) => setEditDocumentType(e.target.value as DocumentPublicationType)}>
                          {DOCUMENT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {DOCUMENT_TYPE_LABEL[t]}
                            </option>
                          ))}
                        </select>
                        <select className="input" value={editDraftingDepartmentId} onChange={(e) => setEditDraftingDepartmentId(e.target.value)} disabled={!departments.length}>
                          {departments.map((dep) => (
                            <option key={dep.id} value={dep.id}>
                              {dep.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input className="input" placeholder="Người đề nghị (tùy chọn)" value={editRequestedByName} onChange={(e) => setEditRequestedByName(e.target.value)} />
                      <textarea className="input" rows={2} placeholder="Lý do (tùy chọn)..." value={editReason} onChange={(e) => setEditReason(e.target.value)} />
                      {editError ? <div className="alert error">{editError}</div> : null}
                      <div className="dp-publish-actions">
                        <button className="button primary small" disabled={editBusy || !editTitle.trim() || !editDraftingDepartmentId} onClick={() => void saveEdit(d)}>
                          Lưu
                        </button>
                        <button className="button tertiary small" onClick={cancelEdit}>
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
                {(canManage || canDeleteRequest(d)) && publishingId !== d.id && editingId !== d.id ? (
                  <div className="dp-actions">
                    {canManage ? <>
                    {d.request_type === "RETRACT" ? (
                      <button className="button primary small" disabled={deletingId !== null} onClick={() => void confirmRetract(d)}>
                        Xác nhận thu hồi
                      </button>
                    ) : d.stage === "APPROVING" ? (
                      <button className="button primary small" onClick={() => startPublish(d)}>
                        Phát hành
                      </button>
                    ) : (
                      <button className="button secondary small" disabled={deletingId !== null} onClick={() => void advance(d)}>
                        Chuyển bước: {STAGE_LABEL[d.stage]} → tiếp theo
                      </button>
                    )}
                    <button className="button tertiary small" disabled={deletingId !== null} onClick={() => startEdit(d)}>
                      Sửa
                    </button>
                    </> : null}
                    {canDeleteRequest(d) ? (
                      <button type="button" className="button danger small" disabled={deletingId !== null} onClick={() => void removeDocument(d)}>
                        {deletingId === d.id ? "Đang xóa..." : "Xóa yêu cầu"}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
          {!inProgress.length ? <div className="empty-state compact">Không có văn bản nào đang xử lý.</div> : null}
        </div>
      </section>

      {canManage ? (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2><span className="dp-section-icon"><Icon name="save" size={15} /></span>Nhập văn bản đã phát hành</h2>
              <p>Dành cho QT/quy định/thông báo đã ban hành từ trước (ngoài thực tế) - lưu thẳng vào &ldquo;Đã phát hành&rdquo;, không cần đi qua các bước kiểm soát.</p>
            </div>
          </div>
          <button type="button" className="button secondary mobile-form-toggle" aria-expanded={directPublishOpen} onClick={() => setDirectPublishOpen((v) => !v)}>{directPublishOpen ? "Thu gọn" : "+ Nhập văn bản đã có"}</button>
          <div className={directPublishOpen ? "dp-form dp-form-direct mobile-collapsible-form is-open" : "dp-form dp-form-direct mobile-collapsible-form"}>
            <input className="input" aria-label="Mã văn bản" placeholder="Mã văn bản..." value={directDocumentCode} onChange={(e) => setDirectDocumentCode(e.target.value)} />
            <input className="input" aria-label="Tên văn bản" placeholder="Tên văn bản..." value={directTitle} maxLength={300} onChange={(e) => setDirectTitle(e.target.value)} />
            <div className="dp-form-row">
              <VnDateInput className="input" value={directEffectiveDate} onChange={(e) => setDirectEffectiveDate(e.target.value)} />
              <input className="input" placeholder="Lần phát hành (vd: Lần ban hành 01)..." value={directVersionLabel} onChange={(e) => setDirectVersionLabel(e.target.value)} />
            </div>
            <div className="dp-form-row">
              <select className="input" value={directDocumentType} onChange={(e) => setDirectDocumentType(e.target.value as DocumentPublicationType)}>
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DOCUMENT_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <select className="input" value={directDraftingDepartmentId} onChange={(e) => setDirectDraftingDepartmentId(e.target.value)} disabled={!departments.length}>
                <option value="">{departments.length ? "- Chọn khoa/phòng soạn thảo -" : "- Chưa có khoa/phòng nào -"}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <select className="input" value={directDisseminationType} onChange={(e) => setDirectDisseminationType(e.target.value as DisseminationType)}>
              {DISSEMINATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DISSEMINATION_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
            {directError ? <div className="alert error">{directError}</div> : null}
            <button className="button primary" disabled={directBusy || !directTitle.trim() || !directDraftingDepartmentId || !directDocumentCode.trim() || !directEffectiveDate || !directVersionLabel.trim()} onClick={() => void submitDirectPublish()}>
              Lưu văn bản đã phát hành
            </button>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-title">
          <div>
            <h2><span className="dp-section-icon"><Icon name="folder-archive" size={15} /></span>Thư viện văn bản</h2>
            <p>Văn bản đã phát hành, chia theo thư mục khoa/phòng soạn thảo - bấm vào thư mục để xem, có thể đính kèm file lưu trữ cho từng văn bản.</p>
          </div>
        </div>
        {published.length ? (
          <div className="mobile-workflow-filters">
            <input className="input" aria-label="Tìm văn bản đã phát hành" placeholder="Tìm theo tên hoặc mã văn bản..." value={libraryQuery} onChange={(e) => setLibraryQuery(e.target.value)} />
          </div>
        ) : null}
        {publishedGroups.map((group) => {
          const q = deferredLibraryQuery.trim().toLocaleLowerCase("vi");
          const reviewDocs = attention === "review_overdue" ? group.docs.filter((d) => !!d.review_date && d.review_date.slice(0, 10) < today) : group.docs;
          const matchingDocs = q ? reviewDocs.filter((d) => d.title.toLocaleLowerCase("vi").includes(q) || (d.document_code || "").toLocaleLowerCase("vi").includes(q)) : reviewDocs;
          if (!matchingDocs.length) return null;
          const isOpen = openFolders.has(group.key) || !!q || attention === "review_overdue";
          return (
            <div className={`dp-folder ${isOpen ? "open" : ""}`} key={group.key}>
              <button type="button" className="dp-folder-head" onClick={() => toggleFolder(group.key)}>
                <span className="dp-folder-label">
                  <Icon name={departmentIconName(group.name)} size={16} className="dp-folder-icon" /> {group.name}
                </span>
                <span className="dp-folder-count">{matchingDocs.length} văn bản {isOpen ? "▾" : "▸"}</span>
              </button>
              {isOpen ? (
                <div className="dp-doc-list">
                  {matchingDocs.slice(0, folderLimit[group.key] ?? 30).map((d) => {
                    const extras = () => {
                    if (historyOpenId !== d.id && editingId !== d.id && bumpId !== d.id) return null;
                    return (
                      <>
                        {historyOpenId === d.id ? (
                          <div className="dp-version-history">
                            {historyError ? <div className="alert error">{historyError}</div> : null}
                            {(versionHistory[d.id] || []).length ? (
                              <table className="dp-version-history-table">
                                <thead>
                                  <tr>
                                    <th>Phiên bản</th>
                                    <th>Mã văn bản</th>
                                    <th>Ngày hiệu lực</th>
                                    <th>Người phát hành</th>
                                    <th>Thời điểm</th>
                                    <th>Tệp</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(versionHistory[d.id] || []).map((v) => (
                                    <tr key={v.id}>
                                      <td>{v.version_label}</td>
                                      <td>{v.document_code || "-"}</td>
                                      <td>{formatDate(v.effective_date)}</td>
                                      <td>{staffNameById.get(v.created_by) || "-"}</td>
                                      <td>{new Date(v.created_at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                                      <td>
                                        {v.has_file ? (
                                          <button
                                            type="button"
                                            className="doc-file-icon has-file"
                                            disabled={fileBusyIds.has(v.id)}
                                            onClick={() => void viewVersionFile(d, v)}
                                            title={`Mở file của phiên bản ${v.version_label}: ${v.file_name || ""}`}
                                            aria-label={`Mở file của phiên bản ${v.version_label}`}
                                          >
                                            <Icon name="paperclip" size={16} />
                                          </button>
                                        ) : (
                                          "-"
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : !historyError ? (
                              <div className="empty-state compact">Chưa có lịch sử phiên bản.</div>
                            ) : null}
                          </div>
                        ) : null}
                        {bumpId === d.id ? (
                          <div className="dp-edit-form dp-bump-form">
                            <strong>Cập nhật phiên bản đã phát hành</strong>
                            <small className="muted">Dùng khi văn bản đã được ban hành bản mới hơn ngoài hệ thống. File bản hiện tại sẽ lưu vào Lịch sử; đính kèm file bản mới sau khi lưu.</small>
                            <div className="dp-form-row">
                              <input className="input" placeholder="Lần phát hành mới (vd 02)" value={bumpVersion} onChange={(e) => setBumpVersion(e.target.value)} />
                              <VnDateInput className="input" value={bumpEffective} onChange={(e) => setBumpEffective(e.target.value)} />
                            </div>
                            <div className="dp-form-row">
                              <input className="input" aria-label="Mã văn bản" placeholder="Mã văn bản" value={bumpCode} onChange={(e) => setBumpCode(e.target.value)} />
                              <select className="input" value={bumpDissem} onChange={(e) => setBumpDissem(e.target.value as DisseminationType)}>
                                {DISSEMINATION_TYPES.map((t) => (<option key={t} value={t}>{DISSEMINATION_TYPE_LABEL[t]}</option>))}
                              </select>
                            </div>
                            <input className="input" placeholder="Ghi chú (tùy chọn)" value={bumpNote} onChange={(e) => setBumpNote(e.target.value)} />
                            {bumpError ? <div className="alert error">{bumpError}</div> : null}
                            <div className="dp-publish-actions">
                              <button className="button primary small" disabled={bumpBusy} onClick={() => void saveBump(d)}>Lưu phiên bản mới</button>
                              <button className="button tertiary small" onClick={() => setBumpId(null)}>Hủy</button>
                            </div>
                          </div>
                        ) : null}
                        {editingId === d.id ? (
                          <div className="dp-edit-form">
                            <input className="input" aria-label="Tên văn bản" placeholder="Tên văn bản..." value={editTitle} maxLength={300} onChange={(e) => setEditTitle(e.target.value)} />
                            <div className="dp-form-row">
                              <select className="input" value={editDocumentType} onChange={(e) => setEditDocumentType(e.target.value as DocumentPublicationType)}>
                                {DOCUMENT_TYPES.map((t) => (
                                  <option key={t} value={t}>
                                    {DOCUMENT_TYPE_LABEL[t]}
                                  </option>
                                ))}
                              </select>
                              <select className="input" value={editDraftingDepartmentId} onChange={(e) => setEditDraftingDepartmentId(e.target.value)} disabled={!departments.length}>
                                {departments.map((dep) => (
                                  <option key={dep.id} value={dep.id}>
                                    {dep.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <input className="input" placeholder="Người đề nghị (tùy chọn)" value={editRequestedByName} onChange={(e) => setEditRequestedByName(e.target.value)} />
                            <textarea className="input" rows={2} placeholder="Lý do (tùy chọn)..." value={editReason} onChange={(e) => setEditReason(e.target.value)} />
                            {d.file_name ? (
                              <div className="dp-edit-file">
                                <span className="dp-edit-file-name">File đính kèm: {d.file_name}</span>
                                <button type="button" className="button danger small" disabled={fileBusyIds.has(d.id)} onClick={() => void removeFile(d)}>
                                  Xoá file
                                </button>
                              </div>
                            ) : null}
                            {editError ? <div className="alert error">{editError}</div> : null}
                            <div className="dp-publish-actions">
                              <button
                                className="button primary small"
                                disabled={editBusy || !editTitle.trim() || !editDraftingDepartmentId}
                                onClick={() => void saveEdit(d)}
                              >
                                Lưu
                              </button>
                              <button className="button tertiary small" onClick={cancelEdit}>
                                Hủy
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </>
                    );
                    };
                    const detailOpen = openDocIds.has(d.id) || historyOpenId === d.id || editingId === d.id || bumpId === d.id;
                    const rs = reviewStatus(d.review_date);
                    const col = (key: string) => libraryColumns.find((c) => c.key === key)!;
                    return (
                      <div className={`dp-doc ${detailOpen ? "open" : ""}`} key={d.id}>
                        <div className="dp-doc-head">
                          <div className="dp-doc-main">
                            <div className="dp-doc-title">{col("title").render(d)}</div>
                            <div className="dp-doc-meta">
                              {d.document_code ? <code className="code-pill">{d.document_code}</code> : null}
                              <span className="chip">{DOCUMENT_TYPE_LABEL[d.document_type]}</span>
                              <span className="chip">{d.version_label}</span>
                              <span className="chip">Hiệu lực {formatDate(d.effective_date)}</span>
                              {rs ? <span className={`status-badge ${rs.tone}`}>{rs.label}</span> : null}
                            </div>
                          </div>
                          <button type="button" className="dp-doc-toggle" aria-expanded={detailOpen} onClick={() => toggleDoc(d.id)}>
                            {detailOpen ? "Thu gọn" : "Chi tiết"} <span aria-hidden="true">{detailOpen ? "▴" : "▾"}</span>
                          </button>
                        </div>
                        {detailOpen ? (
                          <div className="dp-doc-detail">
                            <div className="dp-doc-fields">
                              {["review", "dissem", "file", "actions"].map((k) => (
                                <div className="dp-doc-field" key={k}>
                                  <span className="dp-doc-label">{col(k).label}</span>
                                  <div>{col(k).render(d)}</div>
                                </div>
                              ))}
                            </div>
                            {extras()}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                  {matchingDocs.length > (folderLimit[group.key] ?? 30) ? (
                    <div className="dp-doc-more">
                      <span className="muted">Hiển thị {folderLimit[group.key] ?? 30}/{matchingDocs.length} văn bản</span>
                      <button type="button" className="umc-toggle" onClick={() => setFolderLimit((m) => ({ ...m, [group.key]: (m[group.key] ?? 30) + 30 }))}>Xem thêm</button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
        {!published.length ? <div className="empty-state compact">Chưa có văn bản nào được phát hành.</div> : null}
      </section>

      {/* "Phải có 1 chổ là Tài liệu hết hiệu lực để lưu" - văn bản đã được
          duyệt thu hồi (stage RETRACTED) không còn trong Thư viện văn bản,
          nhưng vẫn giữ nguyên dữ liệu (không xoá) - tra lại ở đây. */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2><span className="dp-section-icon"><Icon name="archive" size={15} /></span>Tài liệu hết hiệu lực</h2>
            <p>Văn bản đã được duyệt thu hồi - không còn hiệu lực sử dụng, giữ lại để tra cứu/đối chiếu.</p>
          </div>
        </div>
        {retracted.length ? (
          <DataTable<DocumentPublication>
            columns={[
              { key: "code", label: "Mã văn bản", kind: "code", sortValue: (d) => d.document_code, exportValue: (d) => d.document_code || "", render: (d) => d.document_code || "-" },
              { key: "title", label: "Tên văn bản", kind: "title", sortValue: (d) => d.title, exportValue: (d) => d.title, render: (d) => d.title },
              { key: "version", label: "Phiên bản cuối", exportValue: (d) => d.version_label, render: (d) => d.version_label },
              { key: "type", label: "Loại", sortValue: (d) => DOCUMENT_TYPE_LABEL[d.document_type], exportValue: (d) => DOCUMENT_TYPE_LABEL[d.document_type], render: (d) => DOCUMENT_TYPE_LABEL[d.document_type] },
              { key: "dept", label: "Khoa/phòng soạn thảo", sortValue: (d) => departmentName(d.drafting_department_id), exportValue: (d) => departmentName(d.drafting_department_id), render: (d) => departmentName(d.drafting_department_id) },
              { key: "retracted", label: "Ngày thu hồi", kind: "code", sortValue: (d) => d.retracted_at, exportValue: (d) => (d.retracted_at ? formatDate(d.retracted_at) : ""), render: (d) => (d.retracted_at ? formatDate(d.retracted_at) : "-") },
            ]}
            rows={retracted}
            rowKey={(d) => d.id}
            pageSize={50}
            exportName="tai-lieu-het-hieu-luc"
          />
        ) : (
          <div className="empty-state compact">Chưa có văn bản nào bị thu hồi.</div>
        )}
      </section>

      {/* Các ô trong cột của DataTable (libraryColumns) nằm ngoài cây JSX của return nên CSS styled-jsx bên dưới KHÔNG áp dụng
          cho chúng (xem CLAUDE.md, gotcha styled-jsx): các luật dưới đây là bản <style> thường, tiền tố .document-publications-overview. */}
      <style>{`
        .document-publications-overview .dp-dissemination-link{font-size:13px;font-weight:600}
        .document-publications-overview .dp-row-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
        .document-publications-overview .dp-file-cell{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
        .document-publications-overview .dp-file-input{position:relative;overflow:hidden;display:inline-flex;align-items:center}
        .document-publications-overview .dp-file-input input[type="file"]{position:absolute;inset:0;width:100%;height:100%;min-height:0;opacity:0;cursor:pointer}
        .document-publications-overview .doc-file-icon{display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;padding:0;color:var(--muted)}
        .document-publications-overview .doc-file-icon.has-file{color:var(--brand);cursor:pointer}
        .document-publications-overview .dp-title-link{border:0;background:transparent;padding:0;margin:0;font:inherit;text-align:left;color:var(--brand);font-weight:700;cursor:pointer}
        .document-publications-overview .dp-title-link:hover{text-decoration:underline}
        .document-publications-overview .dp-folder.open{margin:8px 0!important;border:1px solid #bcd0ee!important;border-radius:14px;background:#f4f8fd;overflow:hidden}
        .document-publications-overview .dp-folder.open>.dp-folder-head{background:var(--brand,#1D4ED8)!important;color:#fff!important;padding:12px 14px!important;border-radius:0}
        .document-publications-overview .dp-folder.open>.dp-folder-head .dp-folder-label,.document-publications-overview .dp-folder.open>.dp-folder-head .dp-folder-count,.document-publications-overview .dp-folder.open>.dp-folder-head svg{color:#fff!important;font-weight:700}
        .document-publications-overview .dp-folder.open .dp-doc-list{padding:10px 10px 12px 14px;border-left:4px solid #bcd0ee;margin-left:10px}
        .document-publications-overview .dp-doc-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:8px 0}
        .document-publications-overview .dp-doc{min-width:0;border:1px solid #e3eaf3;border-radius:12px;background:#fff;padding:12px 14px;transition:background .15s,border-color .15s}
        .document-publications-overview .dp-doc:hover{border-color:#c5d5ea}
        .document-publications-overview .dp-doc.open{background:#f7faff;border-color:#bcd0ee;box-shadow:inset 3px 0 0 var(--brand,#1D4ED8)}
        .document-publications-overview .dp-doc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
        .document-publications-overview .dp-doc-main{min-width:0;flex:1}
        .document-publications-overview .dp-doc-title{font-size:14.5px;font-weight:600;line-height:1.4;color:#1e293b;overflow-wrap:anywhere}
        .document-publications-overview .dp-doc-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:7px}
        .document-publications-overview .dp-doc-meta .chip{display:inline-flex;align-items:center;min-height:22px;padding:0 9px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:12px;font-weight:500;line-height:1;white-space:nowrap}
        .document-publications-overview .dp-doc-meta .code-pill{font-size:12px}
        .document-publications-overview .dp-doc-meta .status-badge{min-height:22px;padding:0 9px;font-size:12px;font-weight:600;margin:0}
        .document-publications-overview .dp-doc-meta .chip{font-weight:500}
        @media (max-width:480px){.document-publications-overview .dp-doc-title{font-size:14px}.document-publications-overview .dp-doc{padding:11px 12px}.document-publications-overview .dp-doc-head{gap:8px}}
        .document-publications-overview .dp-doc-toggle{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:28px;width:auto;padding:0 12px;border:1px solid #cfe0f7;border-radius:999px;background:#fff;color:var(--brand,#1D4ED8);font-weight:600;font-size:12px;cursor:pointer;white-space:nowrap}
        .document-publications-overview .dp-doc-toggle:hover{background:var(--brand-soft,#e8f1fb)}
        .document-publications-overview .dp-doc-detail{min-width:0;margin-top:12px;padding-top:12px;border-top:1px dashed #c9d6e8;display:grid;gap:12px}
        .document-publications-overview .dp-doc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px 20px}
        .document-publications-overview .dp-doc-field{min-width:0;font-size:13.5px;line-height:1.45}
        .document-publications-overview .dp-doc-label{display:block;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#7b8aa0;margin-bottom:3px}
        .document-publications-overview .dp-doc-more{display:flex;justify-content:center;align-items:center;gap:12px;padding:10px 0}
      `}</style>
      <style jsx>{`
        .document-publications-overview {
          display: grid;
          gap: 16px;
        }
        .dp-kpi-icon {
          display: none;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 9px;
          margin-bottom: 2px;
        }
        .dp-kpi-icon.info {
          background: var(--info-soft);
          color: var(--info);
        }
        .dp-kpi-icon.warning {
          background: var(--warning-soft);
          color: var(--warning);
        }
        .dp-kpi-icon.success {
          background: var(--success-soft);
          color: var(--success);
        }
        .dp-kpi-icon.danger {
          background: var(--danger-soft);
          color: var(--danger);
        }
        .dp-section-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 7px;
          background: var(--brand-soft);
          color: var(--brand);
          margin-right: 7px;
          vertical-align: -6px;
        }
        .dp-folder-label {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .dp-folder-icon {
          color: var(--brand);
          flex: 0 0 auto;
        }
        .dp-form {
          display: grid;
          gap: 8px;
          padding: 0 12px 12px;
        }
        .dp-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        @media (min-width: 761px) {
          .dp-form-direct {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            align-items: start;
          }
          .dp-form-direct .dp-form-row,
          .dp-request-form .dp-form-row {
            display: contents;
          }
          .dp-form-direct > [aria-label="Tên văn bản"] {
            grid-column: span 3;
          }
          .dp-form-direct > .alert,
          .dp-request-form > .alert {
            grid-column: 1 / -1;
          }
          .dp-form-direct > .button,
          .dp-request-form > .button {
            grid-column: -2 / -1;
            justify-self: end;
            width: auto;
            min-width: 180px;
          }
          .dp-request-form {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-auto-flow: row dense;
            align-items: start;
          }
          .dp-request-form > [aria-label="Tên văn bản"],
          .dp-request-form > .dp-target-picker,
          .dp-request-form > textarea {
            grid-column: 1 / -1;
          }
        }
        .dp-target-picker {
          position: relative;
        }
        .dp-target-menu {
          position: absolute;
          z-index: 20;
          top: calc(100% + 4px);
          left: 0;
          right: 0;
          max-height: 260px;
          overflow-y: auto;
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: 10px;
          box-shadow: var(--shadow);
          padding: 4px;
        }
        .dp-target-option {
          display: block;
          width: 100%;
          text-align: left;
          border: 0;
          background: transparent;
          padding: 8px 9px;
          border-radius: 7px;
          font-size: 13px;
          color: var(--text);
          cursor: pointer;
        }
        .dp-target-option:hover {
          background: var(--brand-soft);
        }
        .dp-target-empty {
          padding: 10px;
          font-size: 12px;
          color: var(--muted);
        }
        .dp-publish-form {
          display: grid;
          grid-template-columns: 1fr 160px 180px;
          gap: 6px;
          margin-top: 6px;
        }
        .dp-publish-actions {
          grid-column: 1 / -1;
          display: flex;
          gap: 8px;
        }
        .dp-edit-form {
          display: grid;
          gap: 8px;
          margin-top: 6px;
          max-width: 480px;
        }
        .dp-toolbar {
          display: flex;
          justify-content: flex-end;
        }
        .dp-actions {
          display: flex;
          align-items: flex-start;
          gap: 6px;
          flex-wrap: wrap;
        }
        .dp-dissemination-link {
          font-size: 13px;
          font-weight: 600;
        }
        .dp-row-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .dp-version-history {
          padding: 8px 2px;
        }
        .dp-version-history-table {
          width: 100%;
          border-collapse: collapse;
        }
        .dp-version-history-table th,
        .dp-version-history-table td {
          padding: 6px 10px;
          font-size: 12px;
          border-bottom: 1px solid var(--line);
          text-align: left;
        }
        .dp-version-history-table th {
          color: var(--muted);
          font-weight: 600;
        }
        .dp-stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          padding: 0 12px 12px;
        }
        .dp-stats-grid h3 {
          font-size: 13px;
          font-weight: 600;
          color: var(--muted);
          margin: 0 0 6px;
        }
        .dp-stats-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          gap: 2px;
        }
        .dp-stats-list li {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 4px 0;
          border-bottom: 1px solid var(--border);
          font-size: 13px;
        }
        .dp-stats-list li:last-child {
          border-bottom: none;
        }
        .dp-stats-empty {
          color: var(--muted);
          font-size: 13px;
        }
        .dp-folder {
          border-top: 1px solid var(--border);
        }
        .dp-folder:first-of-type {
          border-top: none;
        }
        .dp-folder-head {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          background: none;
          border: none;
          padding: 10px 12px;
          font-weight: 600;
          cursor: pointer;
          color: inherit;
        }
        .dp-folder-count {
          font-size: 12px;
          font-weight: 500;
          color: var(--muted);
        }
        .dp-file-cell {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .dp-file-input {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
        }
        .dp-file-input input[type="file"] {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          min-height: 0;
          opacity: 0;
          cursor: pointer;
        }
        /* Cùng khuôn mẫu .doc-file-icon đã dùng ở incoming-documents-client.tsx
           ("Đính kèm chỉ cần hiện icon - có tệp thì hiện nổi xanh, ko có thì
           chìm thôi, thu gọn cột") - áp dụng lại ở đây theo yêu cầu "làm tương
           tự như đính kèm công văn". */
        .doc-file-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 0;
          background: transparent;
          padding: 0;
          color: var(--muted);
        }
        .doc-file-icon.has-file {
          color: var(--brand);
          cursor: pointer;
        }
        .dp-title-link {
          border: 0;
          background: transparent;
          padding: 0;
          margin: 0;
          font: inherit;
          text-align: left;
          color: var(--brand);
          font-weight: 700;
          cursor: pointer;
        }
        .dp-title-link:hover {
          text-decoration: underline;
        }
        .dp-edit-file {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding: 8px 10px;
          border: 1px dashed var(--line);
          border-radius: 10px;
        }
        .dp-edit-file-name {
          font-size: 12px;
          color: var(--muted);
          overflow-wrap: anywhere;
        }
        @media (max-width: 760px) {
          .dp-form-row,
          .dp-publish-form,
          .dp-stats-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
