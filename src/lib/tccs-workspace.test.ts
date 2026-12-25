import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { joinNote, splitNote, chapterInfo, chaptersOf, groupName, groupOf, groupsOf, isRuleDeviation, itemResult, partLetter, partsOf, standardsOf, summarize, tierRows, TCCS_GROUP_NAMES, TCCS_DEFAULT_NOT_APPLICABLE, roundLabelOf, vnDate, type TccsItem } from "./tccs-workspace";

const item = (code: string, level: 1 | 2 | 3, p: Partial<TccsItem> = {}): TccsItem => {
  const std = code.split("-")[0];
  return { id: code, code, name: `Tiêu chí ${code}`, standardCode: std, standardName: `Tiêu chuẩn ${std}`, part: std.startsWith("8") ? "PHẦN C. TIÊU CHUẨN ĐẶC THÙ" : "PHẦN A. ĐIỀU TRỊ CHĂM SÓC", chapter: std.startsWith("8") ? "CHƯƠNG 8. TIÊU CHUẨN ĐẶC THÙ CHUYÊN KHOA" : "CHƯƠNG 1. HƯỚNG ĐẾN NGƯỜI BỆNH", level, applicable: true, leveled: "", status: "NOT_STARTED", sampleTotal: null, samplePass: null, riskFreq: "", riskConseq: "", riskLevel: "", comment: "", method: "", evidenceHint: "", dept: "", ...p };
};

describe("TCCS workspace helpers", () => {
  it("đủ tên 30 nhóm và tách mã nhóm, phần, chương", () => {
    expect(Object.keys(TCCS_GROUP_NAMES)).toHaveLength(30);
    expect(groupOf("1.1.6")).toBe("1.1");
    expect(groupName("1.1")).toBe("Chỉ dẫn, đón tiếp, hướng dẫn người bệnh");
    expect(partLetter("PHẦN B. QUẢN LÝ BỆNH VIỆN")).toBe("B");
    expect(chapterInfo("CHƯƠNG 1. HƯỚNG ĐẾN NGƯỜI BỆNH")).toMatchObject({ no: 1, title: "Chương 1: Hướng đến người bệnh" });
  });

  it("trạng thái tiêu chuẩn: chưa chấm, đang chấm, hoàn thành, có K.Đạt", () => {
    const items = [
      item("1.1.1-01", 1), item("1.1.1-02", 2),
      item("1.1.2-01", 1, { leveled: "PASS" }), item("1.1.2-02", 2),
      item("1.1.3-01", 1, { leveled: "PASS" }), item("1.1.3-02", 3, { leveled: "NA" }),
      item("1.1.4-01", 1, { leveled: "FAIL" }),
    ];
    const s = Object.fromEntries(standardsOf(items).map((x) => [x.code, x.status]));
    expect(s).toEqual({ "1.1.1": "PENDING", "1.1.2": "IN_PROGRESS", "1.1.3": "DONE", "1.1.4": "HAS_FAIL" });
  });

  it("Không áp dụng theo phạm vi kỳ được tính là K.AD, không vào mẫu số", () => {
    expect(itemResult(item("1.1.1-01", 1, { applicable: false, leveled: "PASS" }))).toBe("NA");
    const sum = summarize([item("1.1.1-01", 1, { leveled: "PASS" }), item("1.1.1-02", 1, { applicable: false })]);
    expect(sum.all).toMatchObject({ pass: 1, na: 1, total: 2 });
  });

  it("nhóm chỉ tính là đã gửi khi mọi tiêu chí áp dụng đã gửi", () => {
    const g = groupsOf(standardsOf([item("1.1.1-01", 1, { leveled: "PASS", status: "SUBMITTED" }), item("1.1.2-01", 1, { leveled: "PASS", status: "DRAFT" }), item("1.2.1-01", 1, { leveled: "PASS", status: "SUBMITTED" })]));
    expect(g.map((x) => [x.code, x.submitted])).toEqual([["1.1", false], ["1.2", true]]);
  });

  it("lệch quy tắc 80%: chấm Đạt khi mẫu đạt dưới 80%", () => {
    expect(isRuleDeviation(item("1.1.1-01", 1, { leveled: "PASS", sampleTotal: 10, samplePass: 7 }))).toBe(true);
    expect(isRuleDeviation(item("1.1.1-01", 1, { leveled: "PASS", sampleTotal: 10, samplePass: 8 }))).toBe(false);
  });

  it("xếp mức dùng chung bộ máy 5.4: đủ Mức 1 thì đạt Tiêu chuẩn", () => {
    const items = [item("1.1.1-01", 1, { leveled: "PASS" }), item("1.1.1-02", 2, { leveled: "FAIL", riskFreq: "RARE", riskConseq: "NONE" })];
    const sum = summarize(items);
    const t = tierRows(sum);
    expect(sum.rank.tier).toBe("STANDARD");
    expect(t[0].ok).toBe(true);
    expect(t[1].ok).toBe(false);
    expect(sum.low).toBe(1);
  });

  it("phần và chương gom đúng số tiêu chuẩn", () => {
    const stds = standardsOf([item("1.1.1-01", 1), item("1.1.2-01", 1), item("8.1.1-01", 1)]);
    expect(partsOf(stds).map((p) => [p.letter, p.standards])).toEqual([["A", 2], ["C", 1]]);
    expect(chaptersOf(stds).map((c) => [c.no, c.standards])).toEqual([[1, 2], [8, 1]]);
  });
});

