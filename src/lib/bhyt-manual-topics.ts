import { normHeader } from "./technique-sources";
import { maNhomKind } from "./bhyt-ma-nhom";
import { visitKind } from "./bhyt-data-quality";
import { parseReviewLines, type ReviewLine } from "./bhyt-review-engine";
import { tagSourceRows, redactIdentifiers } from "./bhyt-file-read";
import { isLinesSheet } from "./bhyt-file-detect";

// Bộ lọc tại thiết bị cho những chuyên đề cần tài liệu ngoài file chi phí.
// Mỗi kết quả chỉ dẫn tới dòng nguồn, không xuất mã ca, người bệnh hay số tiền.
type Context = { inpatient: boolean; surgery: boolean; modalities: Map<string, Set<string>>;
  injections: Set<string>; latestResult: string; billed: number; };
type Candidate = { id: string; title: string; proof: string; re: RegExp; when?: (l: ReviewLine, c: Context) => boolean };
const modality = /^(?:bo paraf+in|hong ngoai|chuom nong|tu truong nhiet|bun khoang)\b/;
const supply = /^(?:bom kim tiem|bom tiem|kim tiem|day truyen)\b/;
const infusion = /^truyen hoa chat (?:tinh mach|tm)\b/;
const orderKey = (l: ReviewLine) => JSON.stringify([l.order_date, l.department]);
const timestamp = (s?: string | null) => !!s && /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) &&
  Number.isFinite(Date.parse(s+"Z")) && new Date(s+"Z").toISOString().slice(0,16) === s;
