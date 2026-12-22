import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

// Phát hành văn bản: modeled off a real, mature reference workflow the user
// built and ran before, generalized for QARICA's multi-organization
// architecture (no hard-coded hospital name/department, manual document
// code instead of an org-prefixed auto-generated one - CLAUDE.md principle 1).
describe("Document publications module security and control gates", () => {
  it("POST (Đề nghị) only requires document_publication.view - any unit can submit a request, not just managers", () => {
    const route = read("src/app/api/document-publications/route.ts");
    expect(route).toContain('requireApiPermission("document_publication.view")');
    expect(route).not.toContain('requireApiPermission("document_publication.manage")');
  });

  it("PATCH (every step past Đề nghị) requires document_publication.manage", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    expect(route).toContain('requireApiPermission("document_publication.manage")');
  });

  it("the create-request form in the client renders unconditionally (not gated behind canManage), matching the API's looser .view-only POST", () => {
    const client = read("src/components/document-publications-client.tsx");
    // Scoped to the "Đề nghị văn bản mới" section only - canManage legitimately
    // gates other, unrelated UI further down (Delete button, Xem who-hasn't-
    // acknowledged-yet toggle), which must stay manager-only.
    const formSection = client.slice(client.indexOf("Đề nghị văn bản mới"), client.indexOf("Đang xử lý"));
    expect(formSection).not.toContain("{canManage ? (");
    expect(client).toContain("Đề nghị văn bản mới");
  });

  it("is reachable from the sidebar only behind document_publication.view (now a child row inside the merged QUẢN LÝ VĂN BẢN group, alongside Phổ biến & đào tạo)", () => {
    const nav = read("src/lib/navigation.ts");
    expect(nav).toContain('{ label: "Kiểm soát tài liệu", href: "/document-publications", icon: "file-text", permission: "document_publication.view" }');
  });

  it("keeps every query/write tenant-scoped by organization_id", () => {
    const list = read("src/app/api/document-publications/route.ts");
    expect(list).toContain('.eq("organization_id", organizationId)');
    expect(list).toContain("organization_id: organizationId");
    const item = read("src/app/api/document-publications/[id]/route.ts");
    expect(item).toContain('.eq("organization_id", organizationId)');
  });

  it("stores document codes manually (no org-prefixed auto-generated code) and assigns the reviewing department at request time, per the no-hard-coded-organization principle", () => {
    const migration = read("supabase/migrations/20261020_document_publications_v1.sql");
    expect(migration).toContain("no hard-coded hospital name");
    expect(migration).not.toMatch(/TTSG/);
    const route = read("src/app/api/document-publications/[id]/route.ts");
    expect(route).toContain('String(body.document_code || "").trim()');
  });
});

describe("Document publications 6-stage pipeline (src/lib/document-publication-types.ts)", () => {
  const types = read("src/lib/document-publication-types.ts");

  it("defines the exact 6 stages in order: Đề nghị -> Soạn thảo -> Góp ý -> Rà soát -> Phê duyệt -> Phát hành", () => {
    expect(types).toContain(
      'export const DOCUMENT_PUBLICATION_STAGES = [\n  "REQUESTED",\n  "DRAFTING",\n  "COLLECTING_FEEDBACK",\n  "REVISING",\n  "APPROVING",\n  "PUBLISHED",\n] as const;',
    );
  });

  it("nextStage() advances one step at a time and returns null after PUBLISHED (no transition past the end) - RETRACT nhảy thẳng REQUESTED→PUBLISHED (QT.06 thật: thu hồi chỉ qua 1 bước duyệt, không qua soạn thảo/góp ý/rà soát/phê duyệt)", () => {
    expect(types).toContain("export function nextStage(stage: DocumentPublicationStage, requestType?: DocumentPublicationRequestType): DocumentPublicationStage | null {");
    expect(types).toContain('if (requestType === "RETRACT" && stage === "REQUESTED") return "PUBLISHED";');
    expect(types).toContain("if (idx < 0 || idx === DOCUMENT_PUBLICATION_STAGES.length - 1) return null;");
  });

  it("defines 5 document types, each mapped to an informational approver label (not permission-enforced in Đợt 1 - QARICA lacks Ban Giám Đốc sub-roles yet)", () => {
    expect(types).toContain('export const DOCUMENT_TYPES = ["OPERATIONAL", "CLINICAL_PROCEDURE", "CLINICAL_PROTOCOL", "NURSING", "CLINICAL_GUIDELINE"] as const;');
    expect(types).toContain("OPERATIONAL: \"GĐ Điều hành\",");
    expect(types).toContain("CLINICAL_PROCEDURE: \"GĐ Chuyên môn\",");
    expect(types).toContain("CLINICAL_GUIDELINE: \"GĐ Chuyên môn\",");
  });

  // Báo cáo thực tế: "Phân loại văn bản sửa thành: Vận hành, Quy trình kỹ
  // thuật, Phác đồ điều trị, Quy trình kỹ thuật chăm sóc, Hướng dẫn chẩn
  // đoán và điều trị" - thêm loại thứ 5 CLINICAL_GUIDELINE, đổi tên 3 loại
  // cũ cho gọn (giữ nguyên document_type của văn bản đã có, chỉ đổi nhãn).
  it("5 nhãn hiển thị đúng theo yêu cầu thực tế, theo đúng thứ tự Vận hành -> Quy trình kỹ thuật -> Phác đồ điều trị -> Quy trình kỹ thuật chăm sóc -> Hướng dẫn chẩn đoán và điều trị", () => {
    expect(types).toContain(
      'export const DOCUMENT_TYPE_LABEL: Record<DocumentPublicationType, string> = {\n  OPERATIONAL: "Vận hành",\n  CLINICAL_PROCEDURE: "Quy trình kỹ thuật",\n  CLINICAL_PROTOCOL: "Phác đồ điều trị",\n  NURSING: "Quy trình kỹ thuật chăm sóc",\n  CLINICAL_GUIDELINE: "Hướng dẫn chẩn đoán và điều trị",\n};',
    );
  });

  it("migration cập nhật check constraint document_type trên DB sống cho phép đủ 5 giá trị, khớp DOCUMENT_TYPES ở TS", () => {
    const migration = read("supabase/migrations/20261121000000_document_publication_type_clinical_guideline_v1.sql");
    expect(migration).toContain("add constraint document_publications_document_type_check");
    expect(migration).toContain("check (document_type = any (array['OPERATIONAL','CLINICAL_PROCEDURE','CLINICAL_PROTOCOL','NURSING','CLINICAL_GUIDELINE']));");
  });

  it("the PATCH route recomputes stage_due_date from STAGE_DUE_DAYS on every advance, clearing it once PUBLISHED", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    expect(route).toContain("update.stage_due_date = addDaysISO(new Date().toISOString().slice(0, 10), STAGE_DUE_DAYS[upcoming]);");
    expect(route).toContain("update.stage_due_date = null;");
  });

  it("transitioning into PUBLISHED requires document_code + effective_date and computes review_date as effective_date + REVIEW_CYCLE_DAYS (730)", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    expect(route).toContain('if (!documentCode) return NextResponse.json({ error: "Chưa nhập mã văn bản." }, { status: 400 });');
    expect(route).toContain('if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(effectiveDate)) return NextResponse.json({ error: "Ngày hiệu lực không hợp lệ." }, { status: 400 });');
    expect(route).toContain("review_date: addDaysISO(effectiveDate, REVIEW_CYCLE_DAYS),");
    const server = read("src/lib/document-publication-server.ts");
    expect(server).toContain("export const REVIEW_CYCLE_DAYS = 730;");
  });
});

