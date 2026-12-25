import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const panel = readFileSync("src/components/domain-workflow-panel.tsx", "utf8");
const route = readFileSync("src/app/api/incidents/[id]/workflow/route.ts", "utf8");
const migration = readFileSync("supabase/migrations/20261226090000_incident_close_counts_action_evidence_v1.sql", "utf8");
const client = readFileSync("src/components/incident-workflow-client.tsx", "utf8");

describe("Sự cố: minh chứng của việc khắc phục được tính", () => {
  it("trang sự cố cộng minh chứng của các việc khắc phục liên kết", () => {
    const incidentBlock = panel.slice(panel.indexOf('recordType === "INCIDENT"'), panel.indexOf('recordType === "CAPA"'));
    expect(incidentBlock).toContain('.in("record_id", actionRecordIds)');
    expect(incidentBlock).toContain("evidenceCount={(evidenceCount ?? 0) + (actionEvidenceCount ?? 0)}");
  });
  it("bước xác nhận đủ điều kiện đóng đếm cả minh chứng của việc khắc phục", () => {
    expect(route).toContain('.in("record_id", [recordId, ...ids])');
  });
  it("hàm đóng sự cố cũng đếm minh chứng của việc liên kết, giữ nguyên quyền", () => {
    expect(migration).toContain("rl.relation_type=''HAS_ACTION''");
    expect(migration).toContain("raise exception");
    expect(migration).toMatch(/revoke execute on function public\.qlcl_close_incident_v1\(uuid,uuid,text\) from public, anon, authenticated/);
  });
  it("báo rõ chỗ nộp khi còn thiếu minh chứng", () => {
    expect(client).toContain("Thiếu minh chứng: nộp ở việc khắc phục");
  });
});
