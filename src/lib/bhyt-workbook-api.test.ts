import { beforeEach, expect, it, vi } from "vitest";
import writeExcelFile from "write-excel-file/node";
import { POST } from "../app/api/bhyt-review/rules/import/route";

const { rpc, audit } = vi.hoisted(() => ({ rpc: vi.fn(), audit: vi.fn() }));
vi.mock("@/lib/bhyt-review-engine", () => import("./bhyt-review-engine"));
vi.mock("@/lib/bhyt-review-server", () => ({
  bhytApiContext: async () => ({ ok: true, organizationId: "org", user: { id: "actor" }, admin: { rpc } }),
  bhytAudit: audit,
}));

beforeEach(() => {
  vi.clearAllMocks();
  rpc.mockResolvedValue({ error: null });
});

const pairs = [["STT", "Tên DVKT", "Không thanh toán đồng thời"], ["1", "A (01.1234.5678)", "B (02.1234.5678)"]];
async function upload(rows: string[][], mode = "commit", name = "test.xlsx") {
  const bytes = await writeExcelFile(rows.map(row => row.map(value => ({ value })))).toBuffer();
  const body = new FormData();
  body.set("file", new File([new Uint8Array(bytes)], name));
  body.set("mode", mode);
  return POST(new Request("http://localhost/api/bhyt-review/rules/import", { method: "POST", body }));
}

it("previews a real pairs-only workbook without changing either group", async () => {
  const response = await upload(pairs, "preview");
  expect(await response.json()).toMatchObject({ preview: true, total: 0, exclusion_pairs: 1 });
  expect(rpc).not.toHaveBeenCalled();
  expect(audit).not.toHaveBeenCalled();
});

it("preserves the entire file name and scopes writes to the caller", async () => {
  const name = "x".repeat(81) + ".xlsx";
  expect((await upload(pairs, "commit", name)).status).toBe(200);
  expect(rpc).toHaveBeenCalledExactlyOnceWith("bhyt_replace_rules", {
    p_organization_id: "org", p_actor: "actor", p_source: "WORKBOOK:" + name,
    p_rules: [], p_pairs: [{ code_a: "01.1234.5678", code_b: "02.1234.5678" }],
  });
  expect(audit).toHaveBeenCalledTimes(1);
});

it("rejects a reversed ICD range before touching existing data", async () => {
  const response = await upload([["Tên DVKT", "ICD chỉ định"], ["A", "E11;S02.8-S02.6"]]);
  expect(response.status).toBe(400);
  expect((await response.json()).error).toContain("dòng 2, cột 2");
  expect(rpc).not.toHaveBeenCalled();
});

it.each([["23505", 409], ["PGRST202", 503]] as const)("does not fall back to deletes on %s", async (code, status) => {
  rpc.mockResolvedValueOnce({ error: { code } });
  expect((await upload(pairs)).status).toBe(status);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(audit).not.toHaveBeenCalled();
});
