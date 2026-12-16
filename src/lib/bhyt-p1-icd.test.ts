import { describe, expect, it } from "vitest";
import { runChecks, nameKey, type ResolverContext, type ReviewLine } from "./bhyt-review-engine";
const line = (icd: string | null, item_code = "X1"): ReviewLine => ({case_ref:"P1",department:null,icd,item_code,item_name:"Chụp CT sọ não",quantity:1,unit_price:200000,amount:200000,order_date:"2026-12-01"});
const ctx = (): ResolverContext => ({priceCeiling:new Map(),approvedDepartments:new Map(),icdRules:new Map([["x1",["S06"]]]),icdDeny:new Map([["x1",["I50"]]]),nameRules:new Map([[nameKey("Chụp CT sọ não"),{allow:["K29"],deny:["S06"]}]])});
const findings = (l: ReviewLine, c = ctx()) => runChecks([l],c).filter(f=>f.rule_code.startsWith("ICD_"));
describe("P1 diagnosis reference precedence and financial guard",()=>{
 it("does not expand code allowlist with name reference",()=>{expect(findings(line("K29")).map(f=>f.rule_code)).toEqual(["ICD_MISMATCH"]);});
 it("does not apply contradictory name denial to code-specific indication",()=>{expect(findings(line("S06.1"))).toEqual([]);});
 it("keeps explicit code denial and mismatch nonfinancial",()=>{const f=findings(line("I50.0"));expect(f.map(x=>x.rule_code).sort()).toEqual(["ICD_CONTRAINDICATED","ICD_MISMATCH"]);expect(f.every(x=>x.amount_at_risk===null)).toBe(true);});
 it("does not assign money for missing diagnosis",()=>{const f=findings(line(null));expect(f.map(x=>x.rule_code)).toEqual(["ICD_MISSING"]);expect(f[0].amount_at_risk).toBeNull();});
 it("uses name reference only when no code rule exists",()=>{expect(findings(line("K29","X2"))).toEqual([]);expect(findings(line("S06.1","X2")).map(f=>f.rule_code).sort()).toEqual(["ICD_CONTRAINDICATED","ICD_MISMATCH"]);});
 it("does not apply name allowlist when code has only denial",()=>{const c=ctx();c.icdRules.clear();expect(findings(line("S06.1"),c)).toEqual([]);});
});
