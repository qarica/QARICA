export type Cohort = "DISCHARGE" | "OUTPATIENT";
export type MorbidityRow = { department: string; code: string; name: string; count: number; warning: string };
export type MorbidityReport = { id: string; cohort: Cohort; period_label: string; period_confirmed: boolean; notes: string; source_filename: string; reported_total: number | null; rows: MorbidityRow[]; created_at: string };
export const isCohort = (v: unknown): v is Cohort => v === "DISCHARGE" || v === "OUTPATIENT";
export const MORBIDITY_HEADERS = ["Khoa phân tích", "ICD", "Tên bệnh", "Số ca", "Cảnh báo"];
export const OUTPATIENT_HEADERS = ["ICD", "Tên bệnh", "Số ca", "Cảnh báo"];
const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
export function validateMorbidityRows(value: unknown, cohort: Cohort): MorbidityRow[] {
  if (!Array.isArray(value) || !value.length || value.length > 5000) throw new Error("Cần từ 1 đến 5.000 dòng dữ liệu ICD tổng hợp.");
  const keys = new Set<string>();
  return value.map((r, i) => {
    if (!r || typeof r !== "object") throw new Error("Dòng không hợp lệ.");
    const department = str(r.department), code = str(r.code).toUpperCase(), name = str(r.name), warning = str(r.warning);
    if (!department || department.length > 200 || !/^[A-Z][0-9][0-9A-Z][0-9A-Z .+*†/-]{0,29}$/.test(code) || !name || name.length > 500 || warning.length > 1000 || !Number.isSafeInteger(r.count) || r.count < 0 || r.count > 100000000 || (cohort === "OUTPATIENT" && department !== "Khoa Khám bệnh")) throw new Error(`Dòng ${i+1}: khoa, mã ICD, tên bệnh, số ca hoặc cảnh báo không hợp lệ.`);
    const key = department.toLocaleUpperCase("vi") + "\u0000" + code;
    if (keys.has(key)) throw new Error(`Trùng khoa/mã ICD: ${department} – ${code}. Cần chuẩn hóa trước khi nhập.`);
    keys.add(key); return { department, code, name, count:r.count, warning };
  });
}
export function parseMorbiditySheets(sheets: {sheet: string; data: unknown[][]}[], cohort: Cohort) {
  const preferred = cohort === "DISCHARGE" ? "ICD chuẩn hóa" : "KKB - WHO";
  const candidates = sheets.filter(s => s.sheet === preferred);
  const selected = candidates[0] ?? (sheets.length === 1 ? sheets[0] : undefined);
  if (!selected) throw new Error(`Không tìm thấy sheet "${preferred}". Không trộn các kỳ/phạm vi thống kê.`);
  let columns:number[] = [], header = -1;
  for (let i=0;i<Math.min(15, selected.data.length);i++) {
    const row = selected.data[i].map(str);
    const find = (...names:string[]) => row.findIndex(x=>names.includes(x));
    columns = [find("Khoa phân tích"),find("ICD"),find("Tên bệnh","Tên bệnh theo HIS","Tên bệnh theo WHO"),find("Số ca","Số ca mã"),find("Cảnh báo","Lưu ý")];
    if (columns.slice(1,4).every(x=>x>=0) && (cohort==="OUTPATIENT" ? columns[0]===-1 : columns[0]>=0)) {header=i;break;}
  }
  if (header<0) throw new Error("Sai cấu trúc Excel hoặc phạm vi dữ liệu. Vui lòng dùng mẫu phù hợp.");
  const [d,c,n,q,w] = columns;
  const rows = selected.data.slice(header+1).filter(r=>r.some(v=>v!==null&&v!==undefined&&v!=="")).map(r=>({department:cohort==="OUTPATIENT"?"Khoa Khám bệnh":r[d], code:r[c],name:r[n],count:r[q],warning:w<0?"":r[w]}));
  return validateMorbidityRows(rows,cohort);
}
export function rankMorbidity(rows: MorbidityRow[], department: string) {
  const sorted=rows.filter(r=>r.department===department&&r.count>0).sort((a,b)=>b.count-a.count||a.code.localeCompare(b.code));
  const total=sorted.reduce((s,r)=>s+r.count,0); let cumulative=0;
  return {total, ranking:sorted.map((r,i)=>{cumulative+=r.count;return {...r,rank:i+1,share:r.count/total,cumulative:cumulative/total};})};
}