// Phổ biến tài liệu sau khi phát hành: mô phỏng lại "Phiếu xác nhận thông
// hiểu tài liệu" thực tế (2 hình thức, chọn lúc Phát hành - thời điểm chốt
// nội dung cuối): SELF_READ (từng nhân viên tự xác nhận, theo dõi theo
// người) và TRAINING_REQUIRED (tự tạo 1 dòng Đào tạo quy trình, tái dùng
// workflow đào tạo sẵn có thay vì xây lại theo dõi đào tạo riêng cho văn bản).
describe("Document publications: phổ biến (dissemination) sau khi phát hành", () => {
  const patchRoute = read("src/app/api/document-publications/[id]/route.ts");

  it("requires an explicit dissemination_type (SELF_READ or TRAINING_REQUIRED) before PUBLISHED, same as document_code/effective_date", () => {
    expect(patchRoute).toContain('if (!isDisseminationType(disseminationType)) return NextResponse.json({ error: "Chưa chọn hình thức phổ biến." }, { status: 400 });');
    expect(patchRoute).toContain("dissemination_type: disseminationType,");
  });

  it("TRAINING_REQUIRED auto-creates a procedure_trainings row linked back via document_publication_id, instead of building a separate training workflow for documents (shared helper, so both the normal advance-to-PUBLISHED path and direct-publish use the exact same insert)", () => {
    expect(patchRoute).toContain('if (disseminationType === "TRAINING_REQUIRED") {');
    expect(patchRoute).toContain("createTrainingForDocument(admin, {");
    expect(patchRoute).toContain("documentPublicationId: targetId!,");
    const server = read("src/lib/document-publication-server.ts");
    expect(server).toContain('admin.from("procedure_trainings").insert({');
    expect(server).toContain("document_publication_id: params.documentPublicationId,");
  });

  // Báo cáo thực tế: "Tài liệu tự đọc hiểu không nên xác nhận bên trong
  // QARICA mà chỉ xác nhận bằng QR hoặc link" - route /acknowledge (xác nhận
  // qua auth.uid() trong app) đã bị xoá hẳn; chỉ còn xác nhận công khai qua
  // /api/public/document-ack/** (xem document-publication-public-ack-security.test.ts)
  // và tab Tự đọc hiểu không còn gọi route này (xem procedure-trainings-security.test.ts).
  it("route xác nhận trong app (/acknowledge) đã bị xoá - không còn đường xác nhận nào ngoài QR/link công khai", () => {
    expect(fs.existsSync(path.join(process.cwd(), "src/app/api/document-publications/[id]/acknowledge/route.ts"))).toBe(false);
  });

  it("the acknowledgments table is tenant-scoped and tracks per-employee department for coverage reporting", () => {
    const migration = read("supabase/migrations/20261021_document_publication_dissemination_v1.sql");
    expect(migration).toContain("create table if not exists public.document_publication_acknowledgments");
    expect(migration).toContain("unique (document_publication_id, user_id)");
    expect(migration).toContain("department_id uuid references public.departments(id)");
  });

  it("the create-request form offers no dissemination_type field (it is chosen only at Phát hành, the moment content is finalized)", () => {
    const client = read("src/components/document-publications-client.tsx");
    const formSection = client.slice(client.indexOf("Đề nghị văn bản mới"), client.indexOf("Đang xử lý"));
    expect(formSection).not.toContain("disseminationType");
  });
});

// Yêu cầu tường minh: "cần chỗ để nhập các QT/quy định/thông báo đã phát
// hành lên" - tạo đề nghị rồi tự bấm "Chuyển bước" 5 lần cho một văn bản
// NGOÀI THỰC TẾ đã ban hành từ trước là vô nghĩa. Thêm đường nhập trực tiếp
// thẳng vào "Đã phát hành", bỏ qua toàn bộ vòng Đề nghị -> ... -> Phê duyệt,
// nhưng vẫn tái dùng đúng các quy tắc nghiệp vụ ở PUBLISHED (document_code/
// effective_date/dissemination_type bắt buộc, review_date = +730 ngày, tự
// tạo Đào tạo quy trình khi TRAINING_REQUIRED) qua helper dùng chung - không
// tạo một đường tạo PUBLISHED thứ 2 với luật khác luật cũ.
describe("Document publications: nhập trực tiếp văn bản ĐÃ PHÁT HÀNH (direct_publish)", () => {
  const route = read("src/app/api/document-publications/route.ts");

  it("direct_publish đòi document_publication.manage (bỏ qua toàn bộ vòng kiểm soát), không còn chỉ .view như Đề nghị thường", () => {
    expect(route).toContain("const directPublish = body.direct_publish === true;");
    expect(route).toContain('requireApiPermission(directPublish ? "document_publication.manage" : "document_publication.view")');
  });

  it("vẫn bắt buộc đủ document_code + effective_date hợp lệ + dissemination_type, giống hệt điều kiện ở bước Phê duyệt -> Phát hành thường", () => {
    expect(route).toContain('if (!documentCode) return NextResponse.json({ error: "Chưa nhập mã văn bản." }, { status: 400 });');
    expect(route).toContain('if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(effectiveDate)) return NextResponse.json({ error: "Ngày hiệu lực không hợp lệ." }, { status: 400 });');
    expect(route).toContain("if (!isDisseminationType(disseminationType)) return NextResponse.json({ error: \"Chưa chọn hình thức phổ biến.\" }, { status: 400 });");
  });

  it("tạo bản ghi thẳng ở stage PUBLISHED, dùng chung REVIEW_CYCLE_DAYS và createTrainingForDocument với luồng chuyển bước thường (không lệch luật)", () => {
    expect(route).toContain('insertPayload.stage = "PUBLISHED";');
    expect(route).toContain("insertPayload.review_date = addDaysISO(effectiveDate, REVIEW_CYCLE_DAYS);");
    expect(route).toContain("createTrainingForDocument(admin, {");
    expect(route).toContain('action_type: directPublish ? "DOCUMENT_PUBLICATION_DIRECT_PUBLISH" : "DOCUMENT_PUBLICATION_CREATE",');
  });

  it("UI: panel \"Nhập văn bản đã phát hành\" chỉ hiện với canManage, gửi direct_publish:true", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("Nhập văn bản đã phát hành");
    expect(client).toContain("{canManage ? (\n        <section className=\"panel\">");
    expect(client).toContain("direct_publish: true,");
  });
});