export const candidates: Candidate[] = [
  { id:"3.8", title:"PHCN và thoái hóa cột sống", re:/^(?:dieu tri bang nhiet|dien phan dan thuoc|keo gian cot song|tap van dong|sieu am dieu tri)\b/,
    when:l => /\bM47/i.test(l.icd ?? ""), proof:"Đọc vị trí tổn thương, mục tiêu và kế hoạch PHCN. M47 chỉ dùng để tìm hồ sơ." },
  { id:"3.9", title:"Vận động trị liệu hô hấp", re:/van dong tri lieu ho hap/, proof:"Kiểm tra chẩn đoán, giai đoạn bệnh và chỉ định trong phiếu PHCN." },
  { id:"3.10", title:"Nhiều phương thức nhiệt cùng ngày", re:modality, when:(l,c) => (c.modalities.get(l.order_date ?? "")?.size ?? 0) > 1,
    proof:"Kiểm tra cùng vùng điều trị, bệnh cột sống và mục đích từng phương thức." },
  { id:"3.11", title:"Chỉ định Đông y và PHCN", re:/^(?:dien phan dan thuoc|song ngan|tu ngoai|tu truong|dien cham)\b/, proof:"Đối chiếu từng phương pháp với hồ sơ trước thực hiện và quy trình được duyệt." },
  { id:"3.13", title:"Phạm vi ngoại trú", re:/\bngoai tru\b/, when:(_,c) => c.inpatient, proof:"Tên dịch vụ có ghi ngoại trú. Tra mã trong danh mục và quyết định giá của đơn vị." },
  { id:"3.37", title:"Nhiều lần truyền hóa chất", re:infusion, when:(_,c) => c.billed > 1, proof:"So số lần với ngày sử dụng thuốc theo phiếu thực hiện, không suy ra từ ngày cấp thuốc." },
  { id:"3.48", title:"Nội soi tiêu hóa", re:/noi soi (?:thuc quan|da day|ta trang)/, when:l => /\bI50/i.test(l.icd ?? ""), proof:"Đọc đánh giá trước nội soi và lý do thực hiện. I50 không tự xác định chống chỉ định." },
  { id:"3.57", title:"Nút biểu bì", re:/lay nut bieu bi ong tai/, proof:"Phân biệt với lấy ráy tai qua mô tả tổn thương và biên bản thủ thuật." },
  { id:"3.58", title:"Nội soi tai mũi họng", re:/noi soi (?:tai|mui|hong|tmh)\b/, proof:"Đọc triệu chứng, vị trí và phiếu nội soi. Kiểm tra phiên bản quy trình của đơn vị." },
  { id:"3.97", title:"Hồ sơ PHCN", re:/.*/, when:l => l.service_code_column === true && /^17\.\d+/.test(l.item_code), proof:"Tra đúng quy trình của mã PHCN và tình trạng tại thời điểm thực hiện trong hồ sơ gốc." },
  { id:"4.2", title:"Bơm thông lệ đạo", re:/bom thong le dao/, proof:"Đối chiếu vị trí tắc, biên bản và mã bơm thông hoặc bơm rửa." },
  { id:"4.5", title:"Phẫu thuật viêm phúc mạc ruột thừa", re:/viem phuc mac.*ruot thua/, proof:"Đối chiếu tuổi, chẩn đoán sau mổ, mô tả phẫu thuật và quyết định giá." },
  { id:"4.6", title:"Tạo thông động tĩnh mạch", re:/.*/, when:l => l.service_code_column === true && l.item_code === "10.0260.0399", proof:"Xem chỉ định chạy thận và kỹ thuật thực hiện trước khi đối chiếu 02.0201.0155, 02.0223.0155." },
  { id:"4.8", title:"Kéo giãn cột sống", re:/keo gian cot song/, proof:"Đối chiếu tổn thương, vị trí và đánh giá trước thực hiện trong bệnh án." },
  { id:"5.30", title:"CT bụng", re:/\b(?:ct|clvt|cat lop vi tinh)\b.*\bbung\b/, proof:"Đối chiếu lý do chụp và diễn biến. Không áp ngưỡng tần suất khi chưa có căn cứ." },
  { id:"5.33", title:"CT sọ não không tiêm", re:/\b(?:ct|clvt|cat lop vi tinh)\b.*so nao.*khong tiem/, proof:"Đọc lý do chụp, triệu chứng, diễn biến và phiếu chỉ định." },
  { id:"6.31", title:"Hoạt độ CK", re:/\b(?:ck|cpk)\b(?! mb)/, when:l => maNhomKind(l.group_code)==="LAB", proof:"Phân biệt CK toàn phần với CK-MB và kiểm tra mục đích xét nghiệm." },
  { id:"6.36", title:"Bilirubin", re:/\bbilirubin\b/, when:l => maNhomKind(l.group_code)==="LAB", proof:"Phân biệt chỉ tiêu trực tiếp, gián tiếp và toàn phần, kiểm tra chỉ định." },
  { id:"6.43", title:"Số mẫu giải phẫu bệnh", re:/giai phau benh|mo benh hoc/, when:l => (l.quantity ?? 0)>1, proof:"Đối chiếu phiếu nhận mẫu, số cơ quan và số block. Không đồng nhất block với mẫu." },
  { id:"6.76", title:"Kháng thể H. pylori", re:/\b(?:helicobacter|h) pylori\b.*\b(?:ab|khang the)\b|khang the.*\b(?:helicobacter|h) pylori\b/, proof:"Kiểm tra bệnh phẩm máu, phương pháp và quyết định tương đương được phê duyệt." },
  { id:"7.70", title:"Thuốc cản quang", re:/can quang|iohexol|iopromid|ioversol|iodixanol/, when:l => maNhomKind(l.group_code)==="DRUG", proof:"Tra dịch vụ thực tế và ghi chú đã bao gồm hoặc chưa bao gồm thuốc trong giá." },
  { id:"7.72", title:"Tenofovir alafenamide", re:/\btenofovir alafenamide?\b/, proof:"Tra đúng dạng muối, phối hợp, chỉ định và danh mục theo ngày sử dụng. Không đồng nhất với disoproxil." },
  { id:"8.1", title:"Vật tư tiêm truyền nội trú", re:supply, when:(l,c) => c.inpatient && !!l.department && !!l.order_date && !c.injections.has(orderKey(l)),
    proof:"Chưa thấy đường tiêm hoặc truyền cùng ngày và khoa. Kiểm tra phiếu dùng thuốc, lấy máu, cấp cứu và cấu phần giá." },
  { id:"9.25", title:"Y lệnh thuốc trước kết quả", re:/.*/, when:(l,c) => maNhomKind(l.group_code)==="DRUG" && timestamp(l.order_at) && l.order_at! < c.latestResult,
    proof:"Có kết quả cận lâm sàng muộn hơn trong lượt. Xác minh kết quả có liên quan và có bắt buộc trước y lệnh không." },
  { id:"9.46", title:"Số lượng YHCT theo ngày", re:/cham cuu|dien cham|thuy cham|xoa bop bam huyet/, when:l => !!l.treat_days && l.treat_days > 0 && (l.quantity ?? 0)>l.treat_days,
    proof:"So số lần, ngày điều trị và sổ thực hiện. Có thể có nhiều lần hợp lệ trong ngày." },
  { id:"T78:43", title:"KT144 · dịch vụ đi kèm phẫu thuật", re:/^(?:tiem bap|tiem tinh mach|truyen tinh mach|thao bot|cat chi|thay bang)\b/, when:(_,c) => c.surgery,
    proof:"Kiểm tra thời điểm, chỉ định riêng, quy trình và khoản chi thực sự đã nằm trong giá phẫu thuật." },
];

