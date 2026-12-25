import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const panel = readFileSync("src/components/domain-workflow-panel.tsx", "utf8");
const migration = readFileSync("supabase/migrations/20261225150000_capa_effectiveness_counts_action_evidence_v1.sql", "utf8");
const client = readFileSync("src/components/capa-workflow-client.tsx", "utf8");

describe("CAPA: minh chứng của việc khắc phục được tính", () => {
  it("trang CAPA cộng minh chứng của các việc khắc phục/phòng ngừa liên kết", () => {
    expect(panel).toContain("evidenceCount={(evidenceCount ?? 0) + (actionEvidenceCount ?? 0)}");
    expect(panel).toContain('.in("record_id", actionRecordIds)');
  });
  it("hàm chuyển đánh giá hiệu lực cũng đếm minh chứng của việc liên kết", () => {
    expect(migration).toContain("join public.actions a on a.id=cal.action_id");
    expect(migration).toContain("where cal.capa_id=v_capa.id");
    expect(migration).toContain("raise exception");
    expect(migration).toMatch(/revoke all on function public\.qlcl_request_capa_effectiveness_v1\(uuid,uuid\)\s+from public,anon,authenticated/);
  });
  it("báo rõ chỗ nộp khi còn thiếu minh chứng", () => {
    expect(client).toContain("Thiếu minh chứng: nộp ở việc khắc phục");
  });
});
