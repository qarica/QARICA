import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOCUMENT_TYPES_BY_AUDIT_TYPE, auditTypeUsesDocument, documentRelevance } from "./hsba-document-link";

const read = (p: string) => readFileSync(p, "utf8");

describe("Bảng kiểm Phác đồ/QTKT bám vào văn bản trong Thư viện", () => {
  it("chỉ Phác đồ và QTKT gắn văn bản; HSBA thì không", () => {
    expect(auditTypeUsesDocument("HSBA")).toBe(false);
    expect(DOCUMENT_TYPES_BY_AUDIT_TYPE.PHAC_DO_DIEU_TRI).toEqual(["CLINICAL_PROTOCOL", "CLINICAL_GUIDELINE"]);
    expect(DOCUMENT_TYPES_BY_AUDIT_TYPE.QTKT_NOI_TRU).toEqual(["CLINICAL_PROCEDURE", "NURSING"]);
  });
  it("gợi ý xếp văn bản khớp tên bảng kiểm lên trước, không phân biệt dấu", () => {
    const a = documentRelevance("catheter đường hầm có cuff", "Quy trình chăm sóc catheter đường hầm có cuff", "QT.01");
    const b = documentRelevance("catheter đường hầm có cuff", "Quy trình tiêm truyền", "QT.02");
    expect(a).toBeGreaterThan(b);
    expect(documentRelevance("duong ham", "Chăm sóc catheter đường hầm")).toBeGreaterThan(0);
    expect(documentRelevance("", "bất kỳ")).toBe(0);
    // Từ chung "phác đồ" không được làm phác đồ khác lấn lướt: đột quỵ phải xếp trên bệnh phổi tắc nghẽn.
    const stroke = documentRelevance("Phác đồ đột quỵ", "Phác đồ chẩn đoán và điều trị đột quỵ thiếu máu não");
    const copd = documentRelevance("Phác đồ đột quỵ", "Phác đồ chẩn đoán và điều trị đợt cấp bệnh phổi tắc nghẽn mãn tính");
    expect(stroke).toBeGreaterThan(copd);
    // Khớp theo từ: không có văn bản nào về đột quỵ thì không gợi ý nhầm các văn bản chỉ trùng chuỗi con.
    expect(documentRelevance("Phác đồ đột quỵ", "Phác đồ điều trị cơn hen phế quản nặng và nguy kịch")).toBe(0);
    // Bỏ dấu làm "đợt" trùng "đột": một từ lẻ không đủ để gợi ý.
    expect(documentRelevance("Phác đồ đột quỵ", "Phác đồ chẩn đoán và điều trị đợt cấp bệnh phổi tắc nghẽn")).toBe(0);
    expect(documentRelevance("đái tháo đường", "Phác đồ điều trị thoát vị bẹn chéo dài")).toBe(0);
    expect(documentRelevance("đái tháo đường", "Phác đồ điều trị bệnh đái tháo đường type 2")).toBeGreaterThan(0);
  });
  it("migration thêm cột liên kết nullable, ON DELETE SET NULL (không xóa dây chuyền bảng kiểm)", () => {
    const sql = read("supabase/migrations/20261205000001_hsba_checklist_document_link_v1.sql");
    expect(sql).toContain("document_publication_id uuid references public.document_publications(id) on delete set null");
  });
  it("API kiểm tra văn bản cùng tổ chức, đang ban hành, đúng loại; gợi ý chỉ đọc quyền view", () => {
    const server = read("src/lib/hsba-document-link-server.ts");
    expect(server).toContain("data.organization_id !== organizationId");
    expect(server).toContain('data.stage !== "PUBLISHED"');
    expect(server).toContain("DOCUMENT_TYPES_BY_AUDIT_TYPE[auditType].includes(data.document_type)");
    const suggest = read("src/app/api/hsba-audit/document-suggestions/route.ts");
    expect(suggest).toContain('requireApiPermission("hsba_audit.view")');
    expect(suggest).toContain('.eq("stage", "PUBLISHED")');
    expect(read("src/app/api/hsba-audit/checklist-templates/[id]/route.ts")).toContain("resolveLinkedDocument");
    expect(read("src/app/api/hsba-audit/checklist-templates/route.ts")).toContain("resolveLinkedDocument");
  });
  it("phiếu Kiểm hồ sơ: chọn nút loại nào chỉ hiện bảng kiểm của loại đó, không hiện cả 3 rồi mới chọn", () => {
    const client = read("src/components/hsba-record-audit-client.tsx");
    expect(client).toContain("INTERNAL_AUDIT_TYPES.filter((t) => t === currentType).map((type) =>");
    expect(client).not.toContain("setEnabled");
    expect(client).not.toContain('type="checkbox"');
    expect(client).toContain("for (const type of pendingTypes)");
    expect(client).toContain('fetch("/api/hsba-audit/audits"');
  });
  it("tên 3 nút loại: Bảng kiểm chất lượng / phác đồ điều trị / quy trình kỹ thuật", () => {
    const types = read("src/lib/internal-audit-types.ts");
    expect(types).toContain('HSBA: "Bảng kiểm chất lượng"');
    expect(types).toContain('PHAC_DO_DIEU_TRI: "Bảng kiểm phác đồ điều trị"');
    expect(types).toContain('QTKT_NOI_TRU: "Bảng kiểm quy trình kỹ thuật"');
  });
});
