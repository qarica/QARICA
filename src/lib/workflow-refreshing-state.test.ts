import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const names = "external-assessment audit feedback fmea improvement-proposal finding incident improvement-project risk plan indicator safety-alert inspection".split(" ");

describe("Màn hình quy trình khóa nút trong lúc trang đang cập nhật", () => {
  for (const n of names) {
    it(n, () => {
      const s = readFileSync(`src/components/${n}-workflow-client.tsx`, "utf8");
      expect(s).toContain("useTransition");
      expect(s).not.toMatch(/(?<!startRefresh\(\(\) => )router\.refresh\(\)/);
      expect(s).not.toMatch(/disabled=\{busy(?!\|\|refreshing)[^A-Za-z]/);
    });
  }
});
