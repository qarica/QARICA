import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { isDate, validateTransition } from "./clinical-meetings";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const API = "src/app/api/clinical-meetings";
const handler = (src: string, method: string) => {
  const start = src.indexOf(`export async function ${method}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = src.indexOf("export async function", start + 10);
  return src.slice(start, next === -1 ? undefined : next);
};

describe("Sinh hoạt chuyên môn: ranh giới quyền view/manage", () => {
  const routes: [string, string[], string[]][] = [
    [`${API}/route.ts`, ["GET"], ["POST"]],
    [`${API}/[id]/route.ts`, ["GET"], ["PATCH"]],
    [`${API}/[id]/actions/route.ts`, [], ["POST"]],
    [`${API}/actions/[actionId]/route.ts`, [], ["PATCH"]],
  ];
  for (const [file, reads, writes] of routes) {
    it(`${file}: đọc dùng clinical_meeting.view, ghi dùng clinical_meeting.manage`, () => {
      const src = read(file);
      for (const m of reads) expect(handler(src, m)).toContain('meetingApiContext("clinical_meeting.view")');
      for (const m of writes) expect(handler(src, m)).toContain('meetingApiContext("clinical_meeting.manage")');
    });
  }
  it("mọi truy vấn trong API đều lọc theo tổ chức của người gọi", () => {
    for (const [file] of routes) expect(read(file)).toContain("ctx.organizationId");
  });
  it("trang kiểm quyền xem ở layout và truyền canManage", () => {
    expect(read("src/app/(app)/clinical-meetings/layout.tsx")).toContain('requirePermission(user, "clinical_meeting.view")');
    expect(read("src/app/(app)/clinical-meetings/page.tsx")).toContain('hasPermission(user, "clinical_meeting.manage")');
  });
  it("migration bật RLS, khai báo 2 quyền và không có cột họ tên/CCCD người bệnh", () => {
    const sql = read("supabase/migrations/20261206000016_clinical_meetings_v1.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    expect(sql).toContain("alter table public.clinical_meetings enable row level security");
    expect(sql).toContain("alter table public.clinical_meeting_actions enable row level security");
    expect(sql).toContain("clinical_meeting.view");
    expect(sql).toContain("clinical_meeting.manage");
    expect(sql).not.toMatch(/patient_name|national_id|cccd|date_of_birth/i);
  });
});

describe("Sinh hoạt chuyên môn: quy tắc trạng thái", () => {
  it("đóng buổi phải có kết luận", () => {
    expect(validateTransition("HELD", "CLOSED", "")).toMatch(/kết luận/);
    expect(validateTransition("HELD", "CLOSED", "  ")).toMatch(/kết luận/);
    expect(validateTransition("HELD", "CLOSED", "Rút kinh nghiệm")).toBeNull();
  });
  it("buổi đã đóng chỉ mở lại về Đã họp", () => {
    expect(validateTransition("CLOSED", "PLANNED", "x")).not.toBeNull();
    expect(validateTransition("CLOSED", "CANCELLED", "x")).not.toBeNull();
    expect(validateTransition("CLOSED", "HELD", "x")).toBeNull();
  });
  it("ngày hợp lệ yyyy-mm-dd", () => {
    expect(isDate("2026-12-06")).toBe(true);
    expect(isDate("06/12/2026")).toBe(false);
    expect(isDate("2026-13-40")).toBe(false);
  });
});