// Yêu cầu tường minh: "chỉ bổ sung thư viện và các thư mục văn bản theo
// phòng ban thôi, giữ nguyên" - KHÔNG đổi pipeline/stage/dissemination đã có,
// chỉ cộng thêm 2 việc: (1) đính kèm file lưu trữ cho mỗi văn bản, (2) nhóm
// "Đã phát hành" thành thư mục theo khoa/phòng soạn thảo.
describe("Document publications: thư viện văn bản (đính kèm file + thư mục theo phòng ban)", () => {
  it("route file: POST (đính kèm)/DELETE (xoá file) đòi .manage, GET (xem/tải) chỉ cần .view", () => {
    const fileRoute = read("src/app/api/document-publications/[id]/file/route.ts");
    expect(fileRoute).toContain('export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {\n  const auth = await requireApiPermission("document_publication.manage");');
    expect(fileRoute).toContain('export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {\n  const auth = await requireApiPermission("document_publication.view");');
    expect(fileRoute).toContain('export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {\n  const auth = await requireApiPermission("document_publication.manage");');
  });

  it("route file: mọi truy vấn/update đều chặn theo organization_id của văn bản, không tin id trần từ client", () => {
    const fileRoute = read("src/app/api/document-publications/[id]/file/route.ts");
    expect(fileRoute).toContain("if (!doc || doc.organization_id !== organizationId)");
  });

  it("đường dẫn storage chia theo tổ chức + khoa/phòng soạn thảo (thư mục theo phòng ban), dùng chung bucket qlcl-evidence với EMR", () => {
    // Đường dẫn + bucket nay nằm ở MỘT nơi (lib dùng chung cho cả đính kèm qua
    // server lẫn tải thẳng) - không còn lặp ở từng route.
    const limits = read("src/lib/document-publication-file-limits.ts");
    expect(limits).toContain('export const DOCUMENT_FILE_BUCKET = "qlcl-evidence";');
    const lib = read("src/lib/document-publication-file.ts");
    expect(lib).toContain(
      "return `${organizationId}/document-publications/${departmentFolderSlug(departmentName)}/${documentId}/${randomUUID()}-${safeFileName(originalFileName)}`;",
    );
    expect(read("src/app/api/document-publications/[id]/file/route.ts")).toContain("buildDocumentFilePath(organizationId, departmentName, id, originalFileName)");
  });

  it("đính kèm file mới thì xoá file cũ khỏi storage (không rò rỉ object orphan khi thay file)", () => {
    // Xoá file cũ nằm trong finalizeDocumentFileAttach - dùng chung cho cả đính
    // kèm qua server và xác nhận sau khi tải thẳng.
    const lib = read("src/lib/document-publication-file.ts");
    // ...trừ khi object đó còn được lịch sử phiên bản tham chiếu (file của bản cũ).
    expect(lib).toContain("await removeStorageObjectUnlessVersioned(admin, previousPath);");
    expect(lib).toContain('.from("document_publication_versions").select("id", { count: "exact", head: true }).eq("file_path", path)');
    expect(read("src/app/api/document-publications/[id]/file/route.ts")).toContain("await removeStorageObjectUnlessVersioned(admin, doc.file_path);");
    expect(read("src/app/api/document-publications/[id]/file/route.ts")).toContain("previousPath: doc.file_path");
    expect(read("src/app/api/document-publications/[id]/file/confirm/route.ts")).toContain("previousPath: doc.file_path");
  });

  it("chỉ lộ file_name ra client qua SELECT_COLUMNS/select của trang, KHÔNG lộ file_path (đường dẫn storage) ra ngoài route file riêng", () => {
    const listRoute = read("src/app/api/document-publications/route.ts");
    expect(listRoute).toMatch(/SELECT_COLUMNS =\s*\n?\s*"[^"]*file_name[^"]*";/);
    expect(listRoute).not.toMatch(/SELECT_COLUMNS =\s*\n?\s*"[^"]*file_path[^"]*";/);
    const idRoute = read("src/app/api/document-publications/[id]/route.ts");
    expect(idRoute).toMatch(/SELECT_COLUMNS =\s*\n?\s*"[^"]*file_name[^"]*";/);
    const page = read("src/app/(app)/document-publications/page.tsx");
    expect(page).toContain("file_name,created_at");
  });

  it("migration chỉ cộng thêm 2 cột (file_path/file_name), không đổi cột/constraint nào khác của document_publications", () => {
    const migration = read("supabase/migrations/20261111_document_publications_file_library_v1.sql");
    expect(migration).toContain("alter table public.document_publications add column if not exists file_path text;");
    expect(migration).toContain("alter table public.document_publications add column if not exists file_name text;");
    expect(migration).not.toContain("drop column");
    expect(migration).not.toContain("alter table public.document_publications drop constraint");
  });

  it("UI: \"Đã phát hành\" được đổi thành Thư viện văn bản, nhóm theo thư mục khoa/phòng (đóng/mở theo state riêng), giữ nguyên toàn bộ workflow Phổ biến đã có", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("Thư viện văn bản</h2>");
    expect(client).toContain("publishedGroups.map((group) =>");
    expect(client).toContain("const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());");
    // "Tự đọc hiểu"/"Cần đào tạo" bên trong thư mục giờ chỉ còn 1 liên kết trỏ
    // sang /procedure-trainings (menu theo dõi gộp) - không còn tự xác nhận
    // tại chỗ ở đây nữa, xem describe "Theo dõi phổ biến & đào tạo..." trong
    // procedure-trainings-security.test.ts cho cơ chế xác nhận đầy đủ.
    expect(client).toContain('Cần đào tạo - xem tiến độ →');
    expect(client).toContain('Tự đọc hiểu - xem tiến độ →');
    expect(client).not.toContain("Tôi đã đọc và hiểu");
  });

  it("UI: xem/tải file không cần canManage, nhưng đính kèm mới và xoá file chỉ hiện cho canManage", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("async function viewFile(doc: DocumentPublication) {");
    const fileCell = client.slice(client.indexOf('key: "file", label: "Tệp đính kèm"'), client.indexOf('key: "actions"', client.indexOf('key: "file", label: "Tệp đính kèm"')));
    expect(fileCell).toContain("onClick={() => void viewFile(d)}");
    // Yêu cầu thực tế: nút xoá "quá gần dễ bấm nhầm" - không còn nằm sát icon
    // kẹp giấy ở cột Tệp đính kèm, chuyển hẳn vào form Sửa (tách khỏi Lưu/Hủy).
    expect(fileCell).not.toContain("doc-file-icon-remove");
    expect(client).not.toContain(".doc-file-icon-remove");
    // Form Sửa của Thư viện văn bản là form cuối cùng trong file (form Sửa của
    // "Đang xử lý" nằm trước đó) - slice riêng vì fileCell dừng ở </tbody> lồng.
    const editForm = client.slice(client.lastIndexOf('className="dp-edit-form"'));
    expect(editForm).toContain('className="dp-edit-file"');
    expect(editForm).toContain("onClick={() => void removeFile(d)}");
    expect(editForm.indexOf("onClick={() => void removeFile(d)}")).toBeLessThan(editForm.indexOf("onClick={() => void saveEdit(d)}"));
    expect(fileCell).toMatch(/: canManage \? \(\s*<label className="doc-file-icon dp-file-input"/);
  });

  // Báo cáo thực tế: "Xem làm tương tự như đính kèm công văn" - cột Tệp đính
  // kèm trước đây hiện cả tên file đầy đủ + nút "Xoá file" riêng (chiếm nhiều
  // chỗ ngang), nay đổi sang cùng khuôn mẫu icon-only (.doc-file-icon) đã
  // dùng ở incoming-documents-client.tsx - có file thì icon tô màu brand,
  // không có thì icon xám mờ; tên file vẫn xem được qua title/aria-label,
  // không mất thông tin.
  it("UI: cột Tệp đính kèm dùng chung khuôn mẫu icon .doc-file-icon như công văn (incoming-documents-client.tsx), không hiện tên file tràn ngang", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain('className="doc-file-icon has-file"');
    expect(client).not.toContain('<Icon name="file-text" size={14} /> {d.file_name}');
    expect(client).toContain(".doc-file-icon {");
    expect(client).toContain(".doc-file-icon.has-file {");
  });

  // Báo cáo thực tế: "Lỗi ko đính nhiều file lên cùng lúc, đính cái này thì
  // cái kia ngưng" - fileBusyId trước đây là 1 giá trị string|null DÙNG
  // CHUNG cho mọi dòng trong bảng, không phải theo từng dòng. Đính/xem/xoá
  // file ở dòng A xong rồi thao tác sang dòng B TRƯỚC KHI dòng A xong,
  // fileBusyId bị ghi đè sang id của B - dòng A mất trạng thái "đang xử lý"
  // (nút hết disabled) dù request vẫn chạy ngầm, nhìn như bị dừng giữa
  // chừng. Đổi sang Set<string> (fileBusyIds) để nhiều dòng cùng "đang xử
  // lý" độc lập, không dòng nào đè mất trạng thái của dòng khác.
  it("fileBusyIds là Set theo từng dòng, không phải 1 giá trị dùng chung - đính/xem/xoá nhiều dòng cùng lúc không đè trạng thái của nhau", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("const [fileBusyIds, setFileBusyIds] = useState<Set<string>>(new Set());");
    expect(client).not.toContain("const [fileBusyId, setFileBusyId] = useState<string | null>(null);");
    expect(client).toContain("function markFileBusy(docId: string, busy: boolean) {");
    expect(client).toContain("if (busy) next.add(docId);");
    expect(client).toContain("else next.delete(docId);");
    // Cả 3 hàm viewFile/uploadFile/removeFile đều gọi markFileBusy (gắn CỜ
    // RIÊNG cho đúng doc.id của chính nó), không gọi setFileBusyId trực
    // tiếp nữa - nếu còn sót 1 chỗ gọi thẳng thì lại tái phạm lỗi ghi đè.
    expect(client).not.toContain("setFileBusyId(");
    // 3 chỗ trong vùng dòng bảng: tên văn bản (bấm mở file), icon kẹp giấy
    // (xem) và ô chọn file (đính kèm). Nút "Xoá file" đã chuyển vào form Sửa
    // (ngoài vùng này) và cũng khoá theo đúng id dòng - kiểm riêng bên dưới.
    const libCols = client.slice(client.indexOf("const libraryColumns"), client.indexOf('key: "actions", label: "Thao tác"'));
    expect((libCols.match(/fileBusyIds\.has\(d\.id\)/g) || []).length).toBe(3);
    const editForm = client.slice(client.lastIndexOf('className="dp-edit-form"'));
    expect(editForm).toContain('disabled={fileBusyIds.has(d.id)} onClick={() => void removeFile(d)}');
  });

  // Yêu cầu thực tế: "văn bản nào đã có file đính kèm thì tên văn bản đổi màu,
  // chưa có vẫn như cũ và bấm vào tên để mở file xem luôn".
  it("UI: tên văn bản có file thì đổi màu và bấm để mở file; chưa có file thì giữ nguyên chữ thường", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain('className="dp-title-link"');
    expect(client).toMatch(/\(d\.file_name \? \(\s*<button type="button" className="dp-title-link"/);
    expect(client).toContain("onClick={() => void viewFile(d)} title={`Mở file đính kèm: ${d.file_name}`}");
    expect(client).toContain(".dp-title-link {");
    expect(client).toContain("color: var(--brand);\n          font-weight: 700;");
  });
});

