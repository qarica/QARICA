"use client";

import { useState } from "react";
import { downloadXlsxSheets } from "@/lib/xlsx-browser";
import { parsePracticeWorkbook, practiceFields, practiceHeaders, type ImportRow, type PracticeImportKind, type PracticePreview } from "@/lib/practice-import";

type ImportResponse = { error?:string; preview?:PracticePreview[]; count?:number; registrations?:unknown[]; auditWarning?:boolean };
export function PracticeImportPanel({kind:initialKind,allowBoth=false,departments,onImported}:{kind:PracticeImportKind;allowBoth?:boolean;departments:{id:string;name:string}[];onImported:(rows:unknown[])=>void}){
  const [kind,setKind]=useState<PracticeImportKind>(initialKind);
  const [rows,setRows]=useState<ImportRow[]>([]);
  const [preview,setPreview]=useState<PracticePreview[]>([]);
  const [busy,setBusy]=useState(false);
  const [filename,setFilename]=useState("");
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const [committed,setCommitted]=useState(false);
  const registration=kind==="registrations";
  const valid=preview.filter(r=>r.status==="new").length;
  const duplicates=preview.filter(r=>r.status==="duplicate").length;
  const errors=preview.filter(r=>r.status==="error").length;

  async function template(){
    setError("");
    try{
      await downloadXlsxSheets("mau-quan-ly-hanh-nghe",[
        ...(allowBoth ? [
          {name:"Hồ sơ nhân sự",rows:[practiceHeaders("credentials")]},
          {name:"Đăng ký hành nghề",rows:[practiceHeaders("registrations")]},
        ] : [{name:registration?"Đăng ký hành nghề":"Hồ sơ nhân sự",rows:[practiceHeaders(kind)]}]),
        {name:"Khoa phòng",rows:[["Khoa/Phòng"],...departments.map(d=>[d.name])]},
        {name:"Hướng dẫn",rows:[["Nội dung","Quy định"],
          ["Cách nhập","Điền từ dòng 2 của sheet cần import. Không đổi thứ tự hoặc tiêu đề cột. Tối đa 500 hồ sơ/lần."],
          ...((allowBoth ? ["credentials","registrations"] as const : [kind]).map(k=>[k==="credentials"?"Bắt buộc – Hồ sơ nhân sự":"Bắt buộc – Đăng ký",practiceFields[k].filter(f=>f.required).map(f=>f.label).join("; ")])),
          ...(allowBoth ? [["Thứ tự import","Nhập Hồ sơ nhân sự trước, sau đó chọn Đăng ký hành nghề và chọn lại cùng file. Liên kết bằng số GPHN/CCHN khớp duy nhất."]] : []),
          ["Khoa/Phòng","Sao chép đúng tên từ sheet Khoa phòng."],
          ["Ngày","dd/mm/yyyy hoặc yyyy-mm-dd, hoặc ngày Excel hợp lệ."],
          ["Mã/định danh","Định dạng ô là Text trước khi nhập mã, số giấy phép, CCCD, điện thoại để giữ số 0 đầu."],
          ...(registration||allowBoth?[
            ["Vai trò","BS = Bác sĩ; GDTT_TK = Giám đốc trung tâm/Trưởng khoa"],
            ["Loại hồ sơ","NEW_HIRE = Nhân sự mới; INTERNAL_TRANSFER = Luân chuyển nội bộ"],
            ["Hạn đăng ký","Hệ thống tự tính theo quy tắc hiện tại; trạng thái Chưa đăng ký."],
            ["Liên kết","Số GPHN/CCHN phải khớp duy nhất tên hồ sơ năng lực đã có. Có thể để trống."],
          ]:[]),
          ...(!registration||allowBoth?[
            ["Loại giấy phép","GPHN / CCHN / CCHN_DUOC"],
            ["Tình trạng quyết định","CHUA_SOAN (mặc định) / DA_SOAN / LUU_HO_SO. Không nhập DA_KY."],
            ["Văn bằng, chứng chỉ và file","Bổ sung trong chi tiết hồ sơ sau khi import. Xác minh quyết định đã ký theo quy trình hiện hành."],
          ]:[]),
          ["Kiểm tra","Bản ghi nghi trùng được bỏ qua, không ghi đè. Nếu có dòng lỗi, sửa file và chọn lại trước khi lưu."],
        ]},
      ]);
    }catch(e){setError(e instanceof Error?e.message:"Không tải được mẫu.");}
  }
  async function send(mode:"preview"|"commit",data:ImportRow[]):Promise<ImportResponse>{
    const res=await fetch("/api/practice-import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,mode,rows:data})});
    const result:ImportResponse=await res.json().catch(()=>({error:"Máy chủ chưa trả kết quả. Vui lòng kiểm tra danh sách trước khi thử lại."}));
    if(result.preview)setPreview(result.preview);
    if(!res.ok||result.error)throw new Error(result.error||"Không thực hiện được yêu cầu.");
    return result;
  }
  async function choose(file:File){
    setBusy(true);setFilename(file.name);setRows([]);setPreview([]);setError("");setSuccess("");setCommitted(false);
    try{
      if(!/\.xlsx$/i.test(file.name)||file.size>5*1024*1024)throw new Error("Chọn file .xlsx không quá 5 MB.");
      const {default:readExcel}=await import("read-excel-file/browser");
      const data=parsePracticeWorkbook(kind,await readExcel(file));
      await send("preview",data);setRows(data);
    }catch(e){setError(e instanceof Error?e.message:"Không đọc được file Excel.");}finally{setBusy(false);}
  }
  async function commit(){
    if(busy||committed||!rows.length||!valid||errors)return;
    setBusy(true);setError("");
    try{
      const result=await send("commit",rows);
      setCommitted(true);setSuccess(`Đã thêm ${result.count??0} hồ sơ.${result.auditWarning?" Lưu hồ sơ thành công nhưng chưa ghi được nhật ký thao tác; cần kiểm tra với quản trị viên.":""}`);
      onImported(result.registrations??[]);
    }catch(e){setError(e instanceof Error?e.message:"Không nhập được dữ liệu.");}finally{setBusy(false);}
  }
  return <section className="panel practice-import">
    <details className="practice-import-details">
      <summary>Import hồ sơ Excel</summary>
      <div className="practice-import-body">
        <p className="subline">Tải mẫu, điền thông tin và kiểm tra trước khi lưu. Chỉ thêm hồ sơ mới, không ghi đè dữ liệu cũ.</p>
        {allowBoth && <label>Nhóm dữ liệu cần nhập<select disabled={busy} value={kind} onChange={e=>{setKind(e.target.value as PracticeImportKind);setRows([]);setPreview([]);setFilename("");setError("");setSuccess("");setCommitted(false);}}><option value="credentials">1. Hồ sơ nhân sự</option><option value="registrations">2. Đăng ký hành nghề</option></select></label>}
        {allowBoth && <p className="subline">Dùng cùng một file Excel: nhập hồ sơ nhân sự trước, sau đó chọn nhóm đăng ký hành nghề.</p>}
        <div className="practice-import-actions">
          <button type="button" className="button secondary practice-template" onClick={template} disabled={busy}>Tải mẫu Excel</button>
          <label className="button secondary practice-file">Chọn file .xlsx<input type="file" accept=".xlsx" disabled={busy} aria-label="Chọn file Excel" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void choose(file);}}/></label>
        </div>
        {filename&&<p className="practice-filename">{filename}</p>}
        {busy&&<p role="status">Đang xử lý dữ liệu…</p>}
        {error&&<p className="practice-error" role="alert">{error}</p>}
        {preview.length>0&&<div className="practice-preview">
          <div className="practice-counts"><span>Hợp lệ: <b>{valid}</b></span><span>Trùng: <b>{duplicates}</b></span><span>Lỗi: <b>{errors}</b></span></div>
          <div className="practice-preview-scroll" tabIndex={0} aria-label="Chi tiết kiểm tra từng dòng">
            {preview.map(r=><div className="practice-preview-row" key={r.line}><div><b>Dòng {r.line} · {r.name||"Chưa có tên"}</b><span>{[r.department,r.reference,r.deadline&&"Hạn: "+r.deadline.split("-").reverse().join("/")].filter(Boolean).join(" · ")}</span></div><span className={r.status==="error"?"practice-error":r.status==="duplicate"?"practice-duplicate":"practice-valid"}>{r.message}</span></div>)}
          </div>
          {errors>0&&<p className="practice-error">Sửa các dòng lỗi trong Excel và chọn lại file. Chưa lưu dữ liệu.</p>}
          {!committed&&<button type="button" className="button primary" disabled={busy||!valid||!!errors||!rows.length} onClick={commit}>Xác nhận thêm {valid} hồ sơ</button>}
        </div>}
        {success&&<p role="status" className="practice-valid">{success}</p>}
      </div>
    </details>
    <style>{`
      .practice-import{min-width:0;max-width:100%;overflow:hidden;padding:14px 16px}
      .workspace-app .practice-import .practice-import-details{border:1px solid #cfe0f7;border-radius:12px;background:var(--umc-blue,#eef5fd);min-width:0}
      .workspace-app .practice-import summary{cursor:pointer;font-weight:700;color:var(--umc-blue-ink,#172554);padding:12px 14px;min-height:44px;overflow-wrap:anywhere}
      .workspace-app .practice-import .practice-template.umc-xlsx{width:auto!important;height:auto!important;min-height:42px!important;padding:8px 12px!important;font-size:13px!important;line-height:1.25!important;color:var(--umc-blue-ink,#172554)!important;gap:6px;white-space:normal}
      .practice-import-body{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:12px;min-width:0;background:white;border-radius:0 0 12px 12px}
      .practice-import-body>*{min-width:0;max-width:100%;overflow-wrap:anywhere;margin:0}
      .practice-import-actions{display:flex;flex-wrap:wrap;gap:8px}
      .practice-import-actions .button{min-height:42px;max-width:100%;white-space:normal}
      .practice-file{position:relative;cursor:pointer}
      .practice-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
      .practice-file:focus-within{outline:2px solid #1b66af;outline-offset:2px}
      .practice-preview{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
      .practice-counts{display:flex;gap:12px;flex-wrap:wrap;background:#eef5fd;padding:10px;border-radius:8px}
      .practice-preview-scroll{max-height:340px;overflow:auto;overscroll-behavior:contain;border:1px solid #d8e1ed;border-radius:8px;min-width:0}
      .practice-preview-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;padding:10px;border-bottom:1px solid #d8e1ed;overflow-wrap:anywhere}
      .practice-preview-row:last-child{border-bottom:0}
      .practice-preview-row div{display:grid;gap:4px;min-width:0}
      .practice-error{color:#b42318}.practice-duplicate{color:#946200}.practice-valid{color:#087443}
      @media(max-width:720px){.practice-import{padding:12px}.practice-import-actions>*{flex:1 1 140px}.practice-preview-row{grid-template-columns:minmax(0,1fr)}}
    `}</style>
  </section>;
}