/** Một dòng chi phí khớp một chuyên đề ứng viên (dùng chung cho kết quả phía máy chủ và bộ lọc tại thiết bị). */
export type TopicMatch = { line: ReviewLine; id: string; title: string; proof: string; pos: string | undefined };

export function matchTopicCandidates(lines: ReviewLine[]) {
  const groups = new Map<string, ReviewLine[]>();
  for (const l of lines) {
    if (!l.case_ref.trim()) continue;
    const group = groups.get(l.case_ref) ?? [];
    group.push(l); groups.set(l.case_ref,group);
  }
  const matches: TopicMatch[] = [];
  let mixed = 0;
  for (const group of groups.values()) {
    if (new Set(group.map(l => l.patient_code?.trim()).filter(Boolean)).size > 1) { mixed++; continue; }
    const c: Context = { inpatient:false, surgery:false, modalities:new Map(), injections:new Set(), latestResult:"", billed:0 };
    const named = group.map(l => ({ l, name:normHeader(l.item_name ?? "") }));
    for (const {l,name} of named) {
      const kind = maNhomKind(l.group_code);
      if (visitKind(l.visit_type)==="INPATIENT") c.inpatient = true;
      if (kind==="PROCEDURE") c.surgery = true;
      if (modality.test(name) && l.order_date) {
        const set = c.modalities.get(l.order_date) ?? new Set<string>();
        set.add(name.match(modality)![0]); c.modalities.set(l.order_date,set);
      }
      if (infusion.test(name) && (l.quantity ?? 0)>0) c.billed += l.quantity!;
      if (kind==="DRUG" && /\b(tiem|truyen)\b/.test(normHeader(l.route ?? ""))) c.injections.add(orderKey(l));
      if (["LAB","IMAGING","FUNCTIONAL"].includes(kind) && timestamp(l.result_at) && l.result_at! > c.latestResult) c.latestResult=l.result_at!;
    }
    for (const {l,name} of named) {
      for (const rule of candidates) {
        if (!rule.re.test(name) || (rule.when && !rule.when(l,c))) continue;
        matches.push({ line:l, id:rule.id, title:rule.title, proof:rule.proof, pos:/^R(\d+\.\d+)-/.exec(l.line_id ?? "")?.[1] });
      }
    }
  }
  return { mixed, matches };
}

export function manualTopics(lines: ReviewLine[]) {
  const { mixed, matches } = matchTopicCandidates(lines);
  const stats = candidates.map(({id,title,proof}) => ({ id,title,proof,count:0,examples: [] as string[] }));
  for (const m of matches) {
    const stat = stats[candidates.findIndex(c => c.id === m.id)];
    stat.count++;
    if (m.pos && stat.examples.length<5) stat.examples.push(m.pos);
  }
  return { mixed, stats:stats.filter(t => t.count) };
}

export function reviewSheets(sheets: {sheet:string;rows:unknown[][]}[]) {
  const lines: ReviewLine[] = [];
  let skipped = 0, ignored = 0;
  sheets.forEach(({rows},i) => {
    if (!isLinesSheet(rows)) { ignored++; return; }
    const data = parseReviewLines(redactIdentifiers(tagSourceRows(rows,i+1)));
    skipped += data.skipped;
    for (const line of data.lines) lines.push(line);
  });
  return { ...manualTopics(lines), parsed:lines.length, skipped, ignored };
}
