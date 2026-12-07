import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMR_CATEGORY_FIELDS, formatSequenceStep, formatSequenceValue, parseSequenceStep, sequenceSteps, SEQUENCE_SEPARATOR, SEQUENCE_STEP_METHOD_SEPARATOR } from "./emr-categories";

// Regression for an explicit user correction: "Trình tự ký" (signing order)
// was first implemented as a plain free-text field, then the user rejected
// that design ("ko nhập freetexxt nhé") and asked for a structured, ORDERED
// sequence of role picks - "1 chọn ai, 2 chọn ai, 3 chọn ai...", reusing the
// same role list already declared for "Đối tượng thực hiện" (target_roles)
// rather than inventing a second role list. A follow-up request also asked
// for a visible count of how many signatures are in the sequence, and a
// later one noted some forms also need an official stamp ("đóng mộc") as a
// step in the signing flow - added as an extra step option, NOT to
// target_roles, since stamping is an action/step, not a performing role.
//
// Later requests refined this further: each step also picks a phương thức
// ký (Nhập liệu/Ký số/Ký điện tử/Vân tay/Đóng dấu - see
// parseSequenceStep/formatSequenceStep), and selecting "Khác" as the role
// now reveals a free-text input ("khác thì cho nhập text") - the ORIGINAL
// "no free text at all" rule only ever meant "don't make the whole role
// picker free text"; a bounded escape hatch for the one explicit "Khác"
// option is a different, later, explicit request.
//
// Further requests: "Chủ tọa" (presiding chair) added as a sequence-step
// role (meetings/minutes needing this role in the signing order), and a new
// phương thức ký added for signing via a signpad device combined with
// fingerprint auth, distinct from plain "Vân tay" (biometric auth in
// general) and plain "Ký điện tử" (not necessarily biometric) -
// "bổ sung thêm chổ phương thức ký: 'ký điện tử/Vân tay' để phân biệt với ký
// điện tử", then renamed per "Đổi ký điện tử/vân tay -> Signpad/Vân tay"
// since the device is a signpad, not an electronic signature.
describe("EMR Biểu mẫu - signing_sequence as an ordered role sequence", () => {
  const fields = EMR_CATEGORY_FIELDS.BIEU_MAU;
  const client = readFileSync("src/components/emr-category-client.tsx", "utf8");

  it("declares signing_sequence as type 'sequence', covering every target_roles option plus 'Đóng mộc' as a step-only option, plus the 3 clinical roles added later", () => {
    const signing = fields.find((f) => f.key === "signing_sequence");
    const targetRoles = fields.find((f) => f.key === "target_roles");
    expect(signing?.type).toBe("sequence");
    for (const role of targetRoles?.options ?? []) expect(signing?.options).toContain(role);
    expect(signing?.options).toContain("Đóng mộc");
    for (const role of ["Phẫu thuật viên", "BS GMHS", "Điều dưỡng trưởng", "Chủ tọa"]) expect(signing?.options).toContain(role);
    // "Đóng mộc" is a signing-flow step, not a performing role - it must
    // NOT leak into target_roles (Đối tượng thực hiện).
    expect(targetRoles?.options).not.toContain("Đóng mộc");
  });

  it("declares methodOptions (phương thức ký) for signing_sequence, including 'Signpad/Vân tay' as distinct from plain 'Ký điện tử' and plain 'Vân tay'", () => {
    const signing = fields.find((f) => f.key === "signing_sequence");
    expect(signing?.methodOptions).toEqual(["Nhập liệu", "Ký số", "Ký điện tử", "Vân tay", "Signpad/Vân tay", "Đóng dấu"]);
  });

  it("sequenceSteps()/formatSequenceValue() parse and render an ordered, numbered list - not a plain join", () => {
    const raw = ["Điều dưỡng", "Bác sĩ", "Trưởng khoa"].join(SEQUENCE_SEPARATOR);
    expect(sequenceSteps(raw)).toEqual(["Điều dưỡng", "Bác sĩ", "Trưởng khoa"]);
    expect(formatSequenceValue(raw)).toBe(`1. Điều dưỡng${SEQUENCE_SEPARATOR}2. Bác sĩ${SEQUENCE_SEPARATOR}3. Trưởng khoa`);
    expect(formatSequenceValue("")).toBe("-");
    expect(sequenceSteps(undefined)).toEqual([]);
  });

  it("parseSequenceStep()/formatSequenceStep() encode role+method in one step string, backward-compatible with plain-role data saved before this feature", () => {
    expect(parseSequenceStep("Bác sĩ")).toEqual({ role: "Bác sĩ", method: "" });
    expect(parseSequenceStep(`Bác sĩ${SEQUENCE_STEP_METHOD_SEPARATOR}Ký số`)).toEqual({ role: "Bác sĩ", method: "Ký số" });
    expect(formatSequenceStep("Bác sĩ", "")).toBe("Bác sĩ");
    expect(formatSequenceStep("Bác sĩ", "Ký số")).toBe(`Bác sĩ${SEQUENCE_STEP_METHOD_SEPARATOR}Ký số`);
  });

  it("formatSequenceValue() shows the method in parens next to the role when set, nothing extra when a step has no method (old data)", () => {
    const raw = [formatSequenceStep("Bác sĩ", "Ký số"), "Điều dưỡng"].join(SEQUENCE_SEPARATOR);
    expect(formatSequenceValue(raw)).toBe(`1. Bác sĩ (Ký số)${SEQUENCE_SEPARATOR}2. Điều dưỡng`);
  });

  it("renders a step-by-step picker in the create/edit modal: numbered rows, a role <select> per step, add/remove/reorder controls", () => {
    expect(client).toContain('f.type === "sequence"');
    expect(client).toContain('className="sequence-steps"');
    expect(client).toContain('className={`sequence-step-row${f.methodOptions ? " has-method" : ""}`}');
    expect(client).toContain('className="sequence-step-no"');
    expect(client).toContain("+ Thêm bước ký");
    expect(client).toContain("Xoá bước");
  });

  // điểm chưa đạt từ tự rà: field "sequence" không khai báo methodOptions (hiện
  // chưa có field nào khác signing_sequence, nhưng type "sequence" là
  // generic) sẽ không render <select> phương thức - CSS .sequence-step-row
  // vẫn phải tự co lại đúng 5 cột (bỏ cột method) thay vì giữ cố định 6 cột
  // khiến nút ↑/↓/Xoá bước lệch vào ô trống.
  it("the row only gets the 'has-method' CSS modifier (which reserves the method-select grid column) when the field actually declares methodOptions", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toContain(".sequence-step-row{display:grid;grid-template-columns:22px 1fr auto auto auto;gap:7px;align-items:center}");
    expect(css).toContain(".sequence-step-row.has-method{grid-template-columns:22px 1fr 1fr auto auto auto}");
  });

  it("renders a phương thức ký <select> per step when the field declares methodOptions", () => {
    expect(client).toContain("f.methodOptions ?");
    expect(client).toContain('aria-label="Phương thức ký"');
    expect(client).toContain("f.methodOptions.map((m) =>");
  });

  // "khác thì cho nhập text" - chọn "Khác" hiện ô nhập tự do, xử lý chung
  // cho mọi field "sequence" có option "Khác" (không hard-code riêng
  // signing_sequence), và vai trò đã lưu không khớp option nào (nhập tự do
  // từ trước) cũng tự nhận là đang ở chế độ "Khác" khi mở lại để sửa.
  it("selecting 'Khác' reveals a free-text input for the custom role, generic to any sequence field with a 'Khác' option", () => {
    expect(client).toContain('const hasCustomOption = (f.options || []).includes("Khác");');
    expect(client).toContain('const isKnownRole = role === "" || (f.options || []).includes(role);');
    expect(client).toContain('const selectValue = isKnownRole ? role : "Khác";');
    expect(client).toContain("const showCustomRoleInput = hasCustomOption && selectValue === \"Khác\";");
    expect(client).toContain('placeholder="Nhập vai trò..."');
  });

  // điểm chưa đạt từ tự rà: parseSequenceStep/formatSequenceStep tách chuỗi theo
  // "::" và SEQUENCE_SEPARATOR (" → ") mà không escape - nếu ô nhập tự do
  // "Khác" cho gõ nguyên 2 chuỗi này, dữ liệu sẽ bị tách sai khi đọc lại (vd
  // "BS trực::ca đêm" bị hiểu nhầm method="ca đêm"; " → " bị hiểu nhầm là
  // ranh giới sang bước ký khác). Chặn ở nguồn: ô nhập tự do lọc bỏ 2 chuỗi
  // phân tách này trước khi lưu, thay vì phải escape/unescape phức tạp.
  it("the custom-role input sanitizes out the step/method separators before saving, so free text can't corrupt the sequence encoding", () => {
    expect(client).toContain("function sanitizeCustomRole(value: string): string {");
    expect(client).toContain("onChange={(e) => updateRole(sanitizeCustomRole(e.target.value) || \"Khác\")}");
    const sanitizeCustomRole = (value: string) => value.split(SEQUENCE_STEP_METHOD_SEPARATOR).join(" ").split(SEQUENCE_SEPARATOR).join(" ").replace(/\s+/g, " ").trim();
    expect(sanitizeCustomRole(`BS trực${SEQUENCE_STEP_METHOD_SEPARATOR}ca đêm`)).toBe("BS trực ca đêm");
    expect(sanitizeCustomRole(`Khoa A${SEQUENCE_SEPARATOR}Khoa B`)).toBe("Khoa A Khoa B");
    expect(sanitizeCustomRole("Trưởng khoa")).toBe("Trưởng khoa");
    // Round-trip: the sanitized value, once saved, parses back as a single
    // plain role with no method - never splits into extra steps/garbage method.
    const saved = formatSequenceStep(sanitizeCustomRole(`BS trực${SEQUENCE_STEP_METHOD_SEPARATOR}ca đêm`), "");
    expect(sequenceSteps(saved)).toHaveLength(1);
    expect(parseSequenceStep(saved)).toEqual({ role: "BS trực ca đêm", method: "" });
  });

  it("shows a live signature count while editing, reusing sequenceSteps() rather than re-deriving the count ad hoc", () => {
    expect(client).toContain("const n = sequenceSteps(form.details[f.key]).length");
    expect(client).toContain("{n} chữ ký");
  });

  it("shows the same signature count in the read-only table column", () => {
    expect(client).toContain('f.type === "sequence"');
    expect(client).toContain("{steps.length} chữ ký");
    expect(client).toContain("formatSequenceValue(value)");
  });

  it("the server's generic sanitizeDetails() needs no special case for 'sequence' - it is stored as a trimmed string like every other non-number field", () => {
    const postRoute = readFileSync("src/app/api/emr/items/route.ts", "utf8");
    const patchRoute = readFileSync("src/app/api/emr/items/[id]/route.ts", "utf8");
    for (const route of [postRoute, patchRoute]) {
      expect(route).not.toMatch(/f\.type === "sequence"/);
    }
  });

  it("the Excel export formats sequence fields with formatSequenceValue() instead of the raw separator-joined string", () => {
    const exportRoute = readFileSync("src/app/api/emr/items/export/route.ts", "utf8");
    expect(exportRoute).toContain('if (f.type === "sequence") return formatSequenceValue(raw);');
  });
});
