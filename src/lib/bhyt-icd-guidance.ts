// ICD gợi ý kèm điều kiện thanh toán, trích từ 2 file Excel của phòng trong Drive BHYT_EXCEL:
//  - "DVKT - ICD 10 trong thanh toán BHYT.xlsx": ICD theo từng mục Danh mục 1, 2 TT 35/2016 (sửa bởi TT 39/2024), chỉ định cận lâm sàng
//    theo bệnh, kiểm tra lại khi nội trú, danh mục cảnh báo ICD theo chuyên đề giám định, chỉ định chụp CLVT 1-32 dãy, chống chỉ định PHCN.
//  - "Cài cảnh báo thuốc và ICD 10 - Thanh toán BHYT.xlsx": ICD phù hợp với ghi chú thanh toán thuốc TT 20/2022, thuốc YHCT có điều kiện,
//    chỉ định/chống chỉ định theo mã thuốc, thuốc chống chỉ định với bệnh, tương tác thuốc tim mạch/đái tháo đường với bệnh mắc kèm.
// Đây là gợi ý của phòng để mã hóa và đối chiếu, KHÔNG phải nguyên văn văn bản: điều kiện gốc vẫn là nguyên văn TT 35/39, TT 20.
// Chỉ cảnh báo, không tự kết luận xuất toán. Dấu "+" trong cột ICD là điều kiện đồng thời: phần mềm đối chiếu theo từng mã, phần kết hợp ghi ở logicText.
import { dvktKey, drugKey } from "./bhyt-pay-conditions";
import { ICD_GUIDANCE } from "./bhyt-icd-guidance.generated";

export type IcdGuidance = {
  id: string; sheet: string; file: string; kind: "DVKT" | "THUOC"; type: "ALLOW" | "DENY";
  /** Mục Danh mục 1, 2 TT 35/2016 (dm, stt) hoặc số thứ tự TT 20/2022 (stt, kind THUOC). */
  dm?: 1 | 2; stt?: number;
  name: string; names: string[]; codes: string[]; route?: string;
  icd: string[]; icdText: string; indication?: string; note?: string; cond?: string; basis?: string; topic?: string; reason?: string; scope?: string;
  /** Mã đã huỷ hoặc không có trong danh mục ICD-10 theo TT 06/2026. */
  issues?: string[];
  /** Văn bản căn cứ đã hết hiệu lực hoặc bị thay một phần. */
  outdated?: { no: string; replacedBy: string | null; status: string }[];
  /** Trạng thái các thông tư đã đọc bản gốc trong QARICA (TT 35, TT 39, TT 20...). */
  laws?: string[];
  /** Văn bản được nhắc nhưng QARICA chưa có bản gốc để đối chiếu hiệu lực. */
  unverified?: string[];
  /** Điều kiện trong file khác nguyên văn hiện hành hoặc mục không còn trong danh mục. */
  condDiff?: string;
};
/** Gọn cho phiếu (gửi về trình duyệt). */
export type IcdHint = { type: "ALLOW" | "DENY"; source: string; icd: string[]; icdText: string; indication?: string; note?: string; basis?: string; reason?: string; scope?: string; issues?: string[]; outdated?: IcdGuidance["outdated"]; laws?: string[]; unverified?: string[]; condDiff?: string;
  /** false: căn cứ đã hết hiệu lực/bị thay toàn bộ hoặc điều kiện trong file khác nguyên văn hiện hành, nên chỉ hiện để tham khảo, không dùng để kết luận. */
  usable: boolean;
  /** Gợi ý cho một mục Danh mục 1, 2 TT 35 (mục đó có thể không đặt điều kiện ICD). */
  dmItem?: boolean };

const STOP = new Set(["sai", "chi", "dinh", "xet", "nghiem", "khong", "phu", "hop", "ly", "dung", "dieu", "kien", "thanh", "toan", "tan", "suat", "cao", "lan", "ngay", "nhieu", "hon"]);
// Tên trong file có thể gộp nhiều xét nghiệm ("Ure, Creatinin"; "SGOT (AST), SGPT (ALT)"; "Bộ mỡ: Cholesterol, Triglycerid, HDL"): tách thành từng tên.
const SYN: Record<string, string[]> = {
  "ecg": ["dien tim"], "dien tim": ["dien tim"], "ion do": ["dien giai do", "na k cl"], "sgot ast": ["ast", "got"], "sgpt alt": ["alt", "gpt"], "ast": ["ast", "got"], "alt": ["alt", "gpt"],
  "chup ct scanner": ["chup cat lop vi tinh"], "chup ct scanner co tiem thuoc can quang": ["chup cat lop vi tinh co tiem thuoc can quang"], "clo test": ["helicobacter pylori", "clo test"],
  "chup clvt": ["chup cat lop vi tinh"], "x quang": ["x quang"], "te bao mau ngoai vi": ["tong phan tich te bao mau ngoai vi"], "pet ct": ["pet ct"],
};
// Phần đầu chung của tên ("Định lượng", "Đo hoạt độ", "Xét nghiệm"...): bỏ ở cả hai phía để "Glucose máu" khớp "Định lượng Glucose [Máu]".
const LEAD = /^(dinh luong|do hoat do|do|xet nghiem|dinh tinh|tong phan tich|ky thuat|thu thuat)\s+/;
const words = (k: string) => k.split(" ").filter((w) => w && !STOP.has(w));
function nameVariants(name: string): string[][] {
  const base = name.replace(/^.*?:\s*/, (m) => (/bo mo|chuc nang|dong cam mau/i.test(dvktKey(m)) ? "" : m)).replace(/\b(sai chỉ định|không phù hợp|không hợp lý|không đúng điều kiện.*|tần suất cao|thanh toán nhiều hơn.*)$/i, "");
  const parts = base.split(/[,;]|\s\/\s/).map((p) => p.trim()).filter(Boolean);
  const out: string[][] = [];
  for (const p of parts.length ? parts : [base]) {
    const k = dvktKey(p.replace(/\bCLVT\b/gi, "cắt lớp vi tính").replace(/\bCT\b/g, "cắt lớp vi tính"));
    for (const v of SYN[k] ?? [k]) { const w = words(v.replace(LEAD, "")); if (w.length) out.push(w); }
  }
  return out;
}
const TECH_IDX = ICD_GUIDANCE.filter((g) => g.kind === "DVKT" && !g.dm).map((g) => ({ g, variants: nameVariants(g.name) }));
const DRUG_IDX = ICD_GUIDANCE.filter((g) => g.kind === "THUOC").map((g) => ({ g, keys: g.names.map((n) => drugKey(n)).filter((k) => k.length >= 4) }));

