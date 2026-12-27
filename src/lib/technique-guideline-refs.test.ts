import { describe, expect, it } from "vitest";
import { GUIDELINE_REFS, guidelineRefsFor } from "./technique-guideline-refs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("căn cứ phác đồ BYT 12/2026 ở Danh mục kỹ thuật", () => {
  it("gắn đúng dịch vụ: HbA1c, Fructosamin, albumin niệu, siêu âm ổ bụng, NS1, tiêm bao gân", () => {
    const ids = (n: string) => guidelineRefsFor(n).map((r) => r.id);
    expect(ids("Định lượng HbA1c [Máu]")).toEqual(["DM_HBA1C"]);
    expect(ids("Định lượng Fructosamin")).toEqual(["DM_FRUCTOSAMINE"]);
    expect(ids("Định lượng Albumin niệu (Microalbumin)")).toEqual(["DM_UACR"]);
    expect(ids("Siêu âm ổ bụng")).toEqual(["DM_US_ABDOMEN"]);
    expect(ids("Dengue virus NS1Ag test nhanh")).toEqual(["DENGUE_NS1"]);
    expect(ids("Tiêm bao gân gấp ngón tay")).toEqual(["TRIGGER_FINGER_INJECTION"]);
    expect(ids("Xét nghiệm đường máu mao mạch tại giường (một lần)")).toEqual(["DM_CAPILLARY"]);
    expect(ids("Tổng phân tích tế bào máu ngoại vi (bằng máy đếm laser)").sort()).toEqual(["DENGUE_CBC", "DM_CBC"]);
  });
  it("không gắn nhầm: creatinin niệu không phải creatinin máu, siêu âm tim thai không phải siêu âm tim, Clo test không phải điện giải", () => {
    expect(guidelineRefsFor("Định lượng Creatinin niệu").map((r) => r.id)).toEqual(["DM_UACR"]);
    expect(guidelineRefsFor("Siêu âm tim thai").map((r) => r.id)).toEqual([]);
    expect(guidelineRefsFor("Clo test chẩn đoán H.pylori").map((r) => r.id)).toEqual([]);
    expect(guidelineRefsFor("Phẫu thuật nội soi cắt ruột thừa")).toEqual([]);
  });
  it("không gắn căn cứ ĐTĐ vào phẫu thuật, gây mê, thủ thuật, mẫu dịch hay xét nghiệm khác chỉ trùng chữ (đã thấy trên trang thật 27/12/2026)", () => {
    const none = [
      "Phẫu thuật kết hợp xương gãy xương gót", "Nắn, bó bột gãy xương gót", "Tiêm gân gót", "Chụp X-quang xương gót thẳng nghiêng", "Gọt giác mạc đơn thuần",
      "Gây mê phẫu thuật bong võng mạc tái phát", "Laser điều trị u nguyên bào võng mạc", "Soi đáy mắt cấp cứu tại giường", "Chụp đáy mắt RETCAM",
      "Định lượng AFP (Alpha Fetoproteine) [máu]", "Định lượng Protein [dịch não tủy]", "Định lượng Albumin [thuỷ dịch]", "Thay huyết tương sử dụng albumin", "Định lượng Pre-albumin [máu]",
      "GPI (Glucose phosphate isomerase)", "Đo hoạt độ G6PD (Glucose -6 phosphat dehydrogenase) [máu]", "PET/CT đo lượng chuyển hóa glucose bán cầu não với ¹⁸FDG", "Định lượng Glucose [dịch não tủy]",
      "Nghiệm pháp dung nạp glucose đường uống 2 mẫu có định lượng insulin kèm theo", "Đo đường máu 24 giờ có định lượng Insulin", "Nghiệm pháp hạ đường huyết (không bao gồm đường máu mao mạch)",
      "Ghi điện tim cấp cứu tại giường", "Theo dõi điện tim liên tục tại giường", "Cấy máy theo dõi điện tim", "Holter điện tâm đồ",
      "Siêu âm doppler mạch máu khối u gan", "Siêu âm Doppler động mạch tử cung", "Siêu âm tim qua thực quản", "Siêu âm tim gắng sức (thảm chạy, thuốc)", "Siêu âm ổ bụng tại giường cấp cứu",
      "Lấy calci kết mạc", "Điều chỉnh tăng/giảm kali máu bằng thuốc tĩnh mạch", "Định lượng Clo [dịch]", "Định lượng Urê [dịch]", "Định lượng Creatinin [dịch]", "Nghiệm pháp chẩn đoán H.Pylory với 14C-Urea",
      "Định lượng Triglycerid [dịch chọc dò]", "Xạ hình tuyến thượng thận với ¹³¹I-Cholesterol", "Định tính Protein Bence-Jones [niệu]",
    ];
    for (const n of none) expect(guidelineRefsFor(n).map((r) => r.id), n).toEqual([]);
    expect(guidelineRefsFor("Định lượng BNP (B- Type Natriuretic Peptide) [máu]").map((r) => r.id)).toEqual(["DM_BNP"]);
    expect(guidelineRefsFor("Đo hoạt độ CK-MB (Isozym MB of Creatine kinase) [máu]").map((r) => r.id)).toEqual([]);
  });
  it("vẫn gắn đủ xét nghiệm, thăm dò trong Bảng 2.1", () => {
    const one = (n: string, id: string) => expect(guidelineRefsFor(n).map((r) => r.id), n).toEqual([id]);
    one("Định lượng Glucose [máu]", "DM_GLUCOSE"); one("Đo hoạt độ AST (GOT) [máu]", "DM_ALT_AST"); one("Định lượng Urê [máu]", "DM_UREA");
    one("Định lượng Creatinin [máu]", "DM_CREATININE"); one("Điện giải đồ (Na,K,Cl) [máu]", "DM_ELECTROLYTE"); one("Định lượng Canxi toàn phần [máu]", "DM_ELECTROLYTE");
    one("Định lượng Albumin [máu]", "DM_ALBUMIN_PROTEIN"); one("Định lượng Protein toàn phần [máu]", "DM_ALBUMIN_PROTEIN"); one("Định lượng Insulin bằng kỹ thuật miễn dịch phóng xạ", "DM_INSULIN_CPEPTIDE");
    one("Định lượng C-Peptid [máu]", "DM_INSULIN_CPEPTIDE"); one("Định lượng Triglycerid [máu]", "DM_LIPID"); one("Định lượng LDL-C (Low density lipoprotein Cholesterol) [máu]", "DM_LIPID");
    one("Đo hoạt độ CK (Creatine kinase) [máu]", "DM_ABI_CK"); one("Đo chỉ số ABI (chỉ số cổ chân/cánh tay)", "DM_ABI_CK"); one("Điện tim thường", "DM_ECG");
    one("Siêu âm doppler tim, van tim", "DM_ECHO_DOPPLER"); one("Doppler động mạch cảnh, Doppler xuyên sọ", "DM_ECHO_DOPPLER"); one("Siêu âm Doppler động mạch, tĩnh mạch chi dưới", "DM_ECHO_DOPPLER");
    one("Soi đáy mắt trực tiếp", "DM_FUNDUS"); one("Chụp đáy mắt không huỳnh quang", "DM_FUNDUS"); one("Định lượng MAU (Micro Albumin Urine) [niệu]", "DM_UACR");
    one("Định lượng Protein [niệu]", "DM_UACR"); one("Đường máu mao mạch", "DM_CAPILLARY"); one("Chụp X-quang ngực thẳng", "DM_CHEST_XRAY");
  });
  it("mỗi căn cứ ghi số trang, mã quy tắc nêu kèm có trong danh mục quy tắc BHYT", () => {
    const codes = new Set(buildRuleCatalog().map((r) => r.code));
    for (const r of GUIDELINE_REFS) {
      expect(r.clause, r.id).toMatch(/trang \d+/);
      if (r.rule) for (const c of r.rule.split(", ")) expect(codes.has(c), `${r.id}: ${c}`).toBe(true);
    }
  });
});