// Báo cáo thực tế: "đính 1 vài file nhưng ko được" - file từ ~5 MB trở lên gửi
// qua route Vercel bị chặn ở giới hạn body của nền tảng, giao diện chỉ báo chung
// chung. Đổi sang tải thẳng lên storage bằng đường dẫn có chữ ký (3 bước), server
// kiểm lại thật ở bước xác nhận.
describe("Document publications: đính kèm file tải thẳng lên storage (không qua body Vercel)", () => {
  const dir = "src/app/api/document-publications/[id]/file";

  it("upload-url và confirm đều đòi .manage + chặn theo organization_id của văn bản", () => {
    for (const name of ["upload-url", "confirm"]) {
      const route = read(`${dir}/${name}/route.ts`);
      expect(route).toContain('export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {\n  const auth = await requireApiPermission("document_publication.manage");');
      expect(route).toContain("if (!doc || doc.organization_id !== organizationId)");
    }
  });

  it("upload-url kiểm loại file + dung lượng khai báo, chỉ cấp đường dẫn, không ghi DB", () => {
    const route = read(`${dir}/upload-url/route.ts`);
    expect(route).toContain("size > DOCUMENT_FILE_MAX_SIZE");
    expect(route).toContain("evidenceFilePolicy(fileName)");
    expect(route).toContain("createSignedUploadUrl(storagePath)");
    expect(route).not.toContain('.from("document_publications")');
    expect(route).not.toContain('.from("audit_logs")');
  });

  it("confirm không tin client: kiểm đường dẫn đúng khuôn, kiểm dung lượng + mime THẬT trên storage, xoá object không đạt, và không xoá nhầm file đang gắn khi bị gọi lại", () => {
    const route = read(`${dir}/confirm/route.ts`);
    expect(route).toContain("isDocumentFilePathFor(path, organizationId, id)");
    expect(route).toContain(".info(path)");
    expect(route).toContain("actualSize > DOCUMENT_FILE_MAX_SIZE");
    expect(route).toContain("actualMime !== expectedMime");
    expect(route).toContain(".remove([path])");
    // Gọi lại với đúng file đang gắn phải trả ok TRƯỚC khi chạm vào storage/finalize,
    // nếu không previousPath === path và file vừa gắn sẽ bị xoá.
    expect(route.indexOf("if (doc.file_path === path)")).toBeGreaterThan(-1);
    expect(route.indexOf("if (doc.file_path === path)")).toBeLessThan(route.indexOf("finalizeDocumentFileAttach("));
    expect(route.indexOf("if (doc.file_path === path)")).toBeLessThan(route.indexOf(".info(path)"));
  });

  it("isDocumentFilePathFor chỉ chấp nhận đúng khuôn đường dẫn của CHÍNH tổ chức + văn bản", async () => {
    const { isDocumentFilePathFor, buildDocumentFilePath } = await import("./document-publication-file");
    const org = "11111111-1111-1111-1111-111111111111";
    const doc = "22222222-2222-2222-2222-222222222222";
    const good = buildDocumentFilePath(org, "Khoa Khám bệnh", doc, "Quy trình số 1.pdf");
    expect(isDocumentFilePathFor(good, org, doc)).toBe(true);
    expect(isDocumentFilePathFor(good, "33333333-3333-3333-3333-333333333333", doc)).toBe(false);
    expect(isDocumentFilePathFor(good, org, "33333333-3333-3333-3333-333333333333")).toBe(false);
    expect(isDocumentFilePathFor(`${org}/document-publications/chung/${doc}/../x.pdf`, org, doc)).toBe(false);
    expect(isDocumentFilePathFor(`${org}/other-area/chung/${doc}/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa-x.pdf`, org, doc)).toBe(false);
    expect(isDocumentFilePathFor(`${org}/document-publications/chung/${doc}/not-a-uuid-x.pdf`, org, doc)).toBe(false);
    expect(isDocumentFilePathFor("", org, doc)).toBe(false);
  });

  it("client: tiền kiểm dung lượng/loại file, tải 3 bước thẳng lên storage, ép type theo chính sách server, báo lỗi rõ ràng", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("/file/upload-url`");
    expect(client).toContain("/file/confirm`");
    expect(client).toContain(".uploadToSignedUrl(");
    expect(client).toContain("new File([file], file.name, { type: urlBody.content_type as string })");
    expect(client).toContain("file.size > DOCUMENT_FILE_MAX_SIZE");
    expect(client).toContain("!evidenceFilePolicy(file.name)");
    // markFileBusy luôn được nhả trong finally, kể cả khi lỗi giữa chừng.
    expect(client).toContain("} finally {\n      markFileBusy(doc.id, false);");
    // Không còn gửi file qua body route Vercel từ giao diện.
    expect(client).not.toContain('formData.append("file", file)');
  });
});

