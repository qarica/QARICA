import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isIcdInEdition } from "./bhyt-icd10-vn";

/**
 * Bản sửa mã ICD trong bộ quy tắc chỉ định/chống chỉ định (bảng bhyt_review_rules) theo TT 06/2026/TT-BYT.
 * Kiểm: mọi mã cũ bị sửa đúng là không có trong danh mục 2026, mọi mã mới đều có trong danh mục 2026.
 */
const sql = readFileSync("supabase/migrations/20261230110000_bhyt_rule_icd_tt06_v1.sql", "utf8");
const body = sql.split("\nbegin;")[1] ?? "";

describe("migration ICD theo TT 06/2026", () => {
  const updates = [...body.matchAll(/set icd_prefix = '([^']+)'\s+where icd_prefix = '([^']+)'/g)].map((m) => ({ to: m[1], from: m[2] }));
  const deletes = [...body.matchAll(/delete from public\.bhyt_review_rules where icd_prefix (?:= '([^']+)'|in \(([^)]*)\))/g)].flatMap((m) => (m[1] ? [m[1]] : m[2].split(",").map((s) => s.trim().replace(/'/g, ""))));
  it("có đủ 10 lệnh sửa (15 mẫu cũ, 28 dòng) và 5 mã xoá", () => {
    expect(updates.length).toBe(10);
    expect(deletes.sort()).toEqual(["K58.9", "K70.5", "K70.6", "K70.7", "K70.8"]);
  });
  it("mã cũ không có trong TT 06, mã mới có trong TT 06", () => {
    for (const u of updates) {
      expect(isIcdInEdition(u.from, "2026"), u.from).toBe(false);
      expect(isIcdInEdition(u.to, "2026"), u.to).toBe(true);
    }
    for (const d of deletes) expect(isIcdInEdition(d, "2026"), d).toBe(false);
  });
  it("mỗi lệnh chỉ chạm dòng có đúng id và đúng mã cũ; có sao lưu trước khi sửa", () => {
    expect(body.indexOf("_icd_tt06_backup_20261230")).toBeLessThan(body.indexOf("update public.bhyt_review_rules"));
    for (const line of body.split("\n").filter((l) => /^(update|delete) public\.bhyt_review_rules/.test(l))) expect(line).toMatch(/where icd_prefix .* and id (=|in)/);
  });
});
