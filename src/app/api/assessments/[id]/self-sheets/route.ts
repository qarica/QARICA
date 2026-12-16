import { readSheet } from "read-excel-file/node";
import writeXlsxFile from "write-excel-file/node";
import { NextResponse } from "next/server";
import { buildSelfSheet, MAX_SELF_ROWS, parseSelfSheet, selfSheetFileName, type SelfKind, type SelfSheetItem } from "@/lib/department-self-sheet";
import { XLSX_MIME } from "@/lib/xlsx-rows";
import { rpcErrorMessage } from "@/lib/rpc-compat";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const IMPORT_RPC = "qlcl_import_department_self_assessment_v1";
const LV_TEXT: Record<string, string> = { PASS: "Đạt", FAIL: "Không đạt", NA: "Không áp dụng" };

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error?: any }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message || "read failed");
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

// Phần việc của một khoa/phòng (chủ trì) trong đợt: đọc qua client của người dùng nên vẫn theo RLS.
async function loadDepartmentItems(supabase: Awaited<ReturnType<typeof createClient>>, recordId: string, departmentId: string) {
  const [{ data: record }, { data: round }, { data: dept }] = await Promise.all([
    supabase.from("records").select("id,record_code,title,lifecycle_status").eq("id", recordId).eq("record_type", "ASSESSMENT").maybeSingle(),
    supabase.from("assessment_rounds").select("id,criteria_version_id,workflow_status").eq("record_id", recordId).maybeSingle(),
    supabase.from("departments").select("id,code,name").eq("id", departmentId).maybeSingle(),
  ]);
  if (!record || !round) return { error: "Không tìm thấy đợt đánh giá.", status: 404 } as const;
  if (!dept) return { error: "Không tìm thấy khoa/phòng.", status: 404 } as const;
  const { data: setInfo } = await supabase.from("criteria_set_versions").select("criteria_sets(code,scoring_model)").eq("id", (round as any).criteria_version_id).maybeSingle();
  const set = (setInfo as any)?.criteria_sets ?? {};
  const model = String(set.scoring_model || "SCORE");

  const scope = await readAll<any>((f, t) => supabase.from("assessment_round_criteria")
    .select("criteria_item_id,criterion_id,applicability_status,lead_department_id,support_department_ids")
    .eq("assessment_round_id", round.id).eq("lead_department_id", departmentId).order("criteria_item_id").range(f, t));
  const applicable = scope.filter((s) => String(s.applicability_status || "APPLICABLE") === "APPLICABLE");
  const ids = applicable.map((s) => s.criteria_item_id || s.criterion_id).filter(Boolean) as string[];
  const items: any[] = [];
  const saved: any[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const [{ data: it }, { data: sv }] = await Promise.all([
      supabase.from("criteria_items").select("id,code,title,sequence_no,item_type,max_score,maturity_level,standard_code,standard_name,evidence_hint").in("id", part),
      supabase.from("criterion_assessments").select("criteria_item_id,score,result,leveled_result,sample_total,sample_pass,note,self_note,self_evidence_url").eq("assessment_round_id", round.id).in("criteria_item_id", part),
    ]);
    items.push(...(it ?? []));
    saved.push(...(sv ?? []));
  }
  const supportIds = Array.from(new Set(applicable.flatMap((s) => (Array.isArray(s.support_department_ids) ? s.support_department_ids : []))));
  const { data: supDepts } = supportIds.length ? await supabase.from("departments").select("id,name").in("id", supportIds) : { data: [] as any[] };
  const dname = new Map((supDepts ?? []).map((d: any) => [d.id, d.name]));
  const scopeById = new Map(applicable.map((s) => [s.criteria_item_id || s.criterion_id, s]));
  const savedById = new Map(saved.map((s) => [s.criteria_item_id, s]));

  const list: SelfSheetItem[] = items
    .sort((a, b) => (a.sequence_no ?? 0) - (b.sequence_no ?? 0) || String(a.code).localeCompare(String(b.code), "vi", { numeric: true }))
    .map((c) => {
      const kind: SelfKind = model === "LEVELED_PASS_FAIL" || c.item_type === "SUBITEM" || c.maturity_level != null ? "LEVELED" : "SCORE";
      const s = savedById.get(c.id) ?? {};
      const sc = scopeById.get(c.id) ?? {};
      const current = kind === "LEVELED" ? (s.leveled_result ? LV_TEXT[s.leveled_result] ?? "" : "") : s.score != null ? String(Number(s.score)) : "";
      return {
        itemId: c.id, code: String(c.code || ""), standard: [c.standard_code, c.standard_name].filter(Boolean).join(" - "), level: c.maturity_level ?? null,
        title: String(c.title || ""), evidenceHint: String(c.evidence_hint || ""), kind, maxScore: c.max_score == null ? null : Number(c.max_score),
        support: (Array.isArray(sc.support_department_ids) ? sc.support_department_ids : []).map((d: string) => dname.get(d)).filter(Boolean).join("; "),
        current, sampleTotal: s.sample_total ?? null, samplePass: s.sample_pass ?? null, note: String(s.self_note ?? s.note ?? ""), evidenceUrl: String(s.self_evidence_url ?? ""),
      };
    })
    .filter((x) => x.code);
  return { record, round, dept, set, list } as const;
}