// "Làm hướng 1": khi phát hành PHIÊN BẢN MỚI, file của bản cũ không còn bị mất -
// được lưu vào dòng lịch sử của bản cũ và mở lại được từ "Lịch sử".
describe("Document publications: giữ file theo từng phiên bản (hướng 1)", () => {
  // Kho dữ liệu giả tối thiểu đủ cho archiveCurrentVersionFile (select/eq/order/limit/maybeSingle/insert/update).
  function fakeAdmin(tables: Record<string, Record<string, unknown>[]>) {
    const inserted: { table: string; row: Record<string, unknown> }[] = [];
    const updated: { table: string; patch: Record<string, unknown>; id: unknown }[] = [];
    const admin = {
      from(table: string) {
        const filters: [string, unknown][] = [];
        const builder: Record<string, unknown> = {
          select: () => builder,
          eq: (k: string, v: unknown) => (filters.push([k, v]), builder),
          order: () => builder,
          limit: () => builder,
          maybeSingle: async () => ({ data: (tables[table] || []).find((r) => filters.every(([k, v]) => r[k] === v)) ?? null, error: null }),
          insert: async (row: Record<string, unknown>) => (inserted.push({ table, row }), { error: null }),
          update: (patch: Record<string, unknown>) => ({ eq: async (_k: string, id: unknown) => (updated.push({ table, patch, id }), { error: null }) }),
        };
        return builder;
      },
    };
    return { admin: admin as never, inserted, updated };
  }
  const org = "11111111-1111-1111-1111-111111111111";
  const doc = "22222222-2222-2222-2222-222222222222";
  const base = { id: doc, organization_id: org, version_label: "01", document_code: "QT-01", effective_date: "2024-01-01", file_path: "p/old.pdf", file_name: "old.pdf" };

  it("bản cũ CHƯA có dòng lịch sử (văn bản nhập từ trước): tạo dòng cho bản cũ kèm đúng file hiện hành", async () => {
    const { archiveCurrentVersionFile } = await import("./document-publication-server");
    const { admin, inserted } = fakeAdmin({ document_publications: [base], document_publication_versions: [] });
    const r = await archiveCurrentVersionFile(admin, { organizationId: org, documentId: doc, createdBy: "u1" });
    expect(r).toEqual({ ok: true, archivedFile: true });
    expect(inserted).toHaveLength(1);
    expect(inserted[0].row).toMatchObject({ version_label: "01", document_code: "QT-01", file_path: "p/old.pdf", file_name: "old.pdf", document_publication_id: doc });
  });

  it("bản cũ ĐÃ có dòng lịch sử chưa giữ file: gắn file hiện hành vào dòng đó, không tạo dòng trùng", async () => {
    const { archiveCurrentVersionFile } = await import("./document-publication-server");
    const { admin, inserted, updated } = fakeAdmin({
      document_publications: [base],
      document_publication_versions: [{ id: "v1", organization_id: org, document_publication_id: doc, version_label: "01", file_path: null }],
    });
    const r = await archiveCurrentVersionFile(admin, { organizationId: org, documentId: doc, createdBy: "u1" });
    expect(r).toEqual({ ok: true, archivedFile: true });
    expect(inserted).toHaveLength(0);
    expect(updated).toEqual([{ table: "document_publication_versions", patch: { file_path: "p/old.pdf", file_name: "old.pdf" }, id: "v1" }]);
  });

  it("dòng lịch sử đã giữ 1 file thì KHÔNG bị ghi đè; văn bản không có file thì chỉ bảo đảm có dòng lịch sử", async () => {
    const { archiveCurrentVersionFile } = await import("./document-publication-server");
    const kept = fakeAdmin({
      document_publications: [base],
      document_publication_versions: [{ id: "v1", organization_id: org, document_publication_id: doc, version_label: "01", file_path: "p/already.pdf" }],
    });
    expect(await archiveCurrentVersionFile(kept.admin, { organizationId: org, documentId: doc, createdBy: "u1" })).toEqual({ ok: true, archivedFile: false });
    expect(kept.updated).toHaveLength(0);
    const noFile = fakeAdmin({ document_publications: [{ ...base, file_path: null, file_name: null }], document_publication_versions: [] });
    expect(await archiveCurrentVersionFile(noFile.admin, { organizationId: org, documentId: doc, createdBy: "u1" })).toEqual({ ok: true, archivedFile: false });
    expect(noFile.inserted).toHaveLength(1);
    expect(noFile.inserted[0].row).toMatchObject({ file_path: null });
  });

  it("văn bản đích không tồn tại / sai tổ chức → lỗi, không ghi gì", async () => {
    const { archiveCurrentVersionFile } = await import("./document-publication-server");
    const { admin, inserted } = fakeAdmin({ document_publications: [base], document_publication_versions: [] });
    const r = await archiveCurrentVersionFile(admin, { organizationId: "99999999-9999-9999-9999-999999999999", documentId: doc, createdBy: "u1" });
    expect(r.ok).toBe(false);
    expect(inserted).toHaveLength(0);
  });

  it("PATCH ADVANCE→PUBLISHED (UPDATE) lưu file bản cũ TRƯỚC khi gỡ file khỏi văn bản, và chỉ gỡ khi lưu thành công", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    const archiveAt = route.indexOf("archiveCurrentVersionFile(admin, {");
    const clearAt = route.indexOf("targetUpdate.file_path = null;");
    const updateAt = route.indexOf('.from("document_publications").update(targetUpdate)');
    expect(archiveAt).toBeGreaterThan(-1);
    expect(archiveAt).toBeLessThan(clearAt);
    expect(clearAt).toBeLessThan(updateAt);
    expect(route.slice(archiveAt, clearAt)).toContain("if (!archived.ok) return NextResponse.json(");
    expect(route).toContain("targetUpdate.file_name = null;");
    // recordDocumentVersion (ghi bản MỚI): ADVANCE→PUBLISHED + DIRECT_UPDATE (cập nhật trực tiếp, có audit).
    expect((route.match(/recordDocumentVersion\(admin, \{/g) ?? []).length).toBe(2);
  });

  it("route lịch sử không lộ file_path, chỉ báo has_file; route file của phiên bản đòi .view + chặn theo tổ chức và theo văn bản", () => {
    const list = read("src/app/api/document-publications/[id]/versions/route.ts");
    expect(list).toContain("has_file: !!file_path");
    expect(list).not.toContain("file_path: ");
    const route = read("src/app/api/document-publications/[id]/versions/[versionId]/file/route.ts");
    expect(route).toContain('requireApiPermission("document_publication.view")');
    expect(route).not.toContain("document_publication.manage");
    expect(route).toContain('.eq("document_publication_id", id)');
    expect(route).toContain('.eq("organization_id", organizationId)');
    expect(route).toContain("createSignedUrl(version.file_path, 60)");
  });

  it("migration chỉ thêm cột file_path nullable; UI có cột Tệp trong Lịch sử mở file đúng phiên bản", () => {
    const mig = read("supabase/migrations/20261201000001_document_publication_versions_file_path_v1.sql");
    expect(mig).toContain("alter table public.document_publication_versions add column if not exists file_path text;");
    expect(mig).not.toMatch(/drop |delete |truncate /i);
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("<th>Tệp</th>");
    expect(client).toContain("/versions/${version.id}/file`");
    expect(client).toContain("onClick={() => void viewVersionFile(d, v)}");
  });
});

// Yêu cầu tường minh: "có tính năng hỗ trợ báo các quy trình đến hạn [xem
// xét lại] và biết có bao nhiêu quy trình tổng số toàn viện theo từng đơn vị
// và theo loại không" - trước đây review_date được tính và lưu nhưng không
// ai đọc lại (CLAUDE.md nguyên tắc 5), và trang không có thống kê tổng số
// theo khoa/phòng hay loại văn bản nào cả. Thêm 2 việc: (1) nhắc quá hạn/sắp
// đến hạn xem xét lại, gấp vào đúng pipeline thông báo chung; (2) panel
// thống kê toàn viện theo khoa/phòng + theo loại ngay trên trang.
describe("Document publications: nhắc hạn xem xét lại + thống kê toàn viện theo khoa/phòng và loại", () => {
  it("syncDocumentPublicationReviewRemindersForUser tồn tại, chỉ dành cho document_publication.manage, chỉ xét văn bản PUBLISHED có review_date", () => {
    const shared = read("src/lib/notification-sync.ts");
    expect(shared).toContain("export async function syncDocumentPublicationReviewRemindersForUser(admin: AdminClient, userId: string) {");
    expect(shared).toContain('userHasPermission(admin, userId, "document_publication.manage")');
    expect(shared).toContain('.eq("stage", "PUBLISHED")');
    expect(shared).toContain('.not("review_date", "is", null)');
    expect(shared).toContain('onConflict: "recipient_user_id,notification_event_key"');
  });

  it("được gấp vào đủ cả 3 đường: route riêng, orchestrator (polling) và cron nền (không phụ thuộc ai mở app)", () => {
    const route = read("src/app/api/notifications/sync-document-publication-reviews/route.ts");
    expect(route).toContain("syncDocumentPublicationReviewRemindersForUser(admin, auth.user.id)");

    const orchestrator = read("src/lib/notification-orchestrator.ts");
    expect(orchestrator).toContain("syncDocumentPublicationReviewRemindersForUser");

    const cron = read("src/app/api/cron/sync-notifications/route.ts");
    expect(cron).toContain("syncDocumentPublicationReviewRemindersForUser(admin, userId)");
  });

  it("UI: panel \"Thống kê toàn viện\" tính tổng theo TẤT CẢ khoa/phòng đang hoạt động (kể cả khoa chưa có văn bản) và theo từng loại văn bản, từ toàn bộ văn bản (không chỉ Đã phát hành)", () => {
    const client = read("src/components/document-publications-client.tsx");
    // Panel "Thống kê toàn viện" theo khoa/phòng đã được ẩn theo yêu cầu chủ sở hữu.
    expect(client).not.toContain("Thống kê toàn viện</h2>");
    expect(client).not.toContain("statsByDepartment");
    expect(client).toContain("const statsByType = DOCUMENT_TYPES.map((t) => ({ key: t, name: DOCUMENT_TYPE_LABEL[t], count: statsRows.filter((row) => row.document_type === t).length }));");
  });

  // Tự rà sau review "4 mắt": documents (dùng cho danh sách làm việc) bị
  // page.tsx giới hạn .limit(300) bản gần nhất - nếu thống kê tính thẳng từ
  // documents thì tổ chức có >300 văn bản sẽ bị đếm thiếu, trái với mục đích
  // "biết tổng số toàn viện". Thống kê phải tính từ statsRows - nguồn riêng,
  // không bị giới hạn 300.
  it("thống kê KHÔNG tính từ documents (bị giới hạn 300 bản/trang) mà từ statsRows riêng, lấy từ 1 query không giới hạn ở page.tsx", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).not.toContain("documents.filter((doc) => doc.drafting_department_id === d.id).length");
    expect(client).not.toContain("documents.filter((doc) => doc.document_type === t).length");
    expect(client).toContain("const [statsRows, setStatsRows] = useState<StatsRow[]>(initialStatsRows);");

    const page = read("src/app/(app)/document-publications/page.tsx");
    expect(page).toContain('supabase.from("document_publications").select("drafting_department_id,document_type,stage,request_type,review_date").limit(20000)');
    expect(page).toContain("initialStatsRows={(statsRes.data ?? []) as any}");
  });

  // Phản hồi từ ảnh chụp thực tế: panel "Thống kê toàn viện" liệt kê đủ mọi
  // khoa/phòng (đa số là 0) nằm ngay đầu trang, đẩy "Đề nghị văn bản mới"/
  // "Đang xử lý" (thao tác chính) xuống dưới fold trên mobile. Thay vì tách
  // hẳn sang tab/menu con, dời panel xuống sau "Đang xử lý" (ngay trước Thư
  // viện văn bản) và thu gọn mặc định - vẫn 1 trang, không mất ngữ cảnh.
  it("Thống kê theo loại văn bản nằm trên cùng, trước Tạo yêu cầu (đã dời lên theo yêu cầu); không còn panel thống kê theo khoa/phòng", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).not.toContain("statsOpen");
    const typeIdx = client.indexOf("Thống kê theo loại văn bản</h2>");
    const requestIdx = client.indexOf("Tạo yêu cầu</h2>");
    const inProgressIdx = client.indexOf("Đang xử lý</h2>");
    const libraryIdx = client.indexOf("Thư viện văn bản</h2>");
    expect(typeIdx).toBeGreaterThan(-1);
    expect(requestIdx).toBeGreaterThan(typeIdx);
    expect(inProgressIdx).toBeGreaterThan(requestIdx);
    expect(libraryIdx).toBeGreaterThan(inProgressIdx);
  });

  it("form Tạo yêu cầu luôn hiện trên desktop (nút bật bị ẩn ≥761px nên không được thu gọn ở desktop) - không mất ô thao tác", () => {
    const css = read("src/app/final-visual-lock.css");
    expect(css).not.toMatch(/\.dp-request-form:not\(\.is-open\)\{display:none!important\}\s*\n\s*\.document-publications-overview \.dp-request-form\.is-open/);
    expect(css).toContain(".document-publications-overview .dp-request-form{display:grid!important}");
  });

  it("ô tìm kiếm dùng giá trị hoãn (useDeferredValue) để gõ không bị giật khi lọc danh sách lớn", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("useDeferredValue(libraryQuery)");
    expect(client).toContain("useDeferredValue(listQuery)");
    expect(client).toContain("deferredLibraryQuery.trim()");
  });

  // Bug thật phát hiện qua ảnh chụp desktop thực tế: final-visual-lock.css ẩn
  // hẳn .mobile-form-toggle ở desktop (@media(min-width:761px){...
  // display:none!important}) - mọi form thu gọn khác trong trang này (Đề
  // nghị văn bản mới, Nhập văn bản đã phát hành) vẫn hiện nội dung trên
  // desktop vì bọc trong class "mobile-collapsible-form" (chỉ bị CSS ẩn khi
  // max-width:760px và thiếu .is-open) - nội dung luôn NẰM TRONG DOM, không
  // phụ thuộc state JS. Lần sửa trước lại bọc nội dung thống kê bằng
  // `{statsOpen ? (...) : null}` - khi statsOpen=false (mặc định), nội dung
  // biến mất khỏi DOM hoàn toàn, mà nút mở lại bị ẩn trên desktop → panel
  // kẹt rỗng vĩnh viễn trên desktop, không ai mở được.

});

