import Link from "next/link";
import { InlineWorkflowButton } from "@/components/inline-workflow-button";
import { hasPermission } from "@/lib/auth";
import type { UserContext } from "@/lib/types";
import { routeForRecord } from "@/lib/record-route";
import { createClient } from "@/lib/supabase/server";

// "Việc chờ tôi quyết định" — màn điều hành hằng ngày của Giám đốc/CEO (khuôn Kho hóa chất: thao tác ngay trên dòng).
// Chỉ liệt kê việc mà CHÍNH người đang xem có quyền quyết (đúng quyền API kiểm tra): CAPA chờ duyệt (capa.manage),
// đề án chờ duyệt (projects.manage), đề xuất mua sắm cấp BGĐ (procurement.approve_bgd) / TGĐ (procurement.approve_tgd).
// Nút Duyệt/Từ chối gọi đúng API workflow sẵn có — kiểm tra 4 mắt, trạng thái hợp lệ vẫn ở API.
type InboxRow = { blockedReason?: string; key: string; kind: string; code: string; title: string; department: string; since: string | null; href: string; actions: { label: string; url: string; method: "POST" | "PATCH"; body: Record<string, unknown>; tone: "primary" | "danger"; confirm: string }[] };

const fmt = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");

export async function CeoDecisionInbox({ user }: { user: UserContext }) {
  const can = { capa: hasPermission(user, "capa.manage"), project: hasPermission(user, "projects.manage"), bgd: hasPermission(user, "procurement.approve_bgd"), tgd: hasPermission(user, "procurement.approve_tgd") };
  if (!can.capa && !can.project && !can.bgd && !can.tgd) return null;
  const supabase = await createClient();
  const [capaRes, projectRes, procRes, depRes] = await Promise.all([
    can.capa ? supabase.from("capas").select("record_id,workflow_status,lead_department_id,updated_at").eq("workflow_status", "PENDING_APPROVAL") : Promise.resolve({ data: [] as any[] }),
    can.project ? supabase.from("improvement_projects").select("record_id,workflow_status,updated_at").eq("workflow_status", "PENDING_APPROVAL") : Promise.resolve({ data: [] as any[] }),
    can.bgd || can.tgd ? supabase.from("procurement_requests").select("id,title,department_id,status,submitted_at,bgd_decided_at,bgd_decided_by").eq("organization_id", user.organizationId).in("status", [...(can.bgd ? ["SUBMITTED"] : []), ...(can.tgd ? ["BGD_APPROVED"] : [])]) : Promise.resolve({ data: [] as any[] }),
    supabase.from("departments").select("id,name,short_name"),
  ]);
  const recordIds = [...((capaRes.data ?? []) as any[]), ...((projectRes.data ?? []) as any[])].map((x) => x.record_id);
  const recRes = recordIds.length ? await supabase.from("records").select("id,record_code,title,lifecycle_status,owner_department_id,created_by").in("id", recordIds) : { data: [] as any[] };
  const rec = new Map(((recRes.data ?? []) as any[]).filter((r) => r.lifecycle_status === "ACTIVE").map((r) => [r.id, r]));
  const dep = new Map(((depRes.data ?? []) as any[]).map((d) => [d.id, d.short_name || d.name]));

  const rows: InboxRow[] = [];
  for (const c of (capaRes.data ?? []) as any[]) {
    const r: any = rec.get(c.record_id); if (!r) continue;
    const self = r.created_by === user.id;
    rows.push({ blockedReason: self ? "Anh/chị là người lập — cần người khác duyệt" : undefined, key: `capa-${c.record_id}`, kind: "CAPA", code: r.record_code, title: r.title, department: dep.get(c.lead_department_id || r.owner_department_id) || "—", since: c.updated_at, href: routeForRecord("CAPA", c.record_id),
      actions: self ? [] : [{ label: "Duyệt", url: `/api/capa/${c.record_id}/workflow`, method: "POST", body: { action: "APPROVE" }, tone: "primary", confirm: `Phê duyệt CAPA ${r.record_code}?` }] });
  }
  for (const p of (projectRes.data ?? []) as any[]) {
    const r: any = rec.get(p.record_id); if (!r) continue;
    rows.push({ key: `prj-${p.record_id}`, kind: "Đề án", code: r.record_code, title: r.title, department: dep.get(r.owner_department_id) || "—", since: p.updated_at, href: routeForRecord("IMPROVEMENT_PROJECT", p.record_id),
      actions: [{ label: "Duyệt", url: `/api/improvement/projects/${p.record_id}/workflow`, method: "POST", body: { action: "APPROVE" }, tone: "primary", confirm: "Phê duyệt đề án này?" }] });
  }
  for (const q of (procRes.data ?? []) as any[]) {
    const bgd = q.status === "SUBMITTED";
    const selfTgd = !bgd && q.bgd_decided_by === user.id;
    rows.push({ blockedReason: selfTgd ? "Anh/chị đã duyệt bước trước — cần thành viên BGĐ khác duyệt" : undefined, key: `proc-${q.id}`, kind: "Mua sắm · BGĐ", code: "", title: q.title, department: dep.get(q.department_id) || "—", since: bgd ? q.submitted_at : q.bgd_decided_at, href: `/procurement?filter=${bgd ? "bgd" : "tgd"}`,
      actions: selfTgd ? [] : [
        { label: "Duyệt", url: `/api/procurement/requests/${q.id}`, method: "PATCH", body: { action: bgd ? "BGD_APPROVE" : "TGD_APPROVE" }, tone: "primary", confirm: "Duyệt đề xuất này?" },
        { label: "Từ chối", url: `/api/procurement/requests/${q.id}`, method: "PATCH", body: { action: bgd ? "BGD_REJECT" : "TGD_REJECT" }, tone: "danger", confirm: "Từ chối đề xuất này?" },
      ] });
  }
  rows.sort((a, b) => String(a.since || "").localeCompare(String(b.since || "")));

  return <section className="panel ceo-inbox" id="viec-cho-quyet-dinh">
    <div className="ceo-inbox-head"><h2>Việc chờ anh/chị quyết định</h2><span className={`ceo-inbox-count ${rows.length ? "has" : ""}`}>{rows.length}</span></div>
    {rows.length ? <div className="table-wrap"><table>
      <thead><tr><th>Loại</th><th>Nội dung</th><th>Khoa/Phòng</th><th>Gửi từ</th><th>Quyết định</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.key}>
        <td><span className="ceo-inbox-kind">{r.kind}</span></td>
        <td>{r.code ? <span className="record-code-pill">{r.code}</span> : null} <Link className="record-title-link" href={r.href}>{r.title}</Link></td>
        <td>{r.department}</td>
        <td>{fmt(r.since)}</td>
        <td><div className="row-next-action">{r.actions.map((a) => <InlineWorkflowButton key={a.label} url={a.url} method={a.method} body={a.body} label={a.label} confirmText={a.confirm} tone={a.tone} note />)}{r.blockedReason ? <small className="muted">{r.blockedReason}</small> : null}<Link className="button small tertiary" href={r.href}>Xem</Link></div></td>
      </tr>)}</tbody>
    </table></div> : <div className="ceo-inbox-empty">Không có việc nào đang chờ anh/chị phê duyệt.</div>}
  </section>;
}
