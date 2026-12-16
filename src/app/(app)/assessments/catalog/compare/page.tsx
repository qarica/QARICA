import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { CriteriaVersionCompareClient } from "@/components/criteria-version-compare-client";
import { COMPARE_SETS } from "@/lib/criteria-version-compare";
import { loadVersionComparison } from "@/lib/criteria-version-compare-load";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// So sánh 3 phiên bản: Bộ 83 tiêu chí → Bộ 2.0 (2026) → TCCS 01:2026/BYT. Chỉ đọc, không ảnh hưởng đợt đánh giá hay điểm.
export default async function CriteriaVersionComparePage() {
  const { user } = await requireUserContext();
  if (!hasAnyPermission(user, ["criteria.view", "criteria.manage"])) redirect("/dashboard?forbidden=1");
  const supabase = await createClient();
  const data = await loadVersionComparison(supabase);
  return <div className="page-stack" style={{ maxWidth: 1380, margin: "0 auto" }}>
    <PageHeader title="So sánh phiên bản bộ tiêu chí" description="Bộ 83 tiêu chí → Bộ 2.0 (2026) → TCCS 01:2026/BYT: tiêu chí nào giữ nguyên, đổi tên, bỏ, tách, gộp hay mới hoàn toàn. Bấm một dòng để xem nội dung đặt cạnh nhau." actions={<Link className="button secondary" href="/assessments/catalog">← Bộ tiêu chí</Link>} icon="list-tree" />
    {data.error ? <div className="alert error">Không tải được dữ liệu so sánh: {data.error}</div> : null}
    {data.missing.length ? <div className="alert warning">Chưa có bản đã phát hành của bộ: {data.missing.join(", ")}. Cần đủ {Object.values(COMPARE_SETS).join(", ")} để so sánh.</div> : null}
    {!data.error && !data.missing.length ? <>
      <p className="muted" style={{ margin: 0, fontSize: 12 }}>Bước 83 → 2.0 ghép theo mã giống nhau. Bước sang TCCS theo bảng đối chiếu tiêu chí (cập nhật theo file đối chiếu 2026). Một tiêu chí có thể mang nhiều nhãn.</p>
      <CriteriaVersionCompareClient rows={data.rows} departments={data.departments} />
    </> : null}
  </div>;
}