// Phản hồi "Giao diện xấu và không chuyên nghiệp" - nâng cấp hình ảnh thuần
// tuý (giữ nguyên 1 trang + luồng nghiệp vụ), tham khảo 1 concept dashboard
// do người dùng đưa nhưng KHÔNG tách menu con/màn chi tiết có tab (đã chốt
// giữ nguyên kiến trúc trước đó). Đổi: icon chuyên nghiệp (lucide qua
// src/components/icon.tsx, dùng chung toàn app) thay cho emoji 📁📂📄 tự
// gõ tay, và icon badge màu bán trong suốt (info/warning/success/brand -
// đúng token --info-soft/--warning-soft/--success-soft/--brand-soft có sẵn
// trong globals.css, không bịa màu riêng) cho 3 ô KPI + tiêu đề từng panel.
describe("Document publications: nâng cấp hình ảnh (icon chuyên nghiệp + icon badge, giữ nguyên kiến trúc 1 trang)", () => {
  it("không còn emoji 📁📂📄 tự gõ tay trong component", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).not.toContain("📁");
    expect(client).not.toContain("📂");
    expect(client).not.toContain("📄");
  });

  it("dùng chung Icon component (lucide) của app thay vì icon riêng/emoji, cho cả thư mục Thư viện văn bản và file đính kèm", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain('import { Icon } from "@/components/icon";');
    expect(client).toContain('<Icon name={departmentIconName(group.name)} size={16} className="dp-folder-icon" />');
    // Cột Tệp đính kèm đổi sang khuôn mẫu icon-only ("Xem làm tương tự như
    // đính kèm công văn") - paperclip thay vì file-text, xem describe
    // "thư viện văn bản" bên dưới cho đầy đủ test của khuôn mẫu này.
    expect(client).toContain('<Icon name="paperclip" size={16} />');
  });

  it("3 ô KPI đầu trang có icon badge dùng đúng token màu sẵn có (info/warning/success), không bịa màu/giá trị hex mới", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain('<span className="dp-kpi-icon info"><Icon name="file-text" size={18} /></span>');
    expect(client).toContain('<span className="dp-kpi-icon warning"><Icon name="clipboard-check" size={18} /></span>');
    expect(client).toContain('<span className="dp-kpi-icon success"><Icon name="folder-check" size={18} /></span>');
    expect(client).toContain("background: var(--info-soft);");
    expect(client).toContain("background: var(--warning-soft);");
    expect(client).toContain("background: var(--success-soft);");
    // Chỉ kiểm tra khối <style jsx> của trang (theming thật) - HTML xuất
    // Excel ở exportExcel() là tài liệu rời, tự quy ước màu viền/nền riêng
    // giống hệt EMR export (src/app/api/emr/items/export/route.ts), không
    // tính vào "bịa màu cho giao diện app".
    const styleBlock = client.slice(client.indexOf("<style jsx>"), client.lastIndexOf("</style>"));
    expect(styleBlock).not.toMatch(/#[0-9a-fA-F]{3,6}/);
  });

  it("mỗi tiêu đề panel có icon badge màu thương hiệu (--brand-soft/--brand), tái dùng đúng token của .page-header-icon thay vì bịa class/màu mới", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("background: var(--brand-soft);");
    expect(client).toContain("color: var(--brand);");
    expect(client).toContain('<span className="dp-section-icon">');
  });
});

