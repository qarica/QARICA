import { describe, expect, it } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";

// Mỗi cặp DVKT không thanh toán đồng thời: (1) bắt đúng khi cùng ngày và loại đúng dòng; (2) không bắt khi chỉ có một dịch vụ; (3) không bắt khi khác ngày.
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: name.slice(0, 8), item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const run = (l: object[]) => runDvktChecks(l as never);

// [id, tên dịch vụ A, tên dịch vụ B, dòng bị loại: "b" = B (hoặc "a"), "cheaper" = dòng giá thấp]
const PAIRS: [string, string, string, "a" | "b" | "cheaper"][] = [
  ["DOPPLER_HEART_WITH_CONTRAST_ECHO", "Siêu âm tim cản âm", "Siêu âm Doppler tim", "b"],
  ["COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA", "Nội soi đại tràng", "Gây mê khác", "b"],
  ["FNA_WITH_MGG_STAIN", "Nhuộm May-Grünwald-Giemsa", "Chọc hút kim nhỏ", "b"],
  ["BACTERIAL_AUTO_ID_AND_RESISTANCE", "Vi khuẩn nuôi cấy và định danh hệ thống tự động", "Vi khuẩn kháng thuốc hệ thống tự động", "cheaper"],
  ["EAR_MEDICATION_WITH_WAX_REMOVAL", "Lấy nút biểu bì ống tai", "Làm thuốc tai", "b"],
  ["BLADDER_WASH_WITH_CATHETER", "Đặt sonde bàng quang", "Rửa bàng quang", "b"],
  ["MASTOID_WITH_TYMPANOPLASTY", "Phẫu thuật tạo hình tai giữa", "Mở sào bào", "b"],
  ["DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY", "Phẫu thuật cắt ruột thừa", "Dẫn lưu cùng đồ Douglas", "b"],
  ["TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY", "Phẫu thuật mở sụn giáp dây thanh", "Mở khí quản", "b"],
  ["LYMPH_DISSECTION_WITH_LIVER_RESECTION", "Cắt gan nội soi", "Nạo vét hạch", "b"],
  ["LYMPH_DISSECTION_WITH_GASTRIC_SURGERY", "Phẫu thuật cắt dạ dày", "Nạo vét hạch", "b"],
  ["LYMPH_DISSECTION_WITH_OTHER_SURGERY", "Phẫu thuật cắt đại tràng", "Phẫu thuật nạo vét hạch", "b"],
  ["LYMPH_DISSECTION_WITH_OTHER_SURGERY", "Phẫu thuật cắt toàn bộ tuyến giáp", "Phẫu thuật nạo vét hạch", "b"],
  ["VESSEL_HARVEST_WITH_BYPASS", "Phẫu thuật làm cầu nối điều trị tắc động mạch mãn tính", "Phẫu thuật nội soi lấy tĩnh mạch hiển để làm cầu nối", "b"],
  ["VESSEL_HARVEST_WITH_BYPASS", "Phẫu thuật tạo thông động - tĩnh mạch để chạy thận nhân tạo", "Phẫu thuật nội soi lấy động mạch quay để làm cầu nối", "b"],
  ["NERVE_HARVEST_WITH_NERVE_GRAFT", "Phẫu thuật nối thần kinh ngoại biên", "Phẫu thuật nội soi lấy thần kinh trong phẫu thuật ghép thần kinh", "b"],
  ["NERVE_HARVEST_WITH_NERVE_GRAFT", "Chuyển hoặc ghép thần kinh bằng vi phẫu thuật", "Phẫu thuật nội soi lấy thần kinh trong phẫu thuật ghép thần kinh", "b"],
  ["INGUINAL_HERNIA_WITH_SPERMATIC_CYST", "Cắt nang thừng tinh một bên", "Phẫu thuật thoát vị bẹn", "b"],
  ["LAPAROTOMY_WITH_ULCER_REPAIR", "Khâu lỗ thủng dạ dày", "Mở bụng thăm dò", "b"],
  ["DURAL_REPAIR_WITH_BRAIN_TUMOR", "Phẫu thuật u não", "Vá màng cứng", "cheaper"],
  ["JOINT_ASPIRATION_INJECTION_CO_TAY", "Hút dịch khớp cổ tay", "Tiêm khớp cổ tay", "b"],
  ["JOINT_ASPIRATION_INJECTION_HANG", "Hút dịch khớp háng", "Tiêm khớp háng", "b"],
  ["URETEROSCOPIC_LITHOTRIPSY_WITH_JJ", "Nội soi tán sỏi niệu quản", "Đặt sonde JJ", "b"],
  ["BONE_GRAFT_WITH_OSTEOSYNTHESIS", "Kết hợp xương", "Ghép xương", "cheaper"],
  ["VALVE_TRICUSPID_WITH_OTHER_CARDIAC", "Thay van ba lá", "Thay van hai lá", "cheaper"],
  ["CABG_WITH_OTHER_CARDIAC", "Bắc cầu động mạch vành", "Thay van tim", "cheaper"],
  ["PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY", "Nối tụy ruột", "Cắt thân đuôi tụy", "b"],
  ["ENTROPION_WITH_ANESTHESIA", "Phẫu thuật quặm", "Gây mê", "b"],
  ["BURN_SURGERY_WITH_BURN_DRESSING", "Rạch hoại tử bỏng", "Thay băng bỏng", "b"],
  ["XRAY_SHOULDER_TWO_VIEWS", "Chụp X-quang khớp vai thẳng", "Chụp X-quang khớp vai nghiêng", "b"],
  ["DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION", "Đặt stent động mạch vành", "Chụp động mạch vành", "b"],
  ["THROMBUS_ASPIRATION_WITH_STENTING", "Nong và đặt stent động mạch vành", "Hút huyết khối", "b"],
  ["IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION", "Phẫu thuật cắt bè củng giác mạc", "Phẫu thuật cắt mống mắt chu biên", "b"],
  ["KERATOMETRY_WITH_IOL_POWER_MEASUREMENT", "Đo công suất thể thủy tinh nhân tạo bằng siêu âm", "Đo khúc xạ giác mạc Javal", "b"],
  ["HYSTERECTOMY_WITH_ADNEXECTOMY", "Phẫu thuật mở bụng cắt tử cung hoàn toàn và hai phần phụ", "Phẫu thuật mở bụng cắt u buồng trứng hoặc cắt phần phụ", "b"],
  ["ESOPHAGECTOMY_WITH_JEJUNOSTOMY", "Cắt thực quản, tạo hình thực quản bằng dạ dày không mở ngực", "Mở thông hỗng tràng", "b"],
  ["RETROBULBAR_INJECTION_WITH_EYE_SURGERY", "Phẫu thuật tán nhuyễn thể thủy tinh bằng siêu âm (Phaco)", "Tiêm hậu nhãn cầu", "b"],
  ["DELIVERY_WITH_PERINEAL_REPAIR", "Đỡ đẻ thường ngôi chỏm", "Làm lại thành âm đạo, tầng sinh môn", "b"],
  ["STREPTOKINASE_WITH_PLEURAL_TAP", "Bơm streptokinase vào khoang màng phổi", "Chọc dò màng phổi", "b"],
  ["SUCTION_WITH_AIRWAY_PROCEDURE", "Đặt nội khí quản", "Hút đờm hầu họng", "b"],
];

