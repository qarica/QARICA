import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rankIncomingDuplicates } from "./incoming-document-duplicates";

const read = (p: string) => readFileSync(p, "utf8");
const docs = [
  { id: "a", received_at: "2026-11-20", document_no: "123/SYT-NVY", issuing_authority: "Sở Y tế", summary: "V/v tăng cường kiểm tra an toàn người bệnh trong mùa lễ" },
  { id: "b", received_at: "2026-10-01", document_no: "55/BYT", issuing_authority: "Bộ Y tế", summary: "Hướng dẫn thanh toán bảo hiểm y tế" },
];

describe("gợi ý công văn đến trùng", () => {
  it("cùng số hiệu và cùng cơ quan thì báo trùng", () => {
    const m = rankIncomingDuplicates(docs, { documentNo: "123/syt-nvy", issuingAuthority: "sở y tế", dateIso: "2026-11-25" });
    expect(m[0].id).toBe("a");
    expect(m[0].reasons).toContain("cùng số hiệu");
  });
  it("trích yếu gần giống và cùng cơ quan cũng báo trùng dù khác số hiệu", () => {
    const m = rankIncomingDuplicates(docs, { documentNo: "999", issuingAuthority: "Sở Y tế", summary: "V/v tăng cường kiểm tra an toàn người bệnh trong mùa lễ" });
    expect(m.map((x) => x.id)).toContain("a");
  });
  it("công văn khác hẳn thì không báo, và cùng cơ quan thôi chưa đủ", () => {
    expect(rankIncomingDuplicates(docs, { documentNo: "9/ABC", issuingAuthority: "Sở Y tế", summary: "Mời họp giao ban quý" })).toEqual([]);
  });
});

describe("route /api/incoming-documents/duplicates", () => {
  const route = read("src/app/api/incoming-documents/duplicates/route.ts");
  it("chỉ đọc, dùng quyền xem công văn đến và giới hạn theo tổ chức", () => {
    expect(route).toContain('requireApiPermission("incoming_documents.view")');
    expect(route).toContain('.eq("organization_id", organizationId)');
    expect(route).not.toContain("export async function POST");
    expect(route).not.toContain(".insert(");
    expect(route).not.toContain(".update(");
    expect(route).not.toContain(".delete(");
  });
  it("form tạo công văn gắn gợi ý nhưng không chặn lưu", () => {
    const client = read("src/components/incoming-documents-client.tsx");
    expect(client).toContain("<IncomingDuplicateHint");
    expect(client).toContain("disabled={busy || !issuingAuthority.trim() || !summary.trim()}");
  });
});

describe("gợi ý trùng cho form tạo CAPA/Finding/Rủi ro/FMEA/Audit", () => {
  it("form tạo chung gắn DuplicateHint và route cho phép các loại đó", () => {
    const create = read("src/components/domain-create-client.tsx");
    expect(create).toContain("<DuplicateHint");
    for (const t of ["CAPA", "FINDING", "RISK", "FMEA", "AUDIT"]) expect(create).toContain(`${t}:"/`);
    const route = read("src/app/api/records/duplicates/route.ts");
    expect(route).toContain("canViewRecordType");
    for (const t of ["CAPA", "FINDING", "RISK", "FMEA", "AUDIT"]) expect(route).toContain(`"${t}"`);
  });
});
