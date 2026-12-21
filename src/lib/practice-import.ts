import { computeDeadline } from "./physician-license";

export type PracticeImportKind = "registrations" | "credentials";
type Field = { key: string; label: string; required?: boolean; date?: boolean; text?: boolean };
const regFields: Field[] = [
  {key:"physician_name",label:"Họ và tên bác sĩ",required:true},
  {key:"physician_code",label:"Mã nhân viên",text:true},
  {key:"department",label:"Khoa/Phòng",required:true},
  {key:"role_type",label:"Vai trò (BS/GDTT_TK)",required:true},
  {key:"case_type",label:"Loại hồ sơ (NEW_HIRE/INTERNAL_TRANSFER)",required:true},
  {key:"effective_date",label:"Ngày hiệu lực",required:true,date:true},
  {key:"credential_license_number",label:"Số GPHN/CCHN liên kết",text:true},
  {key:"notes",label:"Ghi chú"},
];
const credentialFields: Field[] = [
  {key:"full_name",label:"Họ và tên",required:true},
  {key:"department",label:"Khoa/Phòng"},
  {key:"date_of_birth",label:"Ngày sinh",date:true},
  {key:"gender",label:"Giới tính"},
  {key:"national_id",label:"CCCD (tùy chọn)",text:true},
  {key:"phone",label:"Điện thoại",text:true},
  {key:"email",label:"Email"},
  {key:"license_type",label:"Loại GPHN/CCHN (GPHN/CCHN/CCHN_DUOC)"},
  {key:"license_number",label:"Số GPHN/CCHN",text:true},
  {key:"license_issued_at",label:"Ngày cấp",date:true},
  {key:"license_issued_by",label:"Nơi cấp"},
  {key:"professional_title",label:"Chức danh chuyên môn"},
  {key:"display_title",label:"Chức danh hiển thị"},
  {key:"scope_of_practice",label:"Phạm vi hành nghề"},
  {key:"proposed_technique",label:"Kỹ thuật đề xuất"},
  {key:"registration_date",label:"Ngày đăng ký",date:true},
  {key:"decision_no",label:"Số quyết định",text:true},
  {key:"decision_signed_at",label:"Ngày ký (thông tin)",date:true},
  {key:"decision_signed_by",label:"Người ký (thông tin)"},
  {key:"decision_status",label:"Tình trạng quyết định (CHUA_SOAN/DA_SOAN/LUU_HO_SO)"},
  {key:"practice_status_note",label:"Tình trạng hành nghề"},
  {key:"license_expiry_date",label:"Hạn GPHN/CME",date:true},
  {key:"notes",label:"Ghi chú"},
];
export const practiceFields = {registrations:regFields,credentials:credentialFields};
export const MAX_PRACTICE_IMPORT = 500;
export const practiceHeaders = (kind:PracticeImportKind) => practiceFields[kind].map(f=>f.label);
export type ImportRow = {line:number; values:Record<string,string>};
export type PracticePreview = {line:number; name:string; department:string; reference:string; deadline?:string; status:"new"|"duplicate"|"error"; message:string};
type Department = {id:string;name:string};
type Existing = Record<string,unknown>;
const clean = (s:unknown) => typeof s === "string" ? s.trim() : "";
const normal = (s:unknown) => clean(s).normalize("NFC").toLocaleLowerCase("vi").replace(/\s+/g," ");
const limits = (k:string) => ["scope_of_practice","proposed_technique","notes","practice_status_note"].includes(k)?2000:200;
export function normalizePracticeDate(value:string):string {
  let v=value.trim();
  const m=v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if(m)v=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number(v.slice(0,4))<1900||Number(v.slice(0,4))>2100) throw new Error("Ngày phải là dd/mm/yyyy hoặc yyyy-mm-dd.");
  const d=new Date(v+"T00:00:00Z");
  if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==v)throw new Error("Ngày không tồn tại.");
  return v;
}

export function parsePracticeWorkbook(kind:PracticeImportKind,sheets:{sheet:string;data:unknown[][]}[]):ImportRow[]{
  const expected=practiceHeaders(kind), fields=practiceFields[kind];
  const matches=sheets.filter(s=>expected.every((h,i)=>normal(h)===normal(s.data[0]?.[i])));
  if(matches.length!==1)throw new Error("Không nhận diện đúng mẫu Excel. Tải mẫu của trang này, giữ nguyên dòng tiêu đề.");
  const data=matches[0].data, out:ImportRow[]=[];
  if(data[0].slice(expected.length).some(v=>v!=null&&String(v).trim()))throw new Error("Có cột ngoài mẫu. Vui lòng dùng đúng tiêu đề.");
  for(let i=1;i<data.length;i++){
    const cells=data[i]??[];
    if(!cells.some(v=>v!=null&&String(v).trim()))continue;
    if(out.length>=MAX_PRACTICE_IMPORT)throw new Error("Tối đa 500 dòng mỗi lần nhập.");
    if(cells.slice(fields.length).some(v=>v!=null&&String(v).trim()))throw new Error(`Dòng ${i+1}: có dữ liệu ở cột ngoài mẫu.`);
    const values:Record<string,string>={};
    fields.forEach((f,j)=>{
      const v=cells[j];
      if(v==null||v===""){values[f.key]="";return;}
      if(f.date&&v instanceof Date){values[f.key]=v.toISOString().slice(0,10);return;}
      if(typeof v!=="string")throw new Error(`Dòng ${i+1}, ${f.label}: ${f.date?"nhập ngày hoặc chữ dd/mm/yyyy":"định dạng ô là Text (văn bản) để không mất số 0 đầu"}.`);
      values[f.key]=v.trim();
    });
    out.push({line:i+1,values});
  }
  if(!out.length)throw new Error("File chưa có dòng dữ liệu.");
  return out;
}