describe("DVKT cặp không thanh toán đồng thời — mỗi cặp một test bắt đúng + không bắt nhầm", () => {
  for (const [id, a, b, drop] of PAIRS) {
    const code = `DVKT_PAIR_${id}`;
    it(code, () => {
      // Dòng B đắt hơn A một chút để "cheaper" luôn loại dòng A (giá thấp) hay B được xác định rõ: đặt A rẻ hơn.
      const timing = id === "DOPPLER_HEART_WITH_CONTRAST_ECHO" ? { admit_date: "2026-12-10", order_at: "2026-12-10T08:00:00" } : id === "LYMPH_DISSECTION_WITH_OTHER_SURGERY" ? { group_code: "8" } : {};
      const la = L(a, { item_code: "A1", unit_price: 100, amount: 100, ...timing });
      const lb = L(b, { item_code: "B1", unit_price: 300, amount: 300, ...timing });
      const f = run([la, lb]).filter((x) => x.rule_code === code);
      expect(f.length).toBe(1);
      if (id === "DOPPLER_HEART_WITH_CONTRAST_ECHO") expect(f[0].amount_at_risk).toBeNull();
      // drop "b": bỏ B (300); "cheaper": bỏ dòng giá thấp (A=100).
      expect(f[0].item_code).toBe(drop === "cheaper" ? "A1" : drop === "a" ? "A1" : "B1");
      // Chỉ có một dịch vụ → không bắt.
      expect(run([la]).map((x) => x.rule_code)).not.toContain(code);
      expect(run([lb]).map((x) => x.rule_code)).not.toContain(code);
      // Khác ngày y lệnh → không bắt.
      expect(run([la, { ...lb, order_date: "2026-12-11" }]).map((x) => x.rule_code)).not.toContain(code);
      // Khác ca → không bắt.
      expect(run([la, { ...lb, case_ref: "LK2" }]).map((x) => x.rule_code)).not.toContain(code);
    });
  }
  it("Nạo vét hạch cùng cắt gan/dạ dày chỉ báo bởi rule riêng, không báo trùng rule tổng quát", () => {
    for (const a of ["Phẫu thuật cắt dạ dày", "Cắt gan nội soi"]) {
      const codes = run([L(a, { item_code: "A1", unit_price: 500, amount: 500 }), L("Phẫu thuật nạo vét hạch", { item_code: "B1", unit_price: 300, amount: 300 })]).map((x) => x.rule_code);
      expect(codes.filter((c) => c.startsWith("DVKT_PAIR_LYMPH_DISSECTION")).length).toBe(1);
      expect(codes).not.toContain("DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY");
    }
  });
  it("Nạo vét hạch: không bắt nhầm dòng gây mê/hồi sức đi kèm, dịch vụ gộp 'cắt … + nạo vét hạch', hay 'Cắt chỉ' (tên thật trong danh mục kỹ thuật)", () => {
    const surgery = L("Phẫu thuật cắt túi mật", { item_code: "A1", unit_price: 500, amount: 500, group_code: "8" });
    const lymphCodes = (b: string) => run([surgery, L(b, { item_code: "B1", unit_price: 300, amount: 300 })]).map((x) => x.rule_code).filter((c) => c.startsWith("DVKT_PAIR_LYMPH_DISSECTION"));
    for (const b of ["Gây mê phẫu thuật nạo vét hạch cổ", "Hồi sức phẫu thuật nạo vét hạch D2"]) expect(lymphCodes(b), b).toEqual([]);
    // v2.1 (đặc tả): dòng B chỉ cần tên có "nạo vét hạch", nên dịch vụ gộp "cắt … + nạo vét hạch" đi cùng một phẫu thuật khác vẫn bị cảnh báo (chỉ cảnh báo, không tính tiền).
    for (const b of ["Phẫu thuật nội soi cắt đại tràng phải + nạo vét hạch", "Cắt thận rộng rãi + nạo vét hạch"]) expect(lymphCodes(b), b).toEqual(["DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY"]);
    // Dòng A phải là phẫu thuật (MA_NHOM 8); thủ thuật MA_NHOM 18 hoặc thiếu MA_NHOM thì không.
    expect(run([L("Phẫu thuật cắt túi mật", { item_code: "A1", group_code: "18" }), L("Nạo vét hạch cổ", { item_code: "B1" })]).map((x) => x.rule_code)).not.toContain("DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY");
    expect(run([L("Phẫu thuật cắt túi mật", { item_code: "A1" }), L("Nạo vét hạch cổ", { item_code: "B1" })]).map((x) => x.rule_code)).not.toContain("DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY");
    for (const b of ["Nạo vét hạch cổ", "Phẫu thuật nạo vét hạch D2", "Phẫu thuật nội soi nạo vét hạch cổ trong ung thư tuyến giáp"]) expect(lymphCodes(b), b).toEqual(["DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY"]);
    const light = run([L("Cắt chỉ khâu da", { item_code: "A1", unit_price: 50, amount: 50, group_code: "8" }), L("Nạo vét hạch cổ", { item_code: "B1", unit_price: 300, amount: 300 })]).map((x) => x.rule_code);
    expect(light.filter((c) => c.startsWith("DVKT_PAIR_LYMPH_DISSECTION"))).toEqual([]);
  });
  it("dòng đi kèm (Gây mê/Hồi sức/Gây tê … phẫu thuật) không bị bắt như phẫu thuật chính, trừ rule cố ý về gây mê", () => {
    const cyst = L("Cắt nang thừng tinh một bên", { item_code: "A1", unit_price: 500, amount: 500 });
    const hernia = L("Phẫu thuật điều trị thoát vị bẹn", { item_code: "B1", unit_price: 300, amount: 300 });
    const resus = L("Hồi sức phẫu thuật điều trị thoát vị bẹn 2 bên", { item_code: "B2", unit_price: 100, amount: 100 });
    const f = run([cyst, hernia, resus]).filter((x) => x.rule_code === "DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST");
    expect(f.map((x) => x.item_code)).toEqual(["B1"]);
    // Rule cố ý về gây mê vẫn hoạt động.
    const colon = run([L("Nội soi đại tràng toàn bộ", { item_code: "A1", unit_price: 500, amount: 500 }), L("Gây mê nội soi đại tràng", { item_code: "B1", unit_price: 300, amount: 300 })]);
    expect(colon.map((x) => x.rule_code)).toContain("DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA");
  });
});
