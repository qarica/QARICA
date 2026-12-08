import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { AUTO_SOURCES, autoSourceByKey, sourceCompatible } from "./indicator-auto-sources";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("Chỉ số tự tính từ dữ liệu QARICA", () => {
  it("khóa nguồn không trùng và có mô tả", () => {
    expect(new Set(AUTO_SOURCES.map((s) => s.key)).size).toBe(AUTO_SOURCES.length);
    for (const s of AUTO_SOURCES) { expect(s.label.length).toBeGreaterThan(5); expect(s.description.length).toBeGreaterThan(20); }
  });
  it("nguồn tỷ lệ chỉ hợp với chỉ số tỷ lệ, nguồn đếm chỉ hợp với chỉ số đếm", () => {
    const rate = autoSourceByKey("HSBA_AUDIT_PASS_RATE")!; const count = autoSourceByKey("BHYT_FINDING_COUNT")!;
    expect(sourceCompatible(rate, "PERCENTAGE")).toBe(true);
    expect(sourceCompatible(rate, "COUNT")).toBe(false);
    expect(sourceCompatible(count, "COUNT")).toBe(true);
    expect(sourceCompatible(count, "RATE")).toBe(false);
    expect(sourceCompatible(rate, "AVERAGE")).toBe(false);
  });
  it("mọi truy vấn nguồn lọc theo tổ chức", () => {
    expect((read("src/lib/indicator-auto-sources.ts").match(/eq\("organization_id", organizationId\)/g) ?? []).length).toBe(AUTO_SOURCES.length);
  });
  it("tính tự động chỉ lưu nháp qua RPC hiện có, không gọi bước gửi/xác minh; gắn nguồn cần quyền quản lý", () => {
    const compute = read("src/app/api/indicators/auto-compute/route.ts");
    expect(compute).toContain('requireApiPermission("indicators.enter")');
    expect(compute).toContain('p_action: "SAVE"');
    expect(compute).not.toMatch(/p_action: "(SUBMIT|VERIFY|LOCK)"/);
    expect(compute).toContain('.in("workflow_status", ["DRAFT", "RETURNED"])');
    const bindings = read("src/app/api/indicators/auto-bindings/route.ts");
    expect(bindings).toContain('requireApiPermission("indicators.manage")');
    expect(bindings).toContain('requireApiPermission("indicators.view")');
  });
  it("migration bật RLS cho bảng gắn nguồn", () => {
    expect(read("supabase/migrations/20261206000023_indicator_auto_bindings_v1.sql")).toContain("alter table public.indicator_auto_bindings enable row level security");
  });
});
