import { describe, expect, it } from "vitest";
import { normalizePracticeDate, parsePracticeWorkbook, practiceHeaders, validatePracticeRows } from "./practice-import";

const departments=[{id:"d1",name:"Khoa Nội"}];
const row={line:2,values:{physician_name:"Bác sĩ A",physician_code:"001",department:"Khoa Nội",role_type:"BS",case_type:"NEW_HIRE",effective_date:"01/01/2027"}};
describe("Excel hành nghề",()=>{
  it("đọc đúng mẫu, giữ mã có số 0 đầu, ngày Excel",()=>{
    const data=[practiceHeaders("registrations"),["Bác sĩ A","001","Khoa Nội","BS","NEW_HIRE",new Date("2027-01-01T00:00:00Z")]];
    expect(parsePracticeWorkbook("registrations",[{sheet:"Dữ liệu",data}])[0].values).toMatchObject({physician_code:"001",effective_date:"2027-01-01"});
    expect(()=>parsePracticeWorkbook("credentials",[{sheet:"Dữ liệu",data}])).toThrow("Không nhận diện");
    expect(()=>parsePracticeWorkbook("registrations",[{sheet:"Dữ liệu",data:[data[0],["A",1]]}])).toThrow("Text");
  });
  it("kiểm tra ngày thực",()=>{
    expect(normalizePracticeDate("1/2/2027")).toBe("2027-02-01");
    expect(()=>normalizePracticeDate("31/02/2027")).toThrow();
  });
  it("tính hạn thông qua quy tắc đang dùng và không tự đánh dấu đã đăng ký",()=>{
    const out=validatePracticeRows("registrations",[row],departments,[]);
    expect(out.inserts[0]).toMatchObject({department_id:"d1",deadline:"2027-03-02",status:"PENDING",physician_code:"001"});
    const transfer={...row,values:{...row.values,case_type:"INTERNAL_TRANSFER"}};
    expect(validatePracticeRows("registrations",[transfer],departments,[]).inserts[0].deadline).toBe("2026-12-22");
  });
  it("bỏ qua trùng trong lô và trong danh sách, không ghi đè",()=>{
    const result=validatePracticeRows("registrations",[row,{...row,line:3}],departments,[]);
    expect(result.preview.map(r=>r.status)).toEqual(["new","duplicate"]);
    expect(validatePracticeRows("registrations",[row],departments,result.inserts).inserts).toHaveLength(0);
  });
  it("từ chối khoa sai, mã vai trò giả và liên kết không khớp",()=>{
    for(const values of [{department:"Khoa sai"},{role_type:"constructor"},{credential_license_number:"ABC"}]){
      expect(validatePracticeRows("registrations",[{...row,values:{...row.values,...values}}],departments,[]).preview[0].status).toBe("error");
    }
  });
  it("không cho import quyết định đã ký; giữ số GPHN và CCCD",()=>{
    const cred={line:2,values:{full_name:"Bác sĩ A",department:"Khoa Nội",license_number:"001",national_id:"012345678901"}};
    const result=validatePracticeRows("credentials",[cred],departments,[]);
    expect(result.inserts[0]).toMatchObject({license_number:"001",national_id:"012345678901",decision_status:"CHUA_SOAN"});
    expect(validatePracticeRows("credentials",[{...cred,values:{...cred.values,decision_status:"DA_KY"}}],departments,[]).preview[0].status).toBe("error");
    expect(validatePracticeRows("credentials",[cred],departments,result.inserts).preview[0].status).toBe("duplicate");
  });
});
