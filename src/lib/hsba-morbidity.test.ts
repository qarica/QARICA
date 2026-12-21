import {describe,it,expect} from "vitest";
import {parseMorbiditySheets,rankMorbidity,validateMorbidityRows} from "./hsba-morbidity";
const sheets=[{sheet:"ICD chuẩn hóa",data:[["Báo cáo"],["Khoa phân tích","ICD","Tên bệnh theo HIS","Số ca","Cảnh báo"],["ICU - Chống độc","I10","A",3,"mã cha"],["ICU - Chống độc","J18","B",1,null],["Nhi","J18","B",100,null]]},{sheet:"KKB - WHO",data:[["Hạng","ICD","Tên bệnh theo WHO","Số ca mã","Lưu ý"],[1,"I10","A",99,null]]}];
describe("morbidity",()=>{
 it("isolates cohorts and denominators",()=>{const r=parseMorbiditySheets(sheets,"DISCHARGE");const a=rankMorbidity(r,"ICU - Chống độc");expect(a.total).toBe(4);expect(a.ranking.map(x=>x.cumulative)).toEqual([.75,1]);expect(parseMorbiditySheets(sheets,"OUTPATIENT")[0].count).toBe(99);});
 it("rejects wrong schema and duplicates",()=>{expect(()=>parseMorbiditySheets([sheets[0]],"OUTPATIENT")).toThrow();const r=parseMorbiditySheets(sheets,"DISCHARGE");expect(()=>validateMorbidityRows([...r,r[0]],"DISCHARGE")).toThrow(/Trùng/);expect(()=>validateMorbidityRows([{...r[0],count:-1}],"DISCHARGE")).toThrow();});
 it("handles zero counts without invalid proportions",()=>{const r=parseMorbiditySheets(sheets,"DISCHARGE");expect(rankMorbidity([{...r[0],count:0}],r[0].department)).toEqual({total:0,ranking:[]});});
});
