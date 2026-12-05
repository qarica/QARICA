import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// styled-jsx chỉ scope cho phần tử JSX viết trực tiếp trong component chứa <style jsx>; class dùng bởi component con
// (HsbaRecordAuditClient) phải nằm trong CSS thường (umc-theme.css) - xem CLAUDE.md, mục Gotcha kỹ thuật.
describe("Kiểm hồ sơ: CSS của component con không nằm trong <style jsx> của trang cha", () => {
  const overview = readFileSync("src/components/hsba-audit-overview-client.tsx", "utf8");
  const theme = readFileSync("src/app/umc-theme.css", "utf8");
  it.each(["hsba-form-row", "hsba-save-row"])("%s nằm trong umc-theme.css, không còn trong style jsx của trang cha", (cls) => {
    expect(theme).toContain(`.workspace-app .${cls}{`);
    expect(overview).not.toContain(`.${cls} {`);
  });
});
