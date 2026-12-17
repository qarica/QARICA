import { beforeEach, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { PATCH as respond } from "../app/api/bhyt-review/[id]/respond/route";
import { PATCH as manage } from "../app/api/bhyt-review/[id]/route";
import { POST as bulk } from "../app/api/bhyt-review/bulk/route";

// Exercise the real permission/scope code and query builder. Only the identity,
// context data and HTTP transport are simulated. No network or real credentials.
const stub = vi.hoisted(() => ({ admin: vi.fn(), client: vi.fn(), context: vi.fn() }));
vi.mock("@/lib/bhyt-review", () => import("./bhyt-review"));
vi.mock("@/lib/bhyt-review-server", () => import("./bhyt-review-server"));
vi.mock("@/lib/bhyt-scope", () => import("./bhyt-scope"));
vi.mock("@/lib/bhyt-async", () => import("./bhyt-async"));
vi.mock("@/lib/api-auth", () => import("./api-auth"));
vi.mock("@/lib/supabase/server", () => ({ createClient: stub.client }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: stub.admin }));
vi.mock("@/lib/request-context", () => ({ loadRequestContext: stub.context }));

const dept = "department-A";
const actor = "user-A";
const org = "organization-A";
const user = { organizationId: org, primaryDepartmentId: dept, scopeTypes: ["DEPARTMENT"], permissions: ["bhyt_review.view", "bhyt_review.respond"] };
const original = { id: "id1", organization_id: org, status: "OPEN", sent_at: "2026-12-10", department_id: dept,
  source_file: "private.xlsx", batch_id: "batch1", updated_at: "v1", amount_at_risk: 100 };
let row: Record<string, unknown>;
let kind: string;
let race: Record<string, unknown>;
let profileActive: boolean;
const write = vi.fn(), audit = vi.fn(), apply = vi.fn();
const params = { params: Promise.resolve({ id: original.id }) };
const req = (body: unknown) => new Request("https://example.invalid", { method: "POST", body: JSON.stringify(body) });
const answer = (overrides = {}) => respond(req({ status: "EXPLAINED", note: "review", updated_at: "v1", ...overrides }), params);
const action = (overrides = {}) => bulk(req({ action: "SET_STATUS", status: "EXPLAINED", note: "review", ...overrides }));

beforeEach(() => {
  vi.clearAllMocks();
  row = { ...original }; kind = "QUARTERLY"; race = {}; profileActive = true;
  user.permissions = ["bhyt_review.view", "bhyt_review.respond"];
  user.scopeTypes = ["DEPARTMENT"];
  stub.client.mockReturnValue({
    auth: { getUser: async () => ({ data: { user: { id: actor } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { is_active: profileActive }, error: null }) }) }) }),
    rpc: async (_: string, args: { p_permission_code: string }) => ({ data: user.permissions.includes(args.p_permission_code) }),
  });
  stub.context.mockResolvedValue({ user });
  const transport: typeof fetch = async (url, options) => {
    const u = new URL(String(url));
    const table = u.pathname.split("/").pop();
    const q = u.searchParams;
    const send = (v: unknown) => Response.json(v);
    if (table === "profiles") return send([{ organization_id: org }]);
    if (table === "department_user_roles") return send([]);
    if (table === "audit_logs") { audit(); return send([]); }
    if (table === "bhyt_bulk_apply") { apply(JSON.parse(String(options?.body))); return send(1); }
    if (q.get("organization_id") !== "eq." + org) throw new Error("Organization required");
    if (table === "bhyt_import_batches") {
      if (kind === "ERROR") return Response.json({ message: "db error" }, { status: 400 });
      return send(q.has("id") || kind === "SELF_CHECK" ? [{ id: "batch1", kind }] : []);
    }
    if (table !== "bhyt_review_findings") throw new Error("Unexpected query");
    const patch = options?.method === "PATCH";
    if (patch) Object.assign(row, race);
    for (const [key, value] of q) {
      if (value.startsWith("eq.") && value.slice(3) !== row[key]) return send([]);
    }
    if (patch) {
      write(JSON.parse(String(options?.body)));
      return send({ ...row });
    }
    return send([row]);
  };
  stub.admin.mockReturnValue(createClient("https://example.invalid", "local-test", { global: { fetch: transport }, auth: { persistSession: false } }));
});

