import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { RISK_LABEL } from "@/lib/leveled-ranking";

// Xuất kế hoạch cải tiến (CSV, UTF-8 BOM, mở được bằng Excel) từ các tiêu chí "Không đạt" của một đợt đánh giá.
// Chỉ đọc: dùng quyền xem tiêu chí; dữ liệu đi qua RLS của người dùng.
const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
const RISK_ORDER: Record<string, number> = { VERY_HIGH: 0, HIGH: 1, MEDIUM: 2, LOW: 3, VERY_LOW: 4 };

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await page(from, from + 999);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const perms = await Promise.all(["criteria.assess", "criteria.manage", "criteria.review"].map(p => supabase.rpc("has_permission", { p_permission_code: p })));
  if (!perms.some(r => r.data)) return NextResponse.json({ error: "Bạn chưa có quyền xem kết quả đánh giá." }, { status: 403 });

  const { id: recordId } = await params;
  const dueDate = new URL(request.url).searchParams.get("due") || "";
  const { data: round } = await supabase.from("assessment_rounds").select("id").eq("record_id", recordId).maybeSingle();
  if (!round) return NextResponse.json({ error: "Không tìm thấy đợt đánh giá." }, { status: 404 });

  const fails = await readAll<any>((from, to) => supabase.from("criterion_assessments")
    .select("criteria_item_id,note,risk_level,sample_total,sample_pass,leveled_result,result").eq("assessment_round_id", round.id)
    .or("leveled_result.eq.FAIL,result.eq.Không đạt").order("criteria_item_id").range(from, to));
  if (!fails.length) return new NextResponse("﻿Không có tiêu chí Không đạt.", { status: 200, headers: { "Content-Type": "text/csv; charset=utf-8" } });

  const ids = fails.map(f => f.criteria_item_id);
  const items: any[] = [];
  const scope: any[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const [{ data: it }, { data: sc }] = await Promise.all([
      supabase.from("criteria_items").select("id,code,title,standard_code,standard_name,maturity_level,group_name").in("id", part),
      supabase.from("assessment_round_criteria").select("criteria_item_id,lead_department_id,support_department_ids").eq("assessment_round_id", round.id).in("criteria_item_id", part),
    ]);
    items.push(...(it ?? [])); scope.push(...(sc ?? []));
  }
  const { data: depts } = await supabase.from("departments").select("id,name");
  const dname = new Map((depts ?? []).map((d: any) => [d.id, d.name]));
  const itemById = new Map(items.map(i => [i.id, i]));
  const scopeById = new Map(scope.map(s => [s.criteria_item_id, s]));

  const rows = fails.map(f => ({ f, i: itemById.get(f.criteria_item_id) ?? {}, s: scopeById.get(f.criteria_item_id) ?? {} }))
    .sort((a, b) => (RISK_ORDER[a.f.risk_level] ?? 9) - (RISK_ORDER[b.f.risk_level] ?? 9) || String(a.i.code).localeCompare(String(b.i.code), "vi", { numeric: true }));

  const head = ["STT", "Mã tiêu chí", "Tiêu chuẩn", "Mức", "Nội dung chưa đạt", "Kết quả mẫu (đạt/cỡ mẫu)", "Mức nguy cơ", "Khoa/phòng chủ trì", "Khoa/phòng phối hợp", "Nhận xét/nguyên nhân", "Biện pháp khắc phục", "Thời hạn hoàn thành"];
  const lines = [head.map(esc).join(",")];
  rows.forEach(({ f, i, s }, n) => {
    lines.push([
      n + 1, i.code, [i.standard_code, i.standard_name].filter(Boolean).join(" - "), i.maturity_level ?? "", i.title,
      f.sample_total != null ? `${f.sample_pass ?? 0}/${f.sample_total}` : "", f.risk_level ? (RISK_LABEL as any)[f.risk_level] ?? f.risk_level : "",
      dname.get(s.lead_department_id) ?? "", (s.support_department_ids ?? []).map((d: string) => dname.get(d)).filter(Boolean).join("; "),
      f.note ?? "", "", dueDate,
    ].map(esc).join(","));
  });
  return new NextResponse("﻿" + lines.join("\r\n"), { status: 200, headers: {
    "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ke-hoach-cai-tien-${recordId.slice(0, 8)}.csv"`, "Cache-Control": "no-store",
  } });
}