async function auth() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { response: NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 }) } as const;
  const [{ data: manage }, { data: review }] = await Promise.all([
    supabase.rpc("has_permission", { p_permission_code: "criteria.manage" }),
    supabase.rpc("has_permission", { p_permission_code: "criteria.review" }),
  ]);
  return { supabase, userId: data.user.id, manage: !!manage, review: !!review } as const;
}

// GET ?department=<id>: tải phiếu tự chấm của một khoa/phòng (chỉ tiêu chí khoa đó chủ trì, đang áp dụng trong đợt).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await auth();
  if ("response" in ctx) return ctx.response;
  if (!ctx.manage && !ctx.review) return NextResponse.json({ error: "Bạn chưa có quyền xuất phiếu tự chấm." }, { status: 403 });
  const { id: recordId } = await params;
  const departmentId = new URL(request.url).searchParams.get("department") || "";
  if (!UUID_RE.test(departmentId)) return NextResponse.json({ error: "Chưa chọn khoa/phòng." }, { status: 400 });
  let data;
  try { data = await loadDepartmentItems(ctx.supabase, recordId, departmentId); } catch { return NextResponse.json({ error: "Không đọc được dữ liệu đợt đánh giá." }, { status: 500 }); }
  if ("error" in data) return NextResponse.json({ error: data.error }, { status: data.status });
  const sheet = buildSelfSheet({ recordCode: String(data.record.record_code || ""), recordTitle: String(data.record.title || ""), departmentCode: String(data.dept.code || data.dept.id), departmentName: String(data.dept.name || ""), setCode: String(data.set.code || "") }, data.list);
  const buffer = await writeXlsxFile([sheet as any]).toBuffer();
  const name = selfSheetFileName(String(data.record.record_code || ""), String(data.dept.code || ""));
  return new Response(new Uint8Array(buffer), { headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}

// POST (multipart: file, department_id, mode=preview|commit): QLCL nhập phiếu khoa gửi về.
// preview chỉ kiểm tra; commit ghi cả phiếu trong một giao dịch (còn dòng lỗi thì không ghi gì).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await auth();
  if ("response" in ctx) return ctx.response;
  if (!ctx.manage) return NextResponse.json({ error: "Chỉ người quản lý đánh giá tiêu chí mới được nhập phiếu của khoa." }, { status: 403 });
  const { id: recordId } = await params;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const departmentId = String(form?.get("department_id") || "");
  const mode = String(form?.get("mode") || "preview");
  if (!UUID_RE.test(departmentId)) return NextResponse.json({ error: "Chưa chọn khoa/phòng." }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "Vui lòng chọn file phiếu (.xlsx)." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File trống hoặc quá 5 MB." }, { status: 400 });
  if (!/\.xlsx$/i.test(file.name)) return NextResponse.json({ error: "Phiếu phải là file Excel .xlsx (dùng phiếu xuất từ QARICA)." }, { status: 400 });

  let sheet: unknown[][];
  try {
    sheet = (await readSheet(Buffer.from(await file.arrayBuffer()))) as unknown[][];
  } catch {
    return NextResponse.json({ error: "Không đọc được file. Hãy dùng phiếu .xlsx xuất từ QARICA." }, { status: 400 });
  }
  if (sheet.length > MAX_SELF_ROWS + 10) return NextResponse.json({ error: "Phiếu quá lớn." }, { status: 400 });

  let data;
  try { data = await loadDepartmentItems(ctx.supabase, recordId, departmentId); } catch { return NextResponse.json({ error: "Không đọc được dữ liệu đợt đánh giá." }, { status: 500 }); }
  if ("error" in data) return NextResponse.json({ error: data.error }, { status: data.status });
  if (String((data.round as any).workflow_status) !== "IN_PROGRESS") return NextResponse.json({ error: "Chỉ nhập phiếu khi đợt đang ở giai đoạn tự đánh giá." }, { status: 409 });

  const items = new Map(data.list.map((x) => [x.code, { itemId: x.itemId, kind: x.kind, maxScore: x.maxScore }]));
  const parsed = parseSelfSheet(sheet, { recordCode: String(data.record.record_code || ""), departmentCode: String(data.dept.code || data.dept.id) }, items);
  if (parsed.metaError) return NextResponse.json({ error: parsed.metaError }, { status: 400 });
  if (parsed.missing.length) return NextResponse.json({ error: `Không thấy cột: ${parsed.missing.join(", ")}. Hãy dùng phiếu xuất từ QARICA.` }, { status: 400 });

  const valid = parsed.rows.filter((r) => r.value);
  const invalid = parsed.rows.filter((r) => !r.value);
  const summary = { total: data.list.length, filled: valid.length, invalid: invalid.length, blank: parsed.blank };
  const rows = parsed.rows.filter((r) => r.errors.length).map((r) => ({ rowNumber: r.rowNumber, code: r.code, errors: r.errors }));
  if (mode !== "commit") return NextResponse.json({ ok: true, mode: "preview", department: data.dept.name, summary, rows });
  if (invalid.length) return NextResponse.json({ error: `Phiếu còn ${invalid.length} dòng lỗi. Sửa file rồi nhập lại; chưa có dòng nào được ghi.`, summary, rows }, { status: 400 });
  if (!valid.length) return NextResponse.json({ error: "Phiếu chưa có kết quả tự chấm nào.", summary, rows }, { status: 400 });

  const admin: any = createAdminClient();
  const { data: tx, error } = await admin.rpc(IMPORT_RPC, {
    p_actor_user_id: ctx.userId,
    p_assessment_record_id: recordId,
    p_department_id: departmentId,
    p_rows: valid.map((r) => ({ item_id: r.value!.itemId, leveled: r.value!.leveled, score: r.value!.score, result: r.value!.result, norm: r.value!.norm, sample_total: r.value!.sampleTotal, sample_pass: r.value!.samplePass, note: r.value!.note, evidence_url: r.value!.evidenceUrl })),
    p_file_name: file.name,
  });
  if (error) return NextResponse.json({ error: rpcErrorMessage(error, "Không nhập được phiếu của khoa."), summary, rows }, { status: 409 });
  return NextResponse.json({ ok: true, mode: "commit", imported: Number(tx?.imported_count ?? valid.length), department: data.dept.name, summary, rows: [] });
}