it("checks identity and permission before admin access", async () => {
  stub.client.mockReturnValueOnce({ auth: { getUser: async () => ({ data: { user: null } }) } });
  expect((await answer()).status).toBe(401);
  user.permissions = ["bhyt_review.view"];
  expect((await answer()).status).toBe(403);
  expect(stub.admin).not.toHaveBeenCalled();
});

it("blocks a locked account's still-open session before admin access", async () => {
  profileActive = false;
  const res = await answer();
  expect(res.status).toBe(403);
  expect((await res.json()).code).toBe("ACCOUNT_LOCKED");
  expect(stub.admin).not.toHaveBeenCalled();
});

it("denies inconsistent or unavailable scope", async () => {
  stub.context.mockResolvedValueOnce({ user: { ...user, organizationId: "B" } });
  expect((await answer()).status).toBe(403);
  stub.context.mockRejectedValueOnce(new Error("unavailable"));
  expect((await answer()).status).toBe(503);
  expect(write).not.toHaveBeenCalled();
});

it.each([{ department_id: "B" }, { sent_at: null }, { organization_id: "B" }])("does not disclose hidden records %j", async fields => {
  Object.assign(row, fields);
  expect((await answer()).status).toBe(404);
  expect(write).not.toHaveBeenCalled();
});

it("requires dispatch even for hospital scope", async () => {
  user.scopeTypes = ["HOSPITAL"];
  row.sent_at = null;
  expect((await answer()).status).toBe(404);
});

it("allows a mixed viewer/responder in the receiving department", async () => {
  const res = await answer();
  expect(res.status).toBe(200);
  expect((await res.json()).finding.source_file).toBeNull();
  expect(write).toHaveBeenCalledWith(expect.objectContaining({ status: "EXPLAINED", responded_by: actor }));
  expect(audit).toHaveBeenCalledTimes(1);
});

it.each(["PRE_NOTICE", "SELF_CHECK"])("limits replies for %s", async source => {
  kind = source;
  expect((await answer()).status).toBe(400);
  expect((await answer({ status: "CORRECTED" })).status).toBe(200);
  expect(write).toHaveBeenCalledTimes(1);
});

it.each([{ sent_at: null }, { department_id: "B" }, { updated_at: "v2" }, { status: "CLOSED" }])("prevents a stale department write %j", async fields => {
  race = fields;
  expect((await answer()).status).toBe(409);
  expect(write).not.toHaveBeenCalled();
  expect(audit).not.toHaveBeenCalled();
});

it("rejects stale manager edits and unavailable sources", async () => {
  user.permissions.push("bhyt_review.manage");
  expect((await manage(req({ risk_level: "LOW", updated_at: "old" }), params)).status).toBe(409);
  kind = "ERROR";
  expect((await manage(req({ status: "EXPLAINED" }), params)).status).toBe(503);
  expect((await answer()).status).toBe(503);
  expect((await action()).status).toBe(503);
  expect(write).not.toHaveBeenCalled();
});

it("requires the exact preview and version before the bulk RPC", async () => {
  user.permissions.push("bhyt_review.manage");
  const preview = (await (await action()).json()).preview;
  expect(preview).toHaveLength(64);
  expect((await action({ dry: false, preview, note: "changed" })).status).toBe(409);
  row.updated_at = "v2";
  expect((await action({ dry: false, preview })).status).toBe(409);
  expect(apply).not.toHaveBeenCalled();
  const fresh = (await (await action()).json()).preview;
  expect((await action({ dry: false, preview: fresh })).status).toBe(200);
  expect(apply).toHaveBeenCalledWith(expect.objectContaining({ p_actor: actor, p_organization_id: org, p_rows: [{ id: "id1", updated_at: "v2" }] }));
});
