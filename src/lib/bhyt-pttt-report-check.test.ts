import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { PTTT_REPORT_CODE, expandFreeText, nameCoverage, runPtttReportChecks } from "./bhyt-pttt-report-check";
import { collectSurgeryInfo } from "./bhyt-sheet-merge";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null): FindingDraft =>
  ({ line_id: l.line_id ?? null, case_ref: l.case_ref, department: l.department, rule_code, issue_type: "KHAC", risk_level: risk, item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, amount_at_risk: amount, description });
const line = (p: Partial<ReviewLine>): ReviewLine => ({ case_ref: "LK1", department: null, icd: "K35", item_code: "27.0187.0455", item_name: "Phẫu thuật nội soi cắt ruột thừa", quantity: 1, unit_price: 1, amount: 1, order_date: "2026-12-01", group_code: "8", ...p });
const run = (ls: ReviewLine[]) => runPtttReportChecks(ls, new EvidenceRecorder(), mk);

describe("tường trình (XML5) so với DVKT tính tiền", () => {
  it("khớp tên vắn tắt và cách làm thì không báo", () => {
    expect(run([line({ surgery_text: "PTNS cắt RT, gây mê NKQ", anesthesia_code: 1 })])).toEqual([]);
  });
  it("tính tiền nội soi nhưng tường trình ghi mổ mở", () => {
    const f = run([line({ surgery_text: "Mổ mở đường giữa cắt ruột thừa" })]);
    expect(f).toHaveLength(1);
    expect(f[0].rule_code).toBe(PTTT_REPORT_CODE);
    expect(PTTT_REPORT_CODE).toBe("PTTT_REPORT_MISMATCH");
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].issue_type).toBe("SAI_MA_DICH_VU");
    expect(f[0].description).toContain("mổ mở");
  });
  it("vô cảm trong tường trình khác PP_VO_CAM", () => {
    const f = run([line({ surgery_text: "PTNS cắt ruột thừa, tê tủy sống", anesthesia_code: 1 })]);
    expect(f[0].description).toContain("PP_VO_CAM ghi gây mê nhưng tường trình ghi gây tê");
  });
  it("DVKT khác hẳn mô tả thì báo; không có Bảng 5 thì chỉ ghi chưa kiểm được", () => {
    expect(run([line({ item_name: "Phẫu thuật nội soi cắt túi mật", surgery_text: "PTNS cắt ruột thừa" })])[0].description).toContain("khớp");
    const R = new EvidenceRecorder();
    expect(runPtttReportChecks([line({})], R, mk)).toEqual([]);
  });
  it("dịch vụ gây mê đi kèm và dòng không phải phẫu thuật, thủ thuật không bị so", () => {
    expect(run([line({ item_name: "Gây mê phẫu thuật nội soi cắt ruột thừa", surgery_text: "Mổ mở cắt RT" })])).toEqual([]);
    expect(run([line({ group_code: "1", item_name: "Siêu âm ổ bụng", surgery_text: "Mổ mở cắt RT" })])).toEqual([]);
  });
  it("mở rộng chữ viết tắt trong mô tả tự do", () => {
    expect(expandFreeText("ptns cắt RT").plain.join(" ")).toBe("phau thuat noi soi cat ruot thua");
    expect(nameCoverage("Phẫu thuật KHX gãy cổ xương đùi", expandFreeText("KHX cổ xương đùi")).ratio).toBeGreaterThanOrEqual(0.8);
  });
  it("gộp mô tả phẫu thuật theo MA_LK từ sheet XML5", () => {
    const info = collectSurgeryInfo([{ rows: [["MA_LK", "DIEN_BIEN_LS", "PHAU_THUAT"], ["LK1", "a", "PTNS cắt RT"], ["LK1", "b", ""], ["LK1", "c", "Khâu lỗ trocar"]] }]);
    expect(info?.label).toBe("PHAU_THUAT_XML5");
    expect(info?.byRef.get("lk1")).toBe("PTNS cắt RT | Khâu lỗ trocar");
  });
});