describe("ghi chú + đề xuất khắc phục trong một ô note", () => {
  it("tách và ghép lại không mất chữ, ghi chú cũ không có mốc vẫn đọc được", () => {
    expect(splitNote("Đã có QĐ 12")).toEqual({ obs: "Đã có QĐ 12", fix: "" });
    const n = joinNote("Biển hiệu mờ", "Thay biển trước 30/1");
    expect(splitNote(n)).toEqual({ obs: "Biển hiệu mờ", fix: "Thay biển trước 30/1" });
    expect(joinNote("Chỉ ghi nhận", "  ")).toBe("Chỉ ghi nhận");
  });
});

describe("TCCS workspace wiring", () => {
  it("lối vào menu trỏ /assessments/tccs và trang đó chuyển sang /tccs toàn màn hình", () => {
    expect(readFileSync("src/lib/workspace-navigation.ts", "utf8")).toContain('href: "/tccs"');
    expect(readFileSync("src/app/(app)/assessments/tccs/page.tsx", "utf8")).toContain('redirect("/tccs")');
    expect(existsSync("src/app/(app)/tccs/[id]/page.tsx")).toBe(true);
  });
  it("lưu và gửi dùng đúng API chấm hiện có, mở kỳ dùng API tạo hồ sơ hiện có", () => {
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).toContain("/api/assessments/${round.id}/criteria");
    expect(ui).toContain('record_type: "ASSESSMENT"');
    expect(ui).toContain('round_type: "PERIODIC"');
  });
  it("người chỉ tự đánh giá chỉ thấy tiêu chí giao cho khoa mình", () => {
    const data = readFileSync("src/lib/tccs-workspace-data.ts", "utf8");
    expect(data).toContain("restricted");
    expect(data).toContain("support_department_ids");
  });
  it("danh sách kỳ không đọc cột created_at của assessment_rounds (bảng không có cột này)", () => {
    const data = readFileSync("src/lib/tccs-workspace-data.ts", "utf8");
    // created_at chỉ đọc từ hồ sơ (records) nối kèm trong cùng truy vấn, không đọc ở assessment_rounds.
    const sel = data.match(/from\("assessment_rounds"\)\s*\.select\("([^"]*)"/)?.[1] ?? "";
    expect(sel).toContain("records!inner(id,record_code,title,lifecycle_status,created_at)");
    expect(sel.replace(/records!inner\([^)]*\)/, "")).not.toContain("created_at");
  });
  it("nhãn kỳ không lặp ngày và dùng dạng dd/mm/yyyy", () => {
    expect(vnDate("2026-12-25")).toBe("25/12/2026");
    expect(roundLabelOf({ title: "Đánh giá chất lượng BV — 2026-12-25", date: "2026-12-25" })).toBe("Đánh giá chất lượng BV — 25/12/2026");
    expect(roundLabelOf({ title: "Quý IV", date: "2026-12-25", cancelled: true })).toBe("Quý IV — 25/12/2026 (đã hủy)");
    expect(roundLabelOf({ title: "Test", date: null })).toBe("Test");
  });
  it("nhóm 8.6 mặc định Không áp dụng khi mở kỳ (anh chọn 25/12/2026)", () => {
    expect(TCCS_DEFAULT_NOT_APPLICABLE).toEqual([{ prefix: "8.6.", reason: "Bệnh viện không thực hiện ghép mô" }]);
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).toContain("applyDefaultScope(j.record_id)");
    expect(ui).toContain("Vào kỳ vừa tạo");
  });
  it("Quản lý kỳ ngay trên màn đánh giá, dùng đúng API hiện có, chỉ người quản lý thấy", () => {
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).toContain('{perms.canManage ? <ManageView');
    expect(ui).toContain("/api/assessments/${round.id}/assignments");
    expect(ui).toContain("/api/assessments/${round.id}/applicability");
    expect(ui).toContain('action: "SUBMIT_REVIEW"');
    expect(ui).toContain('action: "FINALIZE", comment');
    expect(ui).toContain('"/api/record-lifecycle", { recordId: round.id, action: "CANCEL"');
    const api = readFileSync("src/app/api/assessments/[id]/applicability/route.ts", "utf8");
    expect(api).toContain('p_permission_code: "criteria.manage"');
    expect(api).toContain('["DRAFT", "IN_PROGRESS"]');
    expect(api).toContain("audit_logs");
    const page = readFileSync("src/app/(app)/tccs/workspace-page.tsx", "utf8");
    expect(page).toContain("const view = asked as TccsView");
  });
  it("khối đầu màn chấm dính khi cuộn, bảng tiêu chuẩn vừa khung", () => {
    const css = readFileSync("src/app/(app)/tccs/tccs.css", "utf8");
    expect(css).toMatch(/\.tw-sc-hd\{[^}]*position:sticky/);
    expect(css).toMatch(/\.tw-std\{table-layout:fixed;width:100%\}/);
    // ô tìm + bộ lọc cùng hàng, tiêu đề cột xuống dòng, cột phải màn chấm đứng yên
    expect(css).toMatch(/\.tw-tools select\{width:auto/);
    expect(css).toMatch(/\.tw-tbl th\{white-space:normal/);
    expect(css).toMatch(/\.tw-split\.sc>\.tw-col:last-child\{position:sticky/);
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).toContain('className="tw-split sc"');
  });
  it("nằm trong khung QARICA, style UMC, đủ chức năng (CAPA, khoa hỗ trợ, đồng bộ khoa), không trùng hồ sơ kỳ", () => {
    // Trang thuộc nhóm (app) nên dùng AppShell của QARICA (menu chính, thanh trên, tài khoản, sóng nước).
    expect(existsSync("src/app/(app)/tccs/page.tsx")).toBe(true);
    expect(existsSync("src/app/tccs/page.tsx")).toBe(false);
    const css = readFileSync("src/app/(app)/tccs/tccs.css", "utf8");
    expect(css).toMatch(/\.tw\{[^}]*--tw-blue:var\(--brand/);
    expect(css).toContain("var(--umc-r");
    // Lối vào các bộ khác ngay trên màn đánh giá (hàng nút chọn bộ); tab menu trỏ thẳng /tccs để thanh tab của khu Đánh giá luôn hiện
    expect(readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8")).toContain('aria-label="Bộ tiêu chí"');
    expect(readFileSync("src/lib/tccs-workspace-data.ts", "utf8")).toMatch(/"83TC-BYT"[\s\S]*"BV2\.0-2026"[\s\S]*"48TC-KSK-SYT"[\s\S]*"KSNK-LAO-2026"/);
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).not.toContain(`className="tw-brand"`);
    expect(ui).toContain("/capa`");
    expect(ui).toContain("Tạo CAPA cho tiêu chí này");
    expect(ui).toContain("support_department_ids: edit[c].supportIds");
    expect(ui).toContain("/sync-departments");
    expect(ui).toContain("Bước tiếp theo:");
    const panel = readFileSync("src/components/domain-workflow-panel.tsx", "utf8");
    expect(panel).toContain("Chấm và quản lý kỳ ở màn Đánh giá TCCS 01:2026");
    const old = readFileSync("src/components/assessment-criteria-client.tsx", "utf8");
    expect(old.match(/Nhận xét \/ giải trình<\/span>/g)?.length).toBe(1);
  });
  // Anh chọn "Làm cả 6" (25/12/2026): đầu trang chỉ còn hàng nút chọn bộ + nút chấm; kỳ và liên kết gom vào tab Kỳ đánh giá.
  it("đầu màn đánh giá gọn: tên menu trên thanh trên, nút chọn bộ, không còn ô Bộ/Kỳ, Thao tác kỳ, lọc Phần, khung đầu trang", () => {
    const ui = readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8");
    expect(ui).toContain('<h1 className="tw-sr-title">Đánh giá &amp; Kiểm tra</h1>');
    expect(ui).toContain('className="tw-sets"');
    expect(ui).toContain('className="tw-tabs2"');
    expect(ui).toContain("function RoundPanel(");
    expect(ui).toContain("Hiện {hidden} kỳ đã hủy");
    expect(ui).toContain('className="tw-strip"');
    expect(ui).toContain("chapterShort(c.no, c.title)");
    for (const gone of ['className="tw-head"', "Thao tác kỳ <ChevronDown", 'aria-label="Lọc theo phần"', 'aria-label="Bộ tiêu chí và kỳ đánh giá"', 'className="tw-sums"']) expect(ui).not.toContain(gone);
    const page = readFileSync("src/app/(app)/tccs/workspace-page.tsx", "utf8");
    expect(page).not.toContain("<PageHeader");
  });
});
