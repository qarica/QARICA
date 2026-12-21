// One workbook sheet = one checklist, all rows in source order. No clinical records.
export type ImportCriterion = { group: string; content: string; category: string | null };
export const IMPORT_HEADERS = ["Nhóm tiêu chí", "Nội dung tiêu chí", "Phân loại phụ"];
export const MAX_IMPORT_ROWS = 500;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
const val = (v: unknown) => typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();

export function validateImportCriteria(input: unknown): ImportCriterion[] {
  if (!Array.isArray(input) || !input.length || input.length > MAX_IMPORT_ROWS) throw new Error("Cần từ 1 đến 500 tiêu chí.");
  const seen = new Set<string>();
  return input.map((row, i) => {
    if (!row || typeof row !== "object") throw new Error("Tiêu chí không hợp lệ.");
    const { group, content, category } = row;
    if (typeof group !== "string" || typeof content !== "string" || (category != null && typeof category !== "string")) throw new Error(`Tiêu chí ${i + 1}: nội dung phải là văn bản.`);
    const g = group.trim(), c = content.trim(), cat = category?.trim() || null;
    if (!g || g.length > 200 || !c || c.length > 500 || (cat && cat.length > 200)) throw new Error(`Tiêu chí ${i + 1}: thiếu nhóm/nội dung hoặc vượt giới hạn (nhóm 200, nội dung 500, phân loại 200 ký tự).`);
    const key = JSON.stringify([g.toLocaleLowerCase("vi"), c.toLocaleLowerCase("vi"), cat?.toLocaleLowerCase("vi")]);
    if (seen.has(key)) throw new Error(`Tiêu chí ${i + 1}: trùng tiêu chí trước đó.`);
    seen.add(key);
    return { group: g, content: c, category: cat };
  });
}
export function parseChecklistSheet(rows: unknown[][]): ImportCriterion[] {
  const header = (rows[0] ?? []).map(v => norm(val(v)));
  const expected = IMPORT_HEADERS.map(norm);
  if (header.length !== 3 || !expected.every((h,i) => header[i] === h)) throw new Error("Tiêu đề phải đúng 3 cột theo file mẫu: Nhóm tiêu chí, Nội dung tiêu chí, Phân loại phụ.");
  const parsed: ImportCriterion[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    if (!row.some(c => val(c))) continue;
    if (row.slice(3).some(c => val(c))) throw new Error(`Dòng Excel ${i+1}: có dữ liệu ngoài 3 cột cho phép.`);
    if (typeof row[0] !== "string" || typeof row[1] !== "string" || (row[2] != null && typeof row[2] !== "string")) throw new Error(`Dòng Excel ${i+1}: nhập văn bản; định dạng cột là Text.`);
    parsed.push({group:val(row[0]),content:val(row[1]),category:val(row[2])||null});
  }
  return validateImportCriteria(parsed);
}

export type ChecklistWorkbook = { rows: ImportCriterion[]; title: string; warnings: string[] };
type WorkbookSheet = { sheet: string; data: unknown[][] };
const compact = (v: unknown) => norm(val(v)).replace(/\s+/g," ").trim();

/** Recognize the hospital's existing QTKT form independently of sheet names and
 * merged-cell layout. Never import evaluation values, signatures or notes. */
export function parseChecklistWorkbook(sheets: WorkbookSheet[]): ChecklistWorkbook {
  if (sheets.length === 1 && IMPORT_HEADERS.every((h,i)=>norm(h)===norm(val(sheets[0].data[0]?.[i])))) {
    return {rows:parseChecklistSheet(sheets[0].data),title:"",warnings:[]};
  }
  const candidates=sheets.flatMap(s=>s.data.flatMap((r,i)=>{
    const headers=r.map(compact);
    const stt=headers.indexOf("stt"), content=headers.indexOf("noi dung bang kiem"), standard=headers.findIndex(v=>v.replace(/\s/g,"")==="chuan");
    return stt>=0&&content>stt&&standard>content&&headers.includes("tieu chi danh gia")?[{s,i,stt,content,standard}]:[];
  }));
  if(candidates.length!==1)throw new Error("Cần một bảng kiểm trong mỗi file: dùng mẫu 3 cột hoặc biểu mẫu QTKT có STT, NỘI DUNG BẢNG KIỂM, CHUẨN và TIÊU CHÍ ĐÁNH GIÁ.");
  const {s,i,stt,content,standard}=candidates[0];
  const allText=sheets.flatMap(x=>x.data.slice(0,5).flatMap(r=>r.map(val)));
  const title=(allText.find(v=>/^bang kiem\b/.test(compact(v)))??"").replace(/\s+/g," ").trim();
  const warnings:string[]=[], parsed:ImportCriterion[]=[];
  let group="", declared:number|null=null, count=0, done=false, blank=false;
  const flush=()=>{if(group&&declared!==null&&count!==declared)warnings.push(`${group}: CHUẨN ghi ${declared}, đọc được ${count} tiêu chí. Cần đối chiếu file gốc.`);};
  for(let j=i+1;j<s.data.length;j++){
    const r=s.data[j]??[], id=val(r[stt]), cell=val(r[content]), key=compact(id);
    if(key==="tong ket"||compact(cell)==="tong ket"){flush();done=true;break;}
    if(/^[A-Z]$/.test(id)&&cell){
      flush(); group=`${id}. ${cell}`;count=0;blank=false;
      const n=val(r[standard]);declared=/^\d+$/.test(n)?Number(n):null;
      if(declared===null)warnings.push(`${group}: không đọc được số CHUẨN.`);
      continue;
    }
    if(!group){if(cell)throw new Error(`Dòng ${j+1}: có nội dung trước nhóm tiêu chí đầu tiên.`);continue;}
    if(!cell&&!r.some(v=>val(v))){blank=true;continue;}
    if(!cell||id&&!/^\d+[.)]?$/.test(id))throw new Error(`Dòng ${j+1}: không nhận diện được tiêu chí; kiểm tra cột STT và nội dung.`);
    if(r.slice(standard).some(v=>val(v)))throw new Error(`Dòng ${j+1}: có dữ liệu ở cột đánh giá/CHUẨN; chỉ nhập bảng kiểm trắng, không nhập kết quả kiểm tra.`);
    const prev=parsed.at(-1);
    if(blank&&prev?.group===group&&/^\d+\.\s/.test(cell)&&(/:\s*$/.test(prev.content)||/\n\d+\.\s/.test(prev.content))){
      prev.content+="\n"+cell;warnings.push(`${group}: nối nội dung danh sách bị ngắt bởi dòng trống; đối chiếu bản xem trước.`);
    }else{parsed.push({group,content:cell,category:null});count++;}
    blank=false;
  }
  if(!done)throw new Error("Không tìm thấy dòng TỔNG KẾT, chưa xác nhận được đầy đủ nội dung.");
  return {rows:validateImportCriteria(parsed),title,warnings};
}