const usable = (g: IcdGuidance) => !g.condDiff && !(g.outdated?.length && g.outdated.every((o) => o.status === "replaced"));
const toHint = (g: IcdGuidance): IcdHint => ({ type: g.type, source: `${g.file} › ${g.sheet}`, icd: g.icd, icdText: g.icdText, indication: g.indication, note: g.note, basis: g.basis, reason: g.reason, scope: g.scope, issues: g.issues, outdated: g.outdated, laws: g.laws, unverified: g.unverified, condDiff: g.condDiff, usable: usable(g), dmItem: !!g.dm });

/** Gợi ý ICD cho một kỹ thuật: theo mục Danh mục 1, 2 đã ghép (dm, stt) và theo tên (mọi từ của tên trong file có trong tên kỹ thuật). */
export function icdHintsForTech(names: (string | null | undefined)[], payItems: { dm: number; stt: number }[] = []): IcdHint[] {
  const hits: IcdGuidance[] = ICD_GUIDANCE.filter((g) => g.kind === "DVKT" && g.dm && payItems.some((p) => p.dm === g.dm && p.stt === g.stt));
  // Tên trong file là cụm từ chung ("Siêu âm", "Glucose máu"): cụm ngắn (≤ 2 từ) phải đứng đầu tên kỹ thuật, cụm dài hơn chỉ cần đủ mọi từ.
  // Kỹ thuật làm "dưới hướng dẫn của siêu âm", "siêu âm can thiệp" không phải siêu âm chẩn đoán. Khi vừa khớp cụm chung vừa khớp cụm cụ thể hơn thì giữ cụm cụ thể.
  const seqs = [...new Set(names.filter((n): n is string => !!n && !!n.trim()).map(dvktKey).flatMap((k) => [k, k.replace(LEAD, "")]))].map((k) => k.split(" "));
  const matched: { g: IcdGuidance; w: string[] }[] = [];
  for (const { g, variants } of TECH_IDX) {
    const w = variants.find((w) => seqs.some((seq) => {
      if (/^sieu am$/.test(w.join(" ")) && /(huong dan|can thiep|duoi sieu am|dan duong)/.test(seq.join(" "))) return false;
      if (w.length <= 2) return w.every((x, i) => seq[i] === x) && (w.length === 2 || w[0].length >= 4);
      const set = new Set(seq); return w.every((x) => set.has(x));
    }));
    if (w) matched.push({ g, w });
  }
  const GENERIC = new Set(["sieu am", "x quang", "chup x quang", "chup x quang quy uoc", "chup cat lop vi tinh", "noi soi"]);
  for (const m of matched) if (!(GENERIC.has(m.w.join(" ")) && matched.some((o) => o !== m && o.w.length > m.w.length && m.w.every((x) => o.w.includes(x))))) hits.push(m.g);
  return [...new Map(hits.filter((g) => g.icd.length || g.dm || g.note).map((g) => [g.id, g])).values()].map(toHint);
}

/** Gợi ý ICD cho một thuốc: theo mã thuốc (40.x của danh mục), số thứ tự TT 20, hoặc tên hoạt chất/tên thuốc. */
export function icdHintsForDrug(drug: { code?: string | null; active: string; brands?: string[] }, ttStt?: number[]): IcdHint[] {
  const code = (drug.code ?? "").trim();
  const nameKeys = [drug.active, ...(drug.brands ?? [])].map((n) => drugKey(n)).filter(Boolean);
  const hits = DRUG_IDX.filter(({ g, keys }) => (code && g.codes.includes(code)) || (g.stt && ttStt?.includes(g.stt)) || keys.some((k) => nameKeys.some((n) => n === k || (k.length >= 6 && n.includes(k)))));
  return [...new Map(hits.filter(({ g }) => g.icd.length || g.note).map(({ g }) => [g.id, g])).values()].map(toHint);
}

export const ICD_GUIDANCE_COUNT = ICD_GUIDANCE.length;
