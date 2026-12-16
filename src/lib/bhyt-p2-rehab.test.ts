import { describe, it, expect } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import type { ReviewLine } from "./bhyt-review-engine";
const code = "DVKT_REHAB_HAND_VISIT_CAP";
const line = (extra: Partial<ReviewLine> = {}): ReviewLine => ({case_ref:"A",visit_id:"A",patient_code:"P",department:null,icd:"G81",item_code:"X1",item_name:"Kỹ thuật tập tay và bàn tay cho người bệnh liệt nửa người và liệt tủy",quantity:1,unit_price:100,amount:100,order_date:"2026-01-01",exec_date:"2026-01-01",admit_date:"2026-01-01",unit_name:"lần",line_id:"1",group_code:"18",...extra});
const check = (ls: ReviewLine[]) => runDvktChecks(ls).filter(f=>f.rule_code===code);
describe("P2 hand rehabilitation",()=>{
 it("flags two sessions on same execution day without money",()=>{const f=check([line(),line({line_id:"2"})]);expect(f).toHaveLength(1);expect(f[0].amount_at_risk).toBeNull();});
 it("does not use order date as execution date",()=>{expect(check([line({quantity:2,exec_date:null})])).toEqual([]);});
 it("does not count duplicate source lines",()=>{expect(check([line(),line()])).toEqual([]);});
 it("does not count other services or drugs",()=>{expect(check([line({quantity:2,item_name:"Tập tay"}),line({line_id:"2",quantity:2,group_code:"4"})])).toEqual([]);});
 it("flags 31 distinct execution days but not 30",()=>{const ls=Array.from({length:31},(_,i)=>line({line_id:String(i),exec_date:"2026-01-"+String(i+1).padStart(2,"0")}));expect(check(ls.slice(0,30))).toEqual([]);expect(check(ls)).toHaveLength(1);});
 it("does not join mixed visit or patient identifiers",()=>{expect(check([line(),line({line_id:"2",patient_code:"P2"})])).toEqual([]);expect(check([line({quantity:2,visit_id:"B"})])).toEqual([]);});
});