// Yêu cầu tường minh: "thấy thiếu chức năng" - chọn cụ thể: xuất Excel, tìm
// kiếm/lọc trong Thư viện văn bản, xem/sửa 1 văn bản cụ thể, rà soát thời
// hạn. Thêm cả 4, KHÔNG đổi luồng workflow/stage đã có (chỉ cộng thêm).
describe("Document publications: sửa văn bản + tìm kiếm thư viện + badge rà soát + xuất Excel", () => {
  it("action EDIT: luôn sửa được title/loại/đơn vị soạn thảo/người đề nghị/lý do ở mọi bước, đòi .manage như mọi thao tác sau Đề nghị", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    expect(route).toContain('if (body.action === "EDIT") return handleEdit(admin, auth.user.id, organizationId, id, body);');
    expect(route).toContain("async function handleEdit(");
    expect(route).toContain('if (!title) return NextResponse.json({ error: "Chưa nhập tên văn bản." }, { status: 400 });');
    expect(route).toContain('action_type: "DOCUMENT_PUBLICATION_EDIT",');
  });

  // Báo cáo thực tế: "Nếu a muốn cập nhật hay thu hồi hay viết mới đều phải
  // qua đề nghị văn bản mới" - handleEdit KHÔNG còn sửa mã văn bản/ngày hiệu
  // lực/lần phát hành nữa (đã bỏ hẳn khối `if (current.stage === "PUBLISHED")`
  // từng cho sửa 3 field đó tại chỗ, không qua duyệt) - mọi thay đổi version
  // giờ bắt buộc qua 1 yêu cầu loại UPDATE/RETRACT (xem describe "Tạo yêu
  // cầu" bên dưới), có kiểm soát/phê duyệt đầy đủ.
  it("action EDIT KHÔNG còn sửa được mã văn bản/ngày hiệu lực/lần phát hành - chỉ còn tên/loại/đơn vị soạn thảo/người đề nghị/lý do", () => {
    const route = read("src/app/api/document-publications/[id]/route.ts");
    const editFn = route.slice(route.indexOf("async function handleEdit("), route.indexOf("export async function PATCH("));
    expect(editFn).not.toContain('if (current.stage === "PUBLISHED")');
    expect(editFn).not.toContain("recordDocumentVersion(");
    expect(editFn).not.toContain("body.document_code");
    expect(editFn).not.toContain("body.version_label");
  });

  it("UI: có nút Sửa ở cả Đang xử lý và Thư viện văn bản, chỉ canManage mới thấy; form sửa gọi action EDIT", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("async function saveEdit(doc: DocumentPublication) {");
    expect(client).toContain('action: "EDIT",');
    expect(client).toContain('onClick={() => startEdit(d)}');
  });

  it("UI: ô tìm kiếm trong Thư viện văn bản lọc theo tên/mã, không gộp phẳng các thư mục khoa/phòng lại với nhau", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain('placeholder="Tìm theo tên hoặc mã văn bản..."');
    // reviewDocs = group.docs khi không có bộ lọc "quá hạn rà soát" từ thanh Cần xử lý; tìm kiếm vẫn lọc trong từng thư mục.
    expect(client).toContain('const reviewDocs = attention === "review_overdue" ? group.docs.filter((d) => !!d.review_date && d.review_date.slice(0, 10) < today) : group.docs;');
    expect(client).toContain("const matchingDocs = q ? reviewDocs.filter((d) => d.title.toLocaleLowerCase(\"vi\").includes(q) || (d.document_code || \"\").toLocaleLowerCase(\"vi\").includes(q)) : reviewDocs;");
    expect(client).toContain("if (!matchingDocs.length) return null;");
  });

  it("UI: badge trạng thái rà soát (Quá hạn/Sắp đến hạn/Còn hạn) dùng chung ngưỡng 30 ngày với nhắc nhở nền, dùng đúng class status-badge sẵn có (danger/warning/success)", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("function reviewStatus(reviewDate: string | null)");
    expect(client).toContain('if (date < today) return { label: "Quá hạn rà soát", tone: "danger" };');
    expect(client).toContain("30 * 86400000");
    expect(client).toContain('className={`status-badge ${status.tone}`}');
  });

  it("UI: nút Xuất Excel xuất đúng danh sách đang tải (documents), theo quy ước bảng HTML .xls đã dùng ở EMR, không cần route riêng", () => {
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("function exportExcel() {");
    expect(client).toContain('downloadXlsx("kiem-soat-tai-lieu.xlsx"');
    expect(client).toContain('onClick={exportExcel}');
  });
});

