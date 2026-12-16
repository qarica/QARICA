import { describe, expect, it } from "vitest";
import { parseRuleWorkbook } from "./bhyt-review-engine";

describe("P0 scoped drug ICD import guard", () => {
  it("does not flatten registrations and age qualifiers into generic ICD rules", () => {
    const result = parseRuleWorkbook([{name:"Scoped drugs",rows:[
      ["ma_thuoc","ten_thuoc","so_dang_ky","chong_chi_dinh_MA_BENH","buoc_chi_dinh_MA_BENH","gioi_tinh","tuoi_min","tuoi_max","buoc_dvkt"],
      ["40.229","Product A","REG-A","G40","","",18,"",""],
      ["40.229","Product B","REG-B","","J18","","","",""],
    ]}]);
    expect(result.rules).toEqual([]);
    expect(result.sheets).toEqual([{name:"Scoped drugs",used:false,services:0}]);
  });
  it("preserves legacy unscoped drug imports", () => {
    const result = parseRuleWorkbook([{name:"Legacy",rows:[
      ["ma_thuoc","ten_thuoc","chong_chi_dinh_MA_BENH"],
      ["40.229","Product A","G40"],
    ]}]);
    expect(result.rules).toHaveLength(1);
    expect(result.rules[0]).toMatchObject({item_code:"40.229",rule_type:"DENY",icd_prefix:"G40"});
  });
  it("does not block unrelated DVKT sheets in a mixed workbook", () => {
    const result = parseRuleWorkbook([
      {name:"Scoped",rows:[["ma_thuoc","ten_thuoc","so_dang_ky","chong_chi_dinh_MA_BENH"],["40.229","Product","REG-A","G40"]]},
      {name:"DVKT",rows:[["Tên DVKT","Mã DVKT","ICD chỉ định"],["Service","01.0001.0001","J18"]]},
    ]);
    expect(result.rules).toHaveLength(1);
    expect(result.rules[0]).toMatchObject({item_code:"01.0001.0001",rule_type:"ALLOW",icd_prefix:"J18"});
  });
});
