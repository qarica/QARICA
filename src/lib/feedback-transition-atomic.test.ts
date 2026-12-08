import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Feedback workflow route", () => {
  it("uses atomic RPCs for transitions, điểm chưa đạt creation and close", () => {
    const source = readFileSync("src/app/api/feedback/[id]/workflow/route.ts", "utf8");
    expect(source).toContain('const TRANSITION_RPC = "qlcl_transition_feedback_v1"');
    expect(source).toContain('const CREATE_FINDING_RPC = "qlcl_create_feedback_finding_v1"');
    expect(source).toContain('const CLOSE_RPC = "qlcl_close_feedback_v1"');
    expect(source).toContain("admin.rpc(TRANSITION_RPC");
    expect(source).toContain("admin.rpc(CREATE_FINDING_RPC");
    expect(source).toContain("admin.rpc(CLOSE_RPC");
    expect(source).not.toContain('from("feedback_records").update');
    expect(source).not.toContain('from("audit_logs").insert');
    expect(source).not.toContain("updated_at: now");
  });

  it("chuyển phản ánh thành sự cố đi qua 1 RPC nguyên tử (tạo sự cố + nối record_links + audit), phản ánh gốc không bị đóng", () => {
    const source = readFileSync("src/app/api/feedback/[id]/workflow/route.ts", "utf8");
    expect(source).toContain('const CONVERT_RPC = "qlcl_convert_feedback_to_incident_v1"');
    expect(source).toContain("admin.rpc(CONVERT_RPC");
    expect(source).toContain('"incident.report"');
    expect(source).toContain('"incident.triage"');
    const sql = readFileSync("supabase/migrations/20261207000001_feedback_convert_to_incident_v1.sql", "utf8");
    expect(sql).toContain("'CONVERTED_TO_INCIDENT'");
    expect(sql).toContain("qlcl_create_domain_record_v1");
    expect(sql).not.toMatch(/update public\.feedback_records/);
    expect(sql).toContain("grant execute on function public.qlcl_convert_feedback_to_incident_v1(uuid,uuid,text,uuid) to service_role;");
  });
});
