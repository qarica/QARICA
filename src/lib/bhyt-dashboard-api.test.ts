import { expect, it, vi } from "vitest";
import { GET } from "../app/api/bhyt-review/dashboard/route";

const context = vi.hoisted(() => vi.fn());
vi.mock("@/lib/bhyt-review-server", () => ({ bhytApiContext: context }));
vi.mock("@/lib/bhyt-review", () => ({ clean: (value: string | null) => value?.trim() ?? "" }));
vi.mock("@/lib/bhyt-dashboard", () => import("./bhyt-dashboard"));
vi.mock("@/lib/bhyt-async", () => import("./bhyt-async"));

const request = new Request("https://example.invalid/api/bhyt-review/dashboard?year=2026&source=self_audit");
it("rejects an unassigned viewer before querying", async () => {
  context.mockResolvedValue({ ok: true, scope: { all: false, departmentIds: [] } });
  expect((await GET(request)).status).toBe(403);
});

it("scopes both years before paging and hides staff even in prior-year comparisons", async () => {
  const batches = [2025, 2026].map(year => ({ id: String(year), kind: "QUARTERLY", period: year + "-Q1", organization_id: "A" }));
  const rows = batches.flatMap(b => [
    ["A", "D", "sent"], ["A", "D", null], ["A", "other", "sent"], ["B", "D", "sent"],
  ].map(([organization_id, department_id, sent_at], i) => ({
    organization_id, department_id, sent_at, batch_id: b.id, case_ref: String(i),
    ordering_staff_code: "private-code", amount_at_risk: 123, status: "OPEN",
  })));
  const admin = { from(table: string) {
    let data: Record<string, unknown>[] = table === "bhyt_import_batches" ? batches : rows;
    return {
      select() { return this; }, order() { return this; },
      eq(k: string, v: string) { data = data.filter(r => r[k] === v); return this; },
      in(k: string, v: unknown[]) { data = data.filter(r => v.includes(r[k])); return this; },
      not(k: string) { data = data.filter(r => r[k] != null); return this; },
      range() {
        if (table === "bhyt_review_findings" && data.length !== 2) throw new Error("Missing scope before paging");
        return { data };
      },
    };
  } };
  context.mockResolvedValue({ ok: true, admin, organizationId: "A", scope: { all: false, departmentIds: ["D"] } });
  const response = await GET(request);
  expect(response.status).toBe(200);
  const body = await response.json();
  for (const period of [body.current, body.previous]) {
    expect(period.by_doctor).toEqual([]);
    expect(period.official.post_audit.amount).toBe(123);
  }
  expect(JSON.stringify(body)).not.toContain("private-code");
});
