import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

describe("chấm Đạt/Không đạt theo mức: UI ↔ API ↔ DB", () => {
  const api = read("src/app/api/assessments/[id]/criteria/route.ts");
  const ui = read("src/components/assessment-criteria-client.tsx");
  const loader = read("src/components/domain-workflow-panel.tsx");
  const rpc = read("supabase/migrations/20261209000005_leveled_criterion_assessment_v1.sql");
  const scope = read("supabase/migrations/20261209000006_leveled_round_scope_children_only_v1.sql");

  it("trường form → body → RPC → SELECT khớp nhau", () => {
    for (const f of ["leveled_result", "sample_total", "sample_pass", "risk_frequency", "risk_consequence"]) {
      expect(ui).toContain(f);
      expect(api).toContain(f);
      expect(rpc).toContain(f);
    }
    expect(loader).toContain("leveled_result,sample_total,sample_pass,risk_frequency,risk_consequence,risk_level");
  });
  it("RPC bọc hàm cũ nên giữ nguyên kiểm tra quyền/trạng thái, chỉ service_role gọi được", () => {
    expect(rpc).toContain("public.qlcl_save_criterion_assessment_v1(");
    expect(rpc).toMatch(/revoke all on function public\.qlcl_save_leveled_assessment_v1[^;]*from public, anon, authenticated/);
  });
  it("phạm vi đợt của bộ chấm theo mức loại tiêu chuẩn cha (trigger BEFORE INSERT)", () => {
    expect(scope).toMatch(/before insert on public\.assessment_round_criteria/);
    expect(scope).toContain("LEVELED_PASS_FAIL");
  });
  it("đọc đủ >1.000 dòng (phân trang) cho bộ tiêu chí lớn", () => {
    expect(loader).toContain("selectAllRows");
    expect(loader).toContain("selectAllIn");
  });
});

