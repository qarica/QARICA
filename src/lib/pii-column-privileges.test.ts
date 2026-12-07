import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");
const sql = read("supabase/migrations/20261207000003_pii_column_privileges_v1.sql");
// Phần danh sách cột được cấp lại cho authenticated (không được chứa cột cá nhân).
const granted = sql.split("grant select").slice(1).join(" ");

describe("bảo vệ cột dữ liệu cá nhân", () => {
  it("thu hồi quyền đọc toàn bảng và chỉ cấp lại cột không cá nhân", () => {
    for (const t of ["incident_reports", "infection_control_cases", "practitioner_credentials"]) {
      expect(sql).toContain(`revoke select on public.${t} from authenticated, anon;`);
    }
    for (const col of ["patient_name", "patient_code", "patient_date_of_birth", "patient_sex", "reporter_phone", "reporter_email", "reporter_name_snapshot", "national_id", "date_of_birth", "phone", "email"]) {
      expect(granted).not.toMatch(new RegExp(`\\b${col}\\b`));
    }
  });
  it("các màn đọc cột cá nhân dùng máy chủ (service role) sau khi đã kiểm quyền, không dùng phiên người dùng", () => {
    for (const [file, table] of [
      ["src/app/(app)/incidents/[id]/print/page.tsx", "incident_reports"],
      ["src/app/(app)/incidents/page.tsx", "incident_reports"],
      ["src/app/(app)/infection-control/page.tsx", "infection_control_cases"],
      ["src/app/(app)/practitioner-credentials/page.tsx", "practitioner_credentials"],
    ]) {
      const src = read(file);
      expect(src).toContain(`createAdminClient().from("${table}")`);
      expect(src).not.toContain(`supabase.from("${table}")`);
    }
  });
});
