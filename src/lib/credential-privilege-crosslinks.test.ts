import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(f, "utf8");

describe("Hồ sơ năng lực hành nghề ↔ Phân quyền bác sĩ có đường dẫn qua lại", () => {
  it("hồ sơ năng lực có nút tới kỹ thuật được cấp, chỉ hiện khi có quyền xem danh mục kỹ thuật", () => {
    const client = read("src/components/practitioner-credentials-client.tsx");
    expect(client).toContain("/technique-catalog/phan-quyen?credential=${c.id}");
    expect(client).toContain("canViewTechniques && <Link");
    const page = read("src/app/(app)/practitioner-credentials/page.tsx");
    expect(page).toContain('canViewTechniques={hasPermission(user, "technique_catalog.view")}');
    expect(page).toContain("initialSearch={initialSearch}");
  });

  it("trang phân quyền mở sẵn đúng người từ ?credential= và có nút về hồ sơ năng lực", () => {
    expect(read("src/app/(app)/technique-catalog/phan-quyen/page.tsx")).toContain("initialCredentialId={initialCredentialId}");
    const client = read("src/components/technique-catalog-client.tsx");
    expect(client).toContain("useState(initialCredentialId)");
    expect(client).toContain("/practitioner-credentials?q=${encodeURIComponent(cred.full_name)}");
  });
});
