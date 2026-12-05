import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { findProcedureChecklistPreset, PROCEDURE_ANSWER_OPTIONS } from "@/lib/procedure-checklist-presets";

// Tạo bảng kiểm "quy trình kỹ thuật" từ danh mục dựng sẵn (số hóa từ biểu mẫu nguồn). Chỉ tạo phiên bản
// DRAFT để khoa chuyên môn rà lại trước khi phát hành (phát hành vẫn qua quy trình/quyền checklists.manage). Idempotent theo (đơn vị quản lý, source_code).
export async function POST(request: Request) {
  const auth = await requireApiPermission("checklists.manage");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const preset = findProcedureChecklistPreset(String(body.preset_key || "").trim());
  if (!preset) return NextResponse.json({ error: "Không tìm thấy mẫu bảng kiểm quy trình kỹ thuật." }, { status: 400 });
  const ownerDepartmentId = String(body.owner_department_id || "").trim();
  if (!ownerDepartmentId) return NextResponse.json({ error: "Cần chọn khoa/phòng quản lý mẫu." }, { status: 400 });

  const admin = createAdminClient();
  const [{ data: caller }, { data: department }] = await Promise.all([
    admin.from("profiles").select("organization_id,is_active").eq("user_id", auth.user.id).maybeSingle(),
    admin.from("departments").select("id,organization_id,is_active").eq("id", ownerDepartmentId).maybeSingle(),
  ]);
  if (!caller?.organization_id || !caller.is_active) return NextResponse.json({ error: "Tài khoản không hợp lệ hoặc chưa gắn bệnh viện." }, { status: 403 });
  if (!department?.is_active || department.organization_id !== caller.organization_id) return NextResponse.json({ error: "Khoa/phòng quản lý mẫu không hợp lệ." }, { status: 400 });

  const { data: existing } = await admin
    .from("checklist_templates")
    .select("id,code,name")
    .eq("organization_id", caller.organization_id)
    .eq("owner_department_id", ownerDepartmentId)
    .eq("source_code", preset.sourceCode)
    .limit(1)
    .maybeSingle();
  if (existing) return NextResponse.json({ ok: true, existing: true, id: existing.id, code: existing.code, name: existing.name });

  const { data: generatedCode, error: codeError } = await admin.rpc("qlcl_next_master_code_v1", {
    p_org: caller.organization_id,
    p_kind: "CHECKLIST",
    p_work_year: new Date().getFullYear(),
  });
  if (codeError || !generatedCode) return NextResponse.json({ error: codeError?.message || "Không sinh được mã bảng kiểm." }, { status: 400 });

  const { data: template, error: templateError } = await admin.from("checklist_templates").insert({
    organization_id: caller.organization_id,
    code: generatedCode,
    source_code: preset.sourceCode,
    code_scheme_version: 2,
    name: preset.name,
    description: preset.description,
    owner_department_id: ownerDepartmentId,
    is_active: true,
    created_by: auth.user.id,
  }).select("id,code,name").single();
  if (templateError || !template) return NextResponse.json({ error: templateError?.message || "Không tạo được mẫu bảng kiểm." }, { status: 400 });

  const rollback = () => admin.from("checklist_templates").delete().eq("id", template.id);

  const { data: version, error: versionError } = await admin.from("checklist_versions").insert({
    checklist_template_id: template.id,
    version_no: 1,
    status: "DRAFT",
    scoring_method: "COMPLIANCE_PERCENTAGE",
  }).select("id,version_no,status").single();
  if (versionError || !version) {
    await rollback();
    return NextResponse.json({ error: versionError?.message || "Không tạo được phiên bản 1." }, { status: 400 });
  }

  const { data: sections, error: sectionError } = await admin.from("checklist_sections").insert(
    preset.sections.map((s, index) => ({ checklist_version_id: version.id, title: s.title, description: `Chuẩn: ${s.items.length} tiêu chí`, sequence_no: (index + 1) * 10 })),
  ).select("id,sequence_no").order("sequence_no", { ascending: true });
  if (sectionError || !sections || sections.length !== preset.sections.length) {
    await rollback();
    return NextResponse.json({ error: sectionError?.message || "Không tạo được nhóm mục." }, { status: 400 });
  }

  const itemRows = preset.sections.flatMap((s, sIndex) => s.items.map((content, iIndex) => ({
    checklist_version_id: version.id,
    section_id: sections[sIndex].id,
    code: `${s.code}.${iIndex + 1}`,
    content,
    answer_type: "SINGLE_CHOICE",
    is_required: true,
    allow_na: false,
    na_reason_required: false,
    is_critical: false,
    scoring_enabled: true,
    score_value: 1,
    weight: 1,
    finding_on_fail: false,
    evidence_required_on_fail: false,
    sequence_no: (iIndex + 1) * 10,
    metadata: { preset_key: preset.key, source_code: preset.sourceCode, answer_scale: "CO_KHONG_SAI" },
  })));
  const { data: insertedItems, error: itemError } = await admin.from("checklist_items").insert(itemRows).select("id");
  if (itemError || !insertedItems || insertedItems.length !== itemRows.length) {
    await rollback();
    return NextResponse.json({ error: itemError?.message || "Không tạo được tiêu chí." }, { status: 400 });
  }

  const optionRows = insertedItems.flatMap((item) => PROCEDURE_ANSWER_OPTIONS.map((option, index) => ({
    checklist_item_id: item.id,
    option_code: option.code,
    option_label: option.label,
    option_value: option.value,
    sort_order: index + 1,
  })));
  const { error: optionError } = await admin.from("checklist_item_options").insert(optionRows);
  if (optionError) {
    await rollback();
    return NextResponse.json({ error: optionError.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, existing: false, id: template.id, code: template.code, name: template.name, version_id: version.id, section_count: preset.sections.length, item_count: itemRows.length });
}