export function validatePracticeRows(kind:PracticeImportKind, input:unknown, departments:Department[], existing:Existing[], credentials:Existing[]=[]){
  if(!Array.isArray(input)||!input.length||input.length>MAX_PRACTICE_IMPORT)throw new Error("Cần 1–500 dòng dữ liệu.");
  const fields=practiceFields[kind], preview:PracticePreview[]=[], inserts:Record<string,unknown>[]=[];
  const names=(r:Existing)=>normal(kind==="registrations"?r.physician_name:r.full_name);
  function duplicate(a:Existing,b:Existing){
    if(kind==="credentials"){
      const n=normal(a.license_number);if(n&&n===normal(b.license_number))return true;
      const id=normal(a.national_id);if(id&&id===normal(b.national_id))return true;
      // Không tự hợp nhất người trùng tên; chặn cả khi ngày sinh thiếu để người dùng kiểm tra thủ công.
      return names(a)===names(b)&&(!a.date_of_birth||!b.date_of_birth||a.date_of_birth===b.date_of_birth);
    }
    if(a.department_id!==b.department_id||a.effective_date!==b.effective_date)return false;
    const code=normal(a.physician_code);return (!!code&&code===normal(b.physician_code))||names(a)===names(b);
  }
  const seenLines=new Set<number>();
  for(const raw of input){
    const row=raw as ImportRow;
    if(!row||!Number.isSafeInteger(row.line)||row.line<2||seenLines.has(row.line)||!row.values||typeof row.values!=="object"||Array.isArray(row.values))throw new Error("Dữ liệu dòng Excel không hợp lệ.");
    seenLines.add(row.line);
    const v=row.values;
    const name=clean(v[kind==="registrations"?"physician_name":"full_name"]), dept=clean(v.department);
    const result:PracticePreview={line:row.line,name,department:dept,reference:clean(v[kind==="registrations"?"physician_code":"license_number"]),status:"error",message:""};
    try{
      const rec:Record<string,unknown>={};
      for(const f of fields){
        if(v[f.key]!=null&&typeof v[f.key]!=="string")throw new Error(`${f.label}: phải là văn bản.`);
        const val=clean(v[f.key]);
        if(f.required&&!val)throw new Error(`Thiếu ${f.label}.`);
        if(val.length>limits(f.key))throw new Error(`${f.label}: vượt giới hạn ký tự.`);
        if(f.key==="department"||f.key==="credential_license_number")continue;
        try{rec[f.key]=val?(f.date?normalizePracticeDate(val):val):null;}catch(e){throw new Error(`${f.label}: ${(e as Error).message}`);}
      }
      const matches=departments.filter(d=>normal(d.name)===normal(dept));
      if(dept&&matches.length!==1)throw new Error("Khoa/phòng không tồn tại hoặc trùng tên. Đối chiếu sheet Khoa phòng.");
      rec.department_id=dept?matches[0].id:null;
      if(kind==="registrations"){
        const role=normal(v.role_type),ct=normal(v.case_type);
        const roles:Record<string,string>={bs:"BS","bác sĩ":"BS",gdtt_tk:"GDTT_TK","gđtt / trưởng khoa":"GDTT_TK"};
        const cases:Record<string,string>={new_hire:"NEW_HIRE","nhân sự mới":"NEW_HIRE",internal_transfer:"INTERNAL_TRANSFER","luân chuyển nội bộ":"INTERNAL_TRANSFER"};
        if(!Object.prototype.hasOwnProperty.call(roles,role)||!Object.prototype.hasOwnProperty.call(cases,ct))throw new Error("Vai trò hoặc loại hồ sơ không đúng mã trong mẫu.");
        rec.role_type=roles[role];rec.case_type=cases[ct];rec.status="PENDING";
        rec.deadline=computeDeadline(String(rec.effective_date),String(rec.role_type),String(rec.case_type));
        result.deadline=String(rec.deadline);rec.credential_id=null;
        if(clean(v.credential_license_number)){
          const linked=credentials.filter(c=>normal(c.license_number)===normal(v.credential_license_number));
          if(linked.length!==1||normal(linked[0].full_name)!==normal(name))throw new Error("Số GPHN/CCHN liên kết không khớp duy nhất với tên bác sĩ.");
          rec.credential_id=linked[0].id;
        }
      }else{
        if(rec.license_type&&!["GPHN","CCHN","CCHN_DUOC"].includes(String(rec.license_type)))throw new Error("Loại GPHN/CCHN không hợp lệ.");
        rec.decision_status=rec.decision_status||"CHUA_SOAN";
        if(!["CHUA_SOAN","DA_SOAN","LUU_HO_SO"].includes(String(rec.decision_status)))throw new Error("Không được import trạng thái Đã ký; cần xác minh hồ sơ có file quyết định.");
      }
      if(existing.some(r=>duplicate(rec,r))||inserts.some(r=>duplicate(rec,r))){
        result.status="duplicate";result.message="Nghi trùng hồ sơ – bỏ qua, không ghi đè.";
      }else{
        inserts.push(rec);result.status="new";result.message="Hợp lệ";
      }
    }catch(e){result.message=(e as Error).message;}
    preview.push(result);
  }
  return {preview,inserts};
}
