import fs from "node:fs";
import { describe, it, expect } from "vitest";
import { IMPORT_HEADERS, parseChecklistSheet, validateImportCriteria } from "./hsba-checklist-import";
describe("HSBA checklist Excel import",()=>{
  it("preserves Vietnamese criteria and order",()=>{
    expect(parseChecklistSheet([IMPORT_HEADERS,["I. Lâm sàng","Tiêu chí 1",""],[],["I. Lâm sàng","Tiêu chí 2","Mã 01"]])).toEqual([{group:"I. Lâm sàng",content:"Tiêu chí 1",category:null},{group:"I. Lâm sàng",content:"Tiêu chí 2",category:"Mã 01"}]);
  });
  it("rejects missing group, duplicate, empty sheet, wrong header and extra columns",()=>{
    for(const rows of [[IMPORT_HEADERS,["","TC",null]],[IMPORT_HEADERS,["A","TC",null],["A","TC",null]],[IMPORT_HEADERS],[["Sai"],["A"]],[IMPORT_HEADERS,["A","B",null,"dữ liệu"]]]) expect(()=>parseChecklistSheet(rows)).toThrow();
  });
  it("keeps the API write permission and database import draft-only",()=>{
    const route=fs.readFileSync("src/app/api/hsba-audit/checklist-templates/import/route.ts","utf8");
    expect(route).toContain('requireApiPermission("hsba_audit.manage")');
    expect(route).toContain('callerOrganizationId');
    const file=fs.readdirSync("supabase/migrations").find(f=>f.endsWith("hsba_checklist_excel_import_v1.sql"));
    const sql=fs.readFileSync("supabase/migrations/"+file,"utf8");
    expect(sql).toContain("organization_id=v_org");
    expect(sql).toContain("status <> 'DRAFT'");
    expect(sql).toContain("Bản nháp đã có tiêu chí; không ghi đè");
    expect(sql).toContain("from public,anon,authenticated");
    expect(sql).toContain("to service_role");
    expect(sql).not.toContain("delete from");
  });
  it("round trips an actual Excel workbook",async()=>{
    const {default:write}=await import("write-excel-file/node");
    const {readSheet}=await import("read-excel-file/node");
    const {buildSheet}=await import("./xlsx-rows");
    const buf=await write([buildSheet([IMPORT_HEADERS,["Nhóm A","Tiêu chí tiếng Việt","BM.01"]],"Bảng kiểm")]).toBuffer();
    const rows=await readSheet(buf);
    expect(parseChecklistSheet(rows)).toEqual([{group:"Nhóm A",content:"Tiêu chí tiếng Việt",category:"BM.01"}]);
  });
  it("rejects invalid payloads and length",()=>{
    expect(()=>validateImportCriteria([{group:"A",content:"a".repeat(501)}])).toThrow();
    expect(()=>validateImportCriteria([{group:"A",content:1}])).toThrow();
    expect(()=>validateImportCriteria(Array(501).fill({group:"a",content:"b"}))).toThrow();
  });
});
