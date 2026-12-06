import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateAdvisoryTransition } from "./advisory";
import { validateResearchTransition } from "./research";

const read = (p: string) => readFileSync(p, "utf8");
const sql = read("supabase/migrations/20261206000024_advisory_research_registers_v1.sql").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");

describe("kiến nghị tham mưu", () => {
  it("phản hồi cần ghi chú, thực hiện cần mô tả", () => {
    expect(validateAdvisoryTransition("SENT", "ACCEPTED", "")).toMatch(/phản hồi/);
    expect(validateAdvisoryTransition("SENT", "ACCEPTED", "Đồng ý")).toBeNull();
    expect(validateAdvisoryTransition("ACCEPTED", "IMPLEMENTED", " ")).toMatch(/kết quả/);
  });
  it("không đi ngược trạng thái cuối", () => {
    expect(validateAdvisoryTransition("DECLINED", "SENT", "x")).toMatch(/Không chuyển/);
    expect(validateAdvisoryTransition("IMPLEMENTED", "DRAFT", "x")).toMatch(/Không chuyển/);
  });
});

describe("nghiên cứu khoa học", () => {
  const base = { involves_human_subjects: true, ethics_decision_no: null, ethics_approved_at: null, result_summary: null, publication_ref: null };
  it("nghiên cứu trên người cần quyết định đạo đức mới được duyệt", () => {
    expect(validateResearchTransition("PROPOSED", "APPROVED", base)).toMatch(/đạo đức/);
    expect(validateResearchTransition("PROPOSED", "APPROVED", { ...base, ethics_decision_no: "12/QĐ", ethics_approved_at: "2026-01-01" })).toBeNull();
    expect(validateResearchTransition("PROPOSED", "APPROVED", { ...base, involves_human_subjects: false })).toBeNull();
  });
  it("nghiệm thu cần kết quả, công bố cần nơi công bố", () => {
    expect(validateResearchTransition("ONGOING", "COMPLETED", base)).toMatch(/kết quả/);
    expect(validateResearchTransition("COMPLETED", "PUBLISHED", base)).toMatch(/công bố/);
    expect(validateResearchTransition("COMPLETED", "PUBLISHED", { ...base, publication_ref: "Tạp chí Y học" })).toBeNull();
  });
  it("trạng thái cuối bị khóa", () => {
    expect(validateResearchTransition("PUBLISHED", "ONGOING", base)).toMatch(/Không chuyển/);
    expect(validateResearchTransition("CANCELLED", "PROPOSED", base)).toMatch(/Không chuyển/);
  });
});

describe("ranh giới quyền", () => {
  it("GET dùng .view, ghi dùng .manage", () => {
    const a = read("src/app/api/advisory/route.ts");
    expect(a).toMatch(/export async function GET[\s\S]*?registerApiContext\("advisory\.view"\)/);
    expect(a).toMatch(/export async function POST[\s\S]*?registerApiContext\("advisory\.manage"\)/);
    expect(read("src/app/api/advisory/[id]/route.ts")).toContain('registerApiContext("advisory.manage")');
    const r = read("src/app/api/research/route.ts");
    expect(r).toMatch(/export async function GET[\s\S]*?registerApiContext\("research\.view"\)/);
    expect(r).toMatch(/export async function POST[\s\S]*?registerApiContext\("research\.manage"\)/);
    expect(read("src/app/api/research/[id]/route.ts")).toContain('registerApiContext("research.manage")');
  });
  it("migration bật RLS và có 4 quyền", () => {
    expect(sql).toMatch(/alter table public\.advisory_recommendations enable row level security/i);
    expect(sql).toMatch(/alter table public\.research_projects enable row level security/i);
    for (const p of ["advisory.view", "advisory.manage", "research.view", "research.manage"]) expect(sql).toContain(p);
  });
});
