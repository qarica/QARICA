import {describe,it,expect} from "vitest";
import {parseChecklistWorkbook} from "./hsba-checklist-import";
describe("existing QTKT workbook",()=>{
 const rows=[["STT","NỘI DUNG BẢNG KIỂM",null,"CHUẨ N","TIÊU CHÍ ĐÁNH GIÁ"],[null,null,null,null,"Có"],["A","NHÓM",null,2],[null,"Tiêu chí",null,null],[null,"Theo dõi:",null,null],[],[null,"1. Nội dung tiếp"],["TỔNG KẾT"],["Ghi chú"]];
 it("reads a split original form and preserves continuation text",()=>{const a=parseChecklistWorkbook([{sheet:"Tiêu đề",data:[["BẢNG KIỂM QTKT A"]]},{sheet:"Table 2",data:rows}]);expect(a.title).toBe("BẢNG KIỂM QTKT A");expect(a.rows.map(x=>x.content)).toEqual(["Tiêu chí","Theo dõi:\n1. Nội dung tiếp"]);expect(a.warnings).toHaveLength(1);});
 it("flags declared count discrepancy rather than inventing criteria",()=>{const a=parseChecklistWorkbook([{sheet:"Table 1",data:rows.map((r,i)=>i===2?["A","NHÓM",null,3]:r)}]);expect(a.warnings.some(w=>w.includes("CHUẨN ghi 3"))).toBe(true);});
 it("rejects ambiguous or filled worksheets",()=>{expect(()=>parseChecklistWorkbook([{sheet:"1",data:rows},{sheet:"2",data:rows}])).toThrow();expect(()=>parseChecklistWorkbook([{sheet:"1",data:rows.map((r,i)=>i===3?[null,"Tiêu chí",null,null,"x"]:r)}])).toThrow();});
});
