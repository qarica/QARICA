import { computeDeadline } from "./physician-license";

export type PracticeImportKind = "registrations" | "credentials" | "unified";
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
const unifiedFields: Field[] = [...credentialFields,
  {key:"physician_code",label:"Mã nhân viên",text:true},
  {key:"role_type",label:"Vai trò đăng ký (BS/GDTT_TK)"},
  {key:"case_type",label:"Loại hồ sơ đăng ký (NEW_HIRE/INTERNAL_TRANSFER)"},
  {key:"effective_date",label:"Ngày hiệu lực đăng ký",date:true},
  {key:"registration_notes",label:"Ghi chú đăng ký"},
];
export const practiceFields = {registrations:regFields,credentials:credentialFields,unified:unifiedFields};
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

export function validatePracticeRows(kind:Exclude<PracticeImportKind,"unified">, input:unknown, departments:Department[], existing:Existing[], credentials:Existing[]=[]){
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

export type PracticeBundle = {credential_id?:string; credential?:Record<string,unknown>; registration?:Record<string,unknown>; registration_id?:string};
export function registrationInput(input:Record<string,unknown>, departmentId:string|null, name:string, registrationDate?:string|null){
  const effective=normalizePracticeDate(clean(input.effective_date));
  const role=clean(input.role_type),type=clean(input.case_type);
  if(!departmentId)throw new Error("Chọn khoa/phòng để theo dõi đăng ký.");
  if(!["BS","GDTT_TK"].includes(role)||!["NEW_HIRE","INTERNAL_TRANSFER"].includes(type))throw new Error("Vai trò hoặc trường hợp đăng ký không hợp lệ.");
  if(clean(input.physician_code).length>200||clean(input.notes).length>2000)throw new Error("Thông tin đăng ký vượt giới hạn ký tự.");
  const registered=registrationDate?normalizePracticeDate(registrationDate):null;
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date());
  if(registered&&registered>today)throw new Error("Ngày đã đăng ký không được ở tương lai.");
  return {department_id:departmentId,physician_name:name,physician_code:clean(input.physician_code)||null,role_type:role,case_type:type,effective_date:effective,deadline:computeDeadline(effective,role,type),status:registered?"REGISTERED":"PENDING",registered_at:registered?registered+"T00:00:00+07:00":null,notes:clean(input.notes)||null};
}

/** Matching by unique exact licence and name only. Preserve existing credentials and history. */
export function validateUnifiedPracticeRows(input:unknown,departments:Department[],credentials:Existing[],registrations:Existing[]){
  if(!Array.isArray(input)||!input.length||input.length>MAX_PRACTICE_IMPORT)throw new Error("Cần 1–500 dòng dữ liệu.");
  const base=validatePracticeRows("credentials",input,departments,[]);
  const preview=base.preview, bundles:PracticeBundle[]=[];
  const seen:Existing[]=[];
  for(let i=0;i<input.length;i++){
    const row=input[i] as ImportRow, v=row.values, p=preview[i];
    if(p.status!=="new")continue;
    const parsed=validatePracticeRows("credentials",[row],departments,[]).inserts[0];
    if(!parsed){p.status="error";p.message="Hồ sơ không hợp lệ.";continue;}
    try{
      const name=normal(parsed.full_name), license=normal(parsed.license_number), nid=normal(parsed.national_id);
      const collides=(x:Existing)=>!!(license&&license===normal(x.license_number))||!!(nid&&nid===normal(x.national_id))||(name===normal(x.full_name)&&(!parsed.date_of_birth||!x.date_of_birth||parsed.date_of_birth===x.date_of_birth));
      if(seen.some(collides))throw new Error("Trùng nhân sự trong file; chỉ một dòng mỗi người.");
      seen.push(parsed);
      const matches=credentials.filter(collides);
      const existing=matches.length===1&&license&&license===normal(matches[0].license_number)&&name===normal(matches[0].full_name)?matches[0]:undefined;
      if(existing&&((nid&&normal(existing.national_id)&&nid!==normal(existing.national_id))||(parsed.date_of_birth&&existing.date_of_birth&&parsed.date_of_birth!==existing.date_of_birth)))throw new Error("Thông tin định danh khác hồ sơ hiện có; cần đối chiếu.");
      const hasReg=["physician_code","role_type","case_type","effective_date","registration_notes"].some(k=>!!clean(v[k]));
      if(matches.length&&!existing){p.status="duplicate";p.message="Nghi trùng nhân sự, cần kiểm tra; không tự liên kết.";continue;}
      const bundle:PracticeBundle=existing?{credential_id:String(existing.id)}:{credential:parsed};
      if(hasReg){
        const reg=registrationInput({...v,notes:v.registration_notes},String(parsed.department_id||"")||null,String(parsed.full_name),parsed.registration_date as string|null);
        const collision=registrations.some(r=>r.department_id===reg.department_id&&r.effective_date===reg.effective_date&&(r.credential_id===existing?.id||normal(r.physician_name)===name||(reg.physician_code&&normal(r.physician_code)===normal(reg.physician_code))));
        if(collision){p.status="duplicate";p.message="Đã có đăng ký cùng ngày hiệu lực và khoa; không ghi đè hoặc tự liên kết.";continue;}
        bundle.registration=reg;p.deadline=reg.deadline;
      }
      if(existing&&!bundle.registration){p.status="duplicate";p.message="Đã có hồ sơ nhân sự; giữ nguyên.";continue;}
      bundles.push(bundle);p.message=existing?"Thêm đăng ký vào hồ sơ hiện có":"Thêm nhân sự"+(bundle.registration?" và đăng ký":"");
    }catch(e){p.status="error";p.message=(e as Error).message;}
  }
  return {preview,bundles};
}
