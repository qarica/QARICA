import { AutoSubmitForm } from "@/components/auto-submit-form";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { StaticDataTable } from "@/components/data-table-static";
import { requirePermission, requireUserContext } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { auditActionLabel, auditTableLabel } from "@/lib/audit-labels";
import { routeForRecord } from "@/lib/record-route";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

export default async function AdminAuditLogPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { user } = await requireUserContext();
  requirePermission(user, "system.manage");
  const query = await searchParams;
  const qRaw = String(query.q || "").trim();
  const q = qRaw.toLocaleLowerCase("vi");
  const supabase = await createClient();

  // Chỉ đọc audit_logs thật đã được các API route khác ghi trong nghiệp vụ hiện có
  // (record-lifecycle, plans, indicators, criteria, CAPA, ...). Trang này không tạo
  // thêm bản ghi audit nào và không đổi cách audit_logs được ghi ở nơi khác.
  //
  // Real finding: searching used to filter only the 300 most-recent rows
  // already fetched - a match older than that silently reported "chưa có"
  // even though it existed. actor/record names are resolved via a separate
  // join below, so they can't be pushed into this query directly; instead,
  // when actively searching, widen the window substantially (5000 instead of
  // 300) so a true miss and "just not loaded" are no longer indistinguishable.
  const { data: rows, error } = await supabase
    .from("audit_logs")
    .select("id,actor_user_id,record_id,table_name,row_id,action_type,reason,created_at")
    .order("created_at", { ascending: false })
    .limit(q ? 5000 : 300);

  const logs = (rows ?? []) as any[];
  const actorIds = Array.from(new Set(logs.map((r) => r.actor_user_id).filter(Boolean)));
  const recordIds = Array.from(new Set(logs.map((r) => r.record_id).filter(Boolean)));

  const [profilesRes, recordsRes] = await Promise.all([
    actorIds.length ? supabase.from("profiles").select("user_id,full_name,email").in("user_id", actorIds) : Promise.resolve({ data: [] as any[], error: null }),
    recordIds.length ? supabase.from("records").select("id,record_code,title,record_type").in("id", recordIds) : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  const actorMap = new Map(((profilesRes.data ?? []) as any[]).map((p) => [p.user_id, p.full_name || p.email || "-"]));
  const recordMap = new Map(((recordsRes.data ?? []) as any[]).map((r) => [r.id, r]));

  const enriched = logs.map((r) => {
    const record = r.record_id ? recordMap.get(r.record_id) : null;
    return {
      ...r,
      actorName: r.actor_user_id ? actorMap.get(r.actor_user_id) || "Hệ thống" : "Hệ thống",
      target: record ? `${record.record_code} · ${record.title}` : `${auditTableLabel(r.table_name)}${r.row_id ? ` #${String(r.row_id).slice(0, 8)}` : ""}`,
      targetHref: record ? routeForRecord(record.record_type, record.id) : null,
    };
  });

  const filtered = q
    ? enriched.filter((r) => `${r.actorName} ${r.action_type} ${r.target} ${r.reason || ""}`.toLocaleLowerCase("vi").includes(q))
    : enriched;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(query.page) || 1), totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function pageHref(n: number) {
    const params = new URLSearchParams();
    if (qRaw) params.set("q", qRaw);
    if (n > 1) params.set("page", String(n));
    const s = params.toString();
    return `/admin/audit-log${s ? `?${s}` : ""}`;
  }

  return <div className="page-stack" style={{ maxWidth: 1440, margin: "0 auto" }}>
    <PageHeader eyebrow="QUẢN TRỊ" title="Nhật ký hệ thống" description="Chỉ đọc audit_logs đã được các nghiệp vụ hiện có ghi lại; không tạo hoặc chỉnh sửa bản ghi audit ở đây." icon="file-text" />
    {error ? <div className="alert error">Không tải được nhật ký: {error.message}</div> : null}
    <section className="panel">
      <AutoSubmitForm className="toolbar"><div className="search-box"><input name="q" defaultValue={qRaw} placeholder="Tìm theo người thực hiện, hành động, hồ sơ liên quan, lý do..." /></div>{qRaw ? <Link className="button tertiary" href="/admin/audit-log">Xóa lọc</Link> : null}</AutoSubmitForm>
      <StaticDataTable
        rows={pageRows}
        rowKey={(r) => r.id}
        emptyText="Chưa có nhật ký hệ thống nào phù hợp."
        serverPage={{ page: currentPage, pageSize: PAGE_SIZE, total: filtered.length, hrefBuilder: pageHref }}
        paginationNote={`(tối đa ${q ? "5.000" : "300"} gần nhất)`}
        columns={[
          { key: "time", label: "Thời gian", kind: "code", render: (r) => formatDateTime(r.created_at) },
          { key: "actor", label: "Người thực hiện", render: (r) => r.actorName },
          { key: "action", label: "Hành động", render: (r) => <strong>{auditActionLabel(r.action_type)}</strong> },
          { key: "target", label: "Liên quan", kind: "title", render: (r) => (r.targetHref ? <Link className="table-link" href={r.targetHref}>{r.target}</Link> : r.target) },
          { key: "reason", label: "Lý do", render: (r) => r.reason || "-" },
        ]}
      />
    </section>
  </div>;
}