describe("xuất kế hoạch cải tiến + bộ KSNK/Lao", () => {
  const route = read("src/app/api/assessments/[id]/improvement-plan/route.ts");
  it("route chỉ đọc, kiểm tra quyền, lấy tiêu chí Không đạt kèm khoa/phòng + nguy cơ", () => {
    expect(route).toContain("has_permission");
    expect(route).not.toMatch(/\.(insert|update|delete|upsert)\(/);
    for (const f of ["leveled_result", "risk_level", "lead_department_id", "support_department_ids"]) expect(route).toContain(f);
  });
});

describe("trang chi tiết bộ tiêu chí: đọc đủ dòng + xem theo cấu trúc gốc", () => {
  const page = read("src/app/(app)/assessments/catalog/[id]/page.tsx");
  it("đọc theo trang 1.000 dòng và dùng bộ xem cấu trúc cho bộ có mức/tiêu chuẩn", () => {
    expect(page).toContain("fetchAllPages(");expect(page).toContain(".range(from,to)");
    expect(page).toContain("CriteriaStructuredViewer");
    for (const f of ["maturity_level", "assessment_method", "evidence_hint", "level_descriptions"]) expect(page).toContain(f);
  });
});

describe("phân công khoa/phòng theo đợt (bộ tiêu chí là mẫu)", () => {
  const mig = read("supabase/migrations/20261209000009_assessment_round_assign_departments_v1.sql");
  const route = read("src/app/api/assessments/[id]/assignments/route.ts");
  const ui = read("src/components/round-assignment-panel.tsx");
  const loader = read("src/components/domain-workflow-panel.tsx");
  it("RPC chỉ service_role, giới hạn trạng thái, bắt lý do khi đang chạy, ghi audit, kiểm tra khoa/phòng cùng tổ chức", () => {
    expect(mig).toMatch(/revoke all on function public\.qlcl_assign_round_departments_v1[^;]*from public, anon, authenticated/);
    expect(mig).toContain("('DRAFT','IN_PROGRESS')");
    expect(mig).toContain("cần ghi lý do");
    expect(mig).toContain("ASSESSMENT_ROUND_ASSIGN_DEPARTMENTS");
    expect(mig).toContain("không thuộc tổ chức");
    expect(mig).toContain("coalesce(ci.standard_code, ci.code)");
  });
  it("route cần criteria.manage; UI gửi đúng trường; loader gắn panel", () => {
    expect(route).toContain("criteria.manage");
    for (const f of ["key", "lead_department_id", "support_department_ids", "reason"]) { expect(route).toContain(f); expect(ui).toContain(f); }
    expect(loader).toContain("RoundAssignmentPanel");
    expect(loader).toContain("supportDepartmentIds");
  });
  it("người chỉ tự đánh giá chỉ thấy tiêu chí của khoa mình; quản lý/rà soát thấy hết", () => {
    expect(loader).toContain('const restricted = !canManage && !user.permissions.includes("criteria.review")');
    expect(loader).toContain("primary_department_id");
    expect(loader).toContain("c.leadDepartmentId === myDeptId");
    expect(loader).toContain('(c.supportDepartmentIds ?? []).includes(myDeptId)');
    expect(loader).toContain("criteria={visibleCriteria");
    expect(loader).not.toContain("criteria={criteria} />");
  });
  it("Bộ 2.0 chấm bậc thang 1–5: migration, phạm vi đợt, nhãn Mức 1, dashboard theo loại bộ", () => {
    const mig = read("supabase/migrations/20261209000010_criteria_ladder_scoring_v1.sql");
    expect(mig).toContain("'LADDER_1_5'");
    expect(mig).toContain("is_reference = false");
    expect(mig).toContain("s.scoring_model in ('LEVELED_PASS_FAIL','LADDER_1_5')");
    expect(read("src/lib/criteria-presets-meta.ts")).toContain('scoring_model: "LADDER_1_5", is_reference: false');
    expect(read("src/components/assessment-criteria-client.tsx")).toContain("Không có lỗi (Đạt)");
    expect(loader).toContain("ladder: roundModel === \"LADDER_1_5\"");
    expect(loader).toContain("<RoundDashboard model={roundModel}");
    expect(loader).toContain('roundModel !== "LEVELED_PASS_FAIL" ? null : <LeveledRankingPanel');
    expect(read("src/components/criteria-catalog-client.tsx")).toContain("Bậc thang 1–5");
  });
  it("dashboard đủ các phần như sheet Excel: tổng quan, xếp mức, danh mục tiêu chuẩn, ma trận nguy cơ, khoa/phòng", () => {
    const d = read("src/components/round-dashboard.tsx");
    for (const t of ["Tổng quan theo chương", "Xếp mức chất lượng", "Danh mục tiêu chuẩn", "Ma trận nguy cơ", "Tiến độ theo khoa/phòng chủ trì", "Phân bố mức theo chương", "Điểm theo chương/nhóm"]) expect(d).toContain(t);
    const page = read("src/app/(app)/assessments/catalog/[id]/page.tsx");
    expect(page).toContain("<SetOverview");
    expect(read("src/components/set-overview.tsx")).toContain("Khớp văn bản gốc");
  });
  it("khung bọc trang KHÔNG tạo containing block cho position:fixed (perspective/transform/filter làm modal Tạo/Thêm bị lệch và cụt nút Lưu)", () => {
    const css = read("src/app/globals.css");
    const m = css.match(/\.page-flip-stage\{[^}]*\}/);
    expect(m).not.toBeNull();
    for (const bad of ["perspective", "transform", "filter", "contain:", "will-change", "backdrop-filter"]) expect(m![0]).not.toContain(bad);
  });
  it("hiệu ứng bóc trang như giấy thật: nếp gấp + trục cuộn + mặt sau, không biến đổi nội dung thật, tôn trọng reduced-motion", () => {
    const t = read("src/components/page-turn.tsx");
    for (const c of ["page-flip-turn", "pf-rot", "pf-front", "pf-back", "pf-roll", "pf-shadow", "usePathname", "key={pathname}"]) expect(t).toContain(c);
    expect(read("src/app/(app)/template.tsx")).toContain("<PageTurn");
    const css = read("src/app/globals.css");
    expect(css).toContain("@property --pf");
    expect(css).toContain("@keyframes page-peel");
    expect(css).toContain("rotate(32deg)"); // nếp gấp chéo như bóc từ góc
    expect(css).toContain("prefers-reduced-motion:reduce){.page-flip-turn{display:none}");
    expect(css).toContain("pointer-events:none");
    expect(css).toContain(".operating-spec-card{content-visibility:auto");
  });
  it("tốc độ tải: phân trang song song, trình soạn thảo chỉ nhận dữ liệu khi mở", () => {
    const loader = read("src/components/domain-workflow-panel.tsx");
    expect(loader).toContain('from "@/lib/paging"');
    expect(loader).not.toContain("async function selectAllRows(");
    const page = read("src/app/(app)/assessments/catalog/[id]/page.tsx");
    expect(page).toContain("fetchAllPages(");
    expect(page).toContain('sp?.edit==="1"');
    expect(page).toContain("{editing?<CriteriaSetEditorClient");
    expect(page).not.toMatch(/for\(let from=0;;from\+=1000\)/);
  });
  it("lịch không hiện đợt/kế hoạch của hồ sơ đã hủy (nguồn sự thật: lifecycle_status của hồ sơ cha)", () => {
    const cal = read("src/app/(app)/calendar/page.tsx");
    expect(cal).toContain("isOperationallyHiddenStatus((record as any).lifecycle_status)");
  });
});
