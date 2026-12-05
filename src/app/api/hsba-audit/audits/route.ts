import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { normalizeInternalAuditType } from "@/lib/internal-audit-types";
import { createAdminClient } from "@/lib/supabase/admin";

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayHcm() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export async function GET(request: Request) {
  const auth = await requireApiPermission("hsba_audit.view");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period");
  const auditType = normalizeInternalAuditType(searchParams.get("audit_type"));

  let query = admin
    .from("hsba_audits")
    .select("id,department_id,record_reference,period,discharge_date,audited_by,audited_at,overall_result,status,audit_type,checklist_version_id")
    .eq("organization_id", organizationId)
    .eq("audit_type", auditType)
    .order("audited_at", { ascending: false })
    .limit(200);
  if (period && PERIOD_RE.test(period)) query = query.eq("period", period);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, audits: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission("hsba_audit.manage");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const body = await request.json().catch(() => ({}));
  const departmentId = String(body.department_id || "").trim();
  const recordReference = String(body.record_reference || "").trim();
  const auditType = normalizeInternalAuditType(body.audit_type);
  const checklistVersionId = String(body.checklist_version_id || "").trim();
  const results: Array<{ checklist_item_id?: string; result?: string; note?: string }> = Array.isArray(body.results) ? body.results : [];
  const dischargeDateRaw = String(body.discharge_date || "").trim();

  if (!departmentId) return NextResponse.json({ error: "Chưa chọn khoa/phòng." }, { status: 400 });
  if (!recordReference) return NextResponse.json({ error: "Chưa nhập mã/số hồ sơ." }, { status: 400 });
  if (!checklistVersionId) return NextResponse.json({ error: "Chưa chọn mẫu bảng kiểm." }, { status: 400 });

  // HSBA: báo cáo tháng phải tính theo tháng hồ sơ RA VIỆN, không phải tháng
  // thực hiện audit (audit thường làm sau khi bệnh nhân đã ra viện, có thể
  // rơi sang tháng sau) - period luôn được suy ra từ discharge_date phía
  // server, không nhận period do client tự gửi, để tránh 2 nguồn sự thật
  // lệch nhau cho cùng một "hồ sơ thuộc tháng nào". Phác đồ điều trị/QTKT
  // nội trú không gắn với ngày ra viện nên vẫn dùng period do client chọn.
  let period: string;
  let dischargeDate: string | null = null;
  if (auditType === "HSBA") {
    if (!DATE_RE.test(dischargeDateRaw) || Number.isNaN(Date.parse(dischargeDateRaw))) {
      return NextResponse.json({ error: "Chưa nhập ngày ra viện hợp lệ." }, { status: 400 });
    }
    if (dischargeDateRaw > todayHcm()) {
      return NextResponse.json({ error: "Ngày ra viện không được ở tương lai." }, { status: 400 });
    }
    dischargeDate = dischargeDateRaw;
    period = dischargeDateRaw.slice(0, 7);
  } else {
    period = String(body.period || "").trim();
    if (!PERIOD_RE.test(period)) return NextResponse.json({ error: "Kỳ báo cáo không hợp lệ (định dạng YYYY-MM)." }, { status: 400 });
  }
  if (!results.length) return NextResponse.json({ error: "Chưa chấm tiêu chí nào." }, { status: 400 });

  const { data: version } = await admin
    .from("hsba_checklist_versions")
    .select("id,status,hsba_checklist_templates!inner(id,organization_id,audit_type)")
    .eq("id", checklistVersionId)
    .maybeSingle();
  const versionTemplate = version ? (version as any).hsba_checklist_templates : null;
  if (!version || !versionTemplate || versionTemplate.organization_id !== organizationId || versionTemplate.audit_type !== auditType) {
    return NextResponse.json({ error: "Mẫu bảng kiểm không hợp lệ." }, { status: 400 });
  }
  if (version.status !== "PUBLISHED") return NextResponse.json({ error: "Chỉ được dùng phiên bản bảng kiểm đã phát hành." }, { status: 409 });

  const itemIds = results.map((r: any) => String(r.checklist_item_id || "")).filter(Boolean);
  const { data: items, error: itemsError } = await admin
    .from("hsba_checklist_items")
    .select("id,content,create_finding_on_partial")
    .eq("checklist_version_id", checklistVersionId)
    .in("id", itemIds);
  if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 400 });
  const itemContentById = new Map((items ?? []).map((i: any) => [i.id, i.content]));
  const partialFindingById = new Map((items ?? []).map((i: any) => [i.id, i.create_finding_on_partial === true]));

  // HSBA tiếp tục chỉ chấp nhận PASS/FAIL như cũ ("Bảng kiểm thường quy Hồ sơ
  // bệnh án chưa đụng") - Phác đồ điều trị và QTKT nội trú là kiểm bổ sung,
  // được chấm thêm PARTIAL (Đạt 1 phần)/NA (Không áp dụng), theo yêu cầu
  // tường minh của người dùng. Cột result/overall_result đã được nới check
  // constraint tương ứng (xem migration 20261027_hsba_audit_partial_na_result_v1.sql).
  const EXTRA_RESULTS = new Set(["PASS", "FAIL", "PARTIAL", "NA"]);
  const normalizedResults = results
    .filter((r: any) => itemContentById.has(r.checklist_item_id))
    .map((r: any) => ({
      checklist_item_id: r.checklist_item_id,
      result: EXTRA_RESULTS.has(r.result) ? r.result : "PASS",
      note: r.note ? String(r.note).trim() || null : null,
    }));
  if (!normalizedResults.length) return NextResponse.json({ error: "Không có tiêu chí hợp lệ để lưu." }, { status: 400 });

  // Tổng hợp: FAIL nếu có bất kỳ tiêu chí FAIL, PARTIAL nếu không có FAIL
  // nhưng có tiêu chí PARTIAL, còn lại PASS - HSBA không bao giờ tạo ra
  // PARTIAL nên công thức này cho HSBA kết quả y hệt trước đây.
  const overallResult = normalizedResults.some((r) => r.result === "FAIL") ? "FAIL" : normalizedResults.some((r) => r.result === "PARTIAL") ? "PARTIAL" : "PASS";

  const { data: audit, error: auditError } = await admin
    .from("hsba_audits")
    .insert({
      organization_id: organizationId,
      department_id: departmentId,
      record_reference: recordReference,
      period,
      discharge_date: dischargeDate,
      audited_by: auth.user.id,
      overall_result: overallResult,
      status: "OPEN",
      audit_type: auditType,
      checklist_version_id: checklistVersionId,
    })
    .select("id,department_id,record_reference,period,discharge_date,audited_by,audited_at,overall_result,status,audit_type,checklist_version_id")
    .single();
  if (auditError) return NextResponse.json({ error: auditError.message }, { status: 400 });

  const { data: itemResults, error: itemResultsError } = await admin
    .from("hsba_audit_item_results")
    .insert(normalizedResults.map((r) => ({ audit_id: audit.id, ...r })))
    .select("id,checklist_item_id,result,note");
  if (itemResultsError) return NextResponse.json({ error: itemResultsError.message }, { status: 400 });

  // Explicit business rule: chỉ bảng kiểm HSBA mới trả lỗi về khoa xử lý.
  // Phác đồ điều trị và QTKT nội trú là kiểm bổ sung không bắt buộc, không
  // tạo "lỗi" gửi khoa - kết quả Không đạt của 2 loại này chỉ nằm trong
  // hsba_audit_item_results để tính vào báo cáo tháng, không có vòng đời
  // finding/SEND nào cả.
  const failedResults = (itemResults ?? []).filter((r: any) => r.result === "FAIL");
  const findingCandidates = (itemResults ?? []).filter((r: any) =>
    r.result === "FAIL" || (r.result === "PARTIAL" && partialFindingById.get(r.checklist_item_id) === true)
  );
  // Gộp lỗi lặp: cùng khoa + cùng tiêu chí mà đang có lỗi chưa xử lý xong thì không tạo lỗi trùng,
  // chỉ tăng số lần lặp của lỗi đang mở (lỗi vẫn theo dõi một chỗ, khoa không nhận nhiều thông báo trùng).
  let findingsCreated = 0;
  let findingsMerged = 0;
  if (auditType === "HSBA" && findingCandidates.length) {
    const candidateItemIds = findingCandidates.map((r: any) => r.checklist_item_id);
    const { data: openFindings, error: openError } = await admin
      .from("hsba_audit_findings")
      .select("id,recurrence_count,hsba_audit_item_results!inner(checklist_item_id)")
      .eq("organization_id", organizationId)
      .eq("department_id", departmentId)
      .eq("audit_type", auditType)
      .neq("status", "RESOLVED")
      .in("hsba_audit_item_results.checklist_item_id", candidateItemIds);
    if (openError) return NextResponse.json({ error: openError.message }, { status: 400 });
    const openByItem = new Map<string, { id: string; recurrence_count: number }>();
    for (const f of (openFindings ?? []) as any[]) {
      const itemId = f.hsba_audit_item_results?.checklist_item_id;
      if (itemId && !openByItem.has(itemId)) openByItem.set(itemId, { id: f.id, recurrence_count: f.recurrence_count || 1 });
    }
    const fresh: any[] = [];
    for (const r of findingCandidates as any[]) {
      const existing = openByItem.get(r.checklist_item_id);
      if (existing) {
        const { error: mergeError } = await admin
          .from("hsba_audit_findings")
          .update({ recurrence_count: existing.recurrence_count + 1, last_recurred_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (mergeError) return NextResponse.json({ error: mergeError.message }, { status: 400 });
        existing.recurrence_count += 1;
        findingsMerged += 1;
      } else {
        fresh.push(r);
      }
    }
    if (fresh.length) {
      const findingsPayload = fresh.map((r: any) => ({
        organization_id: organizationId,
        audit_id: audit.id,
        item_result_id: r.id,
        department_id: departmentId,
        description: `${itemContentById.get(r.checklist_item_id) || "Tiêu chí"}${r.note ? ` - ${r.note}` : ""}`,
        status: "OPEN",
        audit_type: auditType,
      }));
      const { error: findingsError } = await admin.from("hsba_audit_findings").insert(findingsPayload);
      if (findingsError) return NextResponse.json({ error: findingsError.message }, { status: 400 });
      findingsCreated = fresh.length;
    }
  }

  const { error: auditLogError } = await admin.from("audit_logs").insert({
    actor_user_id: auth.user.id,
    table_name: "hsba_audits",
    row_id: audit.id,
    action_type: "HSBA_AUDIT_CREATE",
    new_value: { audit_type: auditType, department_id: departmentId, record_reference: recordReference, period, discharge_date: dischargeDate, overall_result: overallResult, item_count: normalizedResults.length, failed_count: failedResults.length, findings_created: findingsCreated, findings_merged: findingsMerged },
    request_meta: { source: "qlcl-ui" },
  });
  if (auditLogError) return NextResponse.json({ error: `Đã lưu nhưng không ghi được audit trail: ${auditLogError.message}` }, { status: 500 });

  return NextResponse.json({ ok: true, audit, results: itemResults, failed_count: failedResults.length, findings_created: findingsCreated, findings_merged: findingsMerged });
}
