import { describe, it, expect } from "vitest";
import { candidates, manualTopics, reviewSheets } from "./bhyt-manual-topics";
import type { ReviewLine } from "./bhyt-review-engine";

const line = (item_name: string, extra: Partial<ReviewLine> = {}) => ({
  case_ref: "SECRET", item_name, item_code: "X", quantity: 1, department: "K1", order_date: "2026-05-10", ...extra,
} as ReviewLine);
const examples: [string,ReviewLine[]][] = [
 ["3.8",[line("Tập vận động",{icd:"M47.2"})]],
 ["3.9",[line("Vận động trị liệu hô hấp")]],
 ["3.10",[line("Bó parafin"),line("Hồng ngoại")]],
 ["3.11",[line("Điện phân dẫn thuốc")]],
 ["3.13",[line("Dịch vụ ngoại trú",{visit_type:"03"})]],
 ["3.37",[line("Truyền hóa chất TM",{quantity:2})]],
 ["3.48",[line("Nội soi thực quản",{icd:"I50"})]],
 ["3.57",[line("Lấy nút biểu bì ống tai ngoài")]],
 ["3.58",[line("Nội soi tai mũi họng")]],
 ["3.97",[line("PHCN",{service_code_column:true,item_code:"17.0001"})]],
 ["4.2",[line("Bơm thông lệ đạo")]],
 ["4.5",[line("Phẫu thuật viêm phúc mạc ruột thừa")]],
 ["4.6",[line("DV",{service_code_column:true,item_code:"10.0260.0399"})]],
 ["4.8",[line("Điều trị bằng máy kéo giãn cột sống")]],
 ["5.30",[line("CT ổ bụng")]],
 ["5.33",[line("Chụp cắt lớp vi tính sọ não không tiêm thuốc")]],
 ["6.31",[line("Đo hoạt độ CK",{group_code:"1"})]],
 ["6.36",[line("Bilirubin trực tiếp",{group_code:"1"})]],
 ["6.43",[line("Giải phẫu bệnh",{quantity:2})]],
 ["6.76",[line("Helicobacter pylori Ab test")]],
 ["7.70",[line("Iohexol",{group_code:"4"})]],
 ["7.72",[line("Tenofovir alafenamide")]],
 ["8.1",[line("Bơm kim tiêm",{visit_type:"03"})]],
 ["9.25",[line("Thuốc",{group_code:"4",order_at:"2026-05-10T08:00"}),line("XN",{group_code:"1",result_at:"2026-05-10T09:00"})]],
 ["9.46",[line("Điện châm",{quantity:3,treat_days:2})]],
 ["T78:43",[line("Thay băng"),line("PT",{group_code:"8"})]],
];
describe("26 bộ lọc hồ sơ trên thiết bị", () => {
  it("đủ mã và không trùng", () => {
    expect(new Set(candidates.map(c => c.id)).size).toBe(26);
    expect(candidates.map(c => c.id)).toEqual(examples.map(([id])=>id));
  });
  it.each(examples)("%s có đối chứng và không trả mã ca", (id,rows) => {
    const report = manualTopics(rows);
    expect(report.stats.some(s => s.id === id)).toBe(true);
    expect(manualTopics([...rows].reverse())).toEqual(report);
    expect(manualTopics([line("Không liên quan")]).stats).toHaveLength(0);
    expect(JSON.stringify(report)).not.toContain("SECRET");
  });
  it("không trộn hai bệnh nhân, không nhầm TDF, CK-MB hoặc vật tư đã thấy thuốc tiêm", () => {
    expect(manualTopics([line("Tenofovir disoproxil"),line("CK-MB",{group_code:"1"}),
      line("Bơm kim tiêm",{visit_type:"03"}),line("Thuốc",{group_code:"4",route:"Tiêm"})]).stats).toHaveLength(0);
    expect(manualTopics([line("Hồng ngoại",{patient_code:"1"}),line("Bó parafin",{patient_code:"2"})]).mixed).toBe(1);
  });
  it("truy về vị trí gốc mà không lộ nội dung", () => {
    const report = reviewSheets([{sheet:"SECRET",rows:[["MA_LK","MA_DICH_VU","TEN_DICH_VU"],["SECRET","DV","Bơm thông lệ đạo"]]}]);
    expect(report.stats[0].examples).toEqual(["1.2"]);
    expect(JSON.stringify(report)).not.toContain("SECRET");
  });
});
