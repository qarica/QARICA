import Link from "next/link";
import { AssessmentWorkspaceBar, assessmentAttentionRecordIds, EXTERNAL_PERMISSIONS, INSPECTION_PERMISSIONS } from "@/components/assessment-workspace-bar";
import { RegistryModulePage, type RegistryRecordFilter } from "@/components/registry-module-page";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { getWorkYear } from "@/lib/work-year";

// "Đánh giá ngoài" và "Tiếp đoàn" là hai giai đoạn của cùng một việc (đoàn bên ngoài kiểm tra bệnh viện):
// một tab duy nhất, chuyển giữa Kết quả đánh giá (EXTERNAL_ASSESSMENT) và Chuẩn bị tiếp đoàn (INSPECTION).
// Hai loại bản ghi, quy trình và trang chi tiết giữ nguyên; /inspections chuyển hướng về đây (?view=inspection).
export default async function ExternalAssessmentsPage({ searchParams }: { searchParams: Promise<{ view?: string; attention?: string }> }) {
  const year = await getWorkYear();
  const { user } = await requireUserContext();
  const { view, attention } = await searchParams;
  const canExternal = hasAnyPermission(user, EXTERNAL_PERMISSIONS);
  const canInspection = hasAnyPermission(user, INSPECTION_PERMISSIONS);
  const showInspection = canInspection && (view === "inspection" || !canExternal);

  const switcher = canExternal && canInspection ? (
    <div className="view-switch" role="tablist" aria-label="Chọn giai đoạn" style={{ display: "flex", gap: 8, margin: "8px 0" }}>
      <Link role="tab" aria-selected={!showInspection} className={`button ${showInspection ? "secondary" : ""}`} href="/external-assessments">Kết quả đánh giá ngoài</Link>
      <Link role="tab" aria-selected={showInspection} className={`button ${showInspection ? "" : "secondary"}`} href="/external-assessments?view=inspection">Chuẩn bị tiếp đoàn</Link>
    </div>
  ) : null;
  const topSlot = <><AssessmentWorkspaceBar active="external" year={year} />{switcher}</>;

  if (showInspection) {
    // Mục ở thanh Cần xử lý trỏ về đây (?attention=...): lọc đúng các hồ sơ đó, cùng điều kiện với thanh.
    const hit = await assessmentAttentionRecordIds("inspection", attention);
    const recordFilter: RegistryRecordFilter | undefined = hit ? { recordIds: hit.ids, label: hit.label, clearHref: "/external-assessments?view=inspection" } : undefined;
    return <RegistryModulePage config={{
      eyebrow: "ĐÁNH GIÁ & TIẾP ĐOÀN",
      icon: "clipboard-check",
      title: "Đoàn ngoài · Chuẩn bị tiếp đoàn",
      description: "Quản lý đợt kiểm tra ngoài, mốc chuẩn bị trước - sau đoàn và liên kết điểm chưa đạt phát sinh.",
      permissions: INSPECTION_PERMISSIONS,
      recordTypes: ["INSPECTION"],
      foundationNote: "Khung Inspection Mode đã được tạo để sau đó bổ sung countdown D-30, D-14, D-7, D-3, D-1, D và các việc sau đoàn mà không tách khỏi điểm chưa đạt/Action chung.",
    }} topSlot={topSlot} recordFilter={recordFilter} />;
  }
  return <RegistryModulePage config={{
    eyebrow: "ĐÁNH GIÁ & TIẾP ĐOÀN",
    title: "Đoàn ngoài · Kết quả đánh giá",
    description: "Theo dõi kết quả đoàn ngoài, điểm số và chênh lệch so với tự đánh giá nội bộ để ưu tiên khắc phục.",
    permissions: ["criteria.view", "criteria.review", "criteria.manage"],
    recordTypes: ["EXTERNAL_ASSESSMENT"],
    icon: "search-check",
  }} topSlot={topSlot} />;
}
