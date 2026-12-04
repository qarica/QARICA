import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith("route.ts") ? [p] : [];
  });
}

// Gửi JSON vào route upload từng làm request.formData() ném lỗi → 500. Mọi route phải bắt lỗi và trả 400.
describe("API upload: request.formData() không được ném lỗi thô", () => {
  it("mọi route đều có .catch sau request.formData()", () => {
    const bad = walk("src/app/api").filter((f) => /await request\.formData\(\);/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});