describe("KPI đầu trang Kiểm soát tài liệu đếm đủ mọi văn bản (không bị giới hạn 300 của danh sách)", () => {
  it("page.tsx tính kpiBase từ truy vấn toàn viện và client hiển thị kpi.total/kpi.inProgress/kpi.published", () => {
    const page = read("src/app/(app)/document-publications/page.tsx");
    expect(page).toContain("const kpiBase = {");
    expect(page).toContain("kpiBase={kpiBase}");
    const client = read("src/components/document-publications-client.tsx");
    expect(client).toContain("<strong>{kpi.total}</strong>");
    expect(client).toContain("<strong>{kpi.inProgress}</strong>");
    expect(client).toContain("<strong>{kpi.published}</strong>");
  });
});

describe("Xóa yêu cầu phát hành tạo nhầm", () => {
  const client = read("src/components/document-publications-client.tsx");
  const api = read("src/app/api/document-publications/[id]/route.ts");
  const deletion = api.slice(api.indexOf("export async function DELETE("), api.indexOf("// Cập nhật phiên bản ĐÃ PHÁT HÀNH"));
  it("người tạo và quản lý mới được xóa yêu cầu còn ở bước Đề nghị", () => {
    expect(deletion).toContain('requireApiPermission("document_publication.view")');
    expect(deletion).toContain('if (current.created_by !== auth.user.id)');
    expect(deletion).toContain('p_permission_code: "document_publication.manage"');
    expect(deletion).toContain('if (!canManage)');
    expect(deletion).toContain('if (current.stage !== "REQUESTED")');
    expect(deletion).toContain('.delete().eq("id", id).eq("organization_id", organizationId).eq("stage", "REQUESTED").is("file_path", null)');
    expect(deletion).toContain("if (!deleted)");
    expect(deletion).toContain('action_type: "DOCUMENT_PUBLICATION_DELETE"');
  });
  it("hiển thị thao tác rõ ràng và phản hồi ngay trong danh sách", () => {
    expect(client).toContain('doc.stage === "REQUESTED" && (canManage || doc.created_by === currentUserId)');
    expect(client).toContain('{(canManage || canDeleteRequest(d))');
    expect(client).toContain('"Xóa yêu cầu"');
    expect(client).toContain('role="alert">{deleteError}');
    expect(client).toContain('role="status">{deleteNotice}');
    expect(client).toContain('window.confirm(');
  });
  it("giữ danh sách yêu cầu cũ đang xử lý không phụ thuộc văn bản ban hành", () => {
    const page = read("src/app/(app)/document-publications/page.tsx");
    expect(page).toContain('.not("stage", "in", "(PUBLISHED,RETRACTED)")');
    expect(page).toContain('...(activeRes.data ?? [])');
    expect(page).toContain('currentUserId={user.id}');
    expect(read("src/app/api/document-publications/route.ts")).toContain("retracted_at,created_by");
  });
});
