import { XML_TABLES, type XmlField } from "./bhyt-xml-fields";

// Chỉ đọc trong trình duyệt. Độ dài và kiểu phải tra theo cả bảng và tên cột.
export const supplemental: Record<string, string[]> = {
  XML0: "HO_TEN SO_CCCD MA_DKBD NGAY_VAO_NOI_TRU LY_DO_VNT MA_LY_DO_VNT DU_PHONG STT MA_CSKCB".split(" "),
  XML1: "HO_TEN SO_CCCD NHOM_MAU MA_QUOCTICH MA_DANTOC MA_NGHE_NGHIEP DIA_CHI MATINH_CU_TRU MAXA_CU_TRU DIEN_THOAI LY_DO_VV LY_DO_VNT CHAN_DOAN_VAO CHAN_DOAN_RV GHI_CHU CAN_NANG CAN_NANG_CON NGAY_TAI_KHAM DU_PHONG STT NGAY_MIEN_CCT NAM_NAM_LIEN_TUC".split(" "),
  XML2: "DU_PHONG STT".split(" "),
  XML3: "DU_PHONG STT".split(" "),
  XML4: "MA_CHI_SO TEN_CHI_SO GIA_TRI DON_VI_DO MO_TA KET_LUAN MA_BS_DOC_KQ DU_PHONG STT".split(" "),
  XML5: "DIEN_BIEN_LS GIAI_DOAN_BENH HOI_CHAN PHAU_THUAT THOI_DIEM_DBLS DU_PHONG STT".split(" "),
  XML6: "MA_CSKCB".split(" "),
  XML7: "SO_LUU_TRU MA_YTE MA_KHOA_RV NGAY_VAO_NOI_TRU MA_DINH_CHI_THAI NGUYENNHAN_DINHCHI THOIGIAN_DINHCHI TUOI_THAI CHAN_DOAN_RV PP_DIEUTRI GHI_CHU MA_TTDV MA_BS TEN_BS NGAY_CT MA_CHA MA_ME MA_THE_TAM HO_TEN_CHA HO_TEN_ME SO_NGAY_NGHI NGOAITRU_TUNGAY NGOAITRU_DENNGAY DU_PHONG".split(" "),
  XML8: "HO_TEN_CHA HO_TEN_ME NGUOI_GIAM_HO DON_VI CHAN_DOAN_VAO CHAN_DOAN_RV QT_BENHLY TOMTAT_KQ PP_DIEUTRI NGAY_SINHCON NGAY_CONCHET SO_CONCHET GHI_CHU MA_TTDV NGAY_CT MA_THE_TAM DU_PHONG".split(" "),
  XML9: "SO".split(" "),
  XML10: "SO_NGAY TU_NGAY DEN_NGAY".split(" "),
  XML11: "MA_BHXH TU_NGAY DEN_NGAY".split(" "),
  XML12: "MA_BHXH".split(" "),
  XML13: "SO_HOSO SO_CHUYENTUYEN HO_TEN MA_QUOCTICH MA_DANTOC MA_NGHE_NGHIEP DIA_CHI NGAY_VAO_NOI_TRU DAU_HIEU_LS CHAN_DOAN_RV QT_BENHLY TOMTAT_KQ PP_DIEUTRI TINH_TRANG_CT HUONG_DIEU_TRI PHUONGTIEN_VC HOTEN_NGUOI_HT CHUCDANH_NGUOI_HT MA_TTDV DU_PHONG MA_CSKCB MA_BENH_YHCT MA_LYDO_CT".split(" "),
  XML14: "MA_CSKCB MA_BENH_YHCT".split(" "),
  XML15: "STT MA_CSKCB".split(" "),
};

const normalize = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/gi, "d").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function sheetTable(name: string) {
  const label = normalize(name);
  if (/^BANG_CHECK_IN(?:_|$)/.test(label)) return "XML0";
  const match = /^(?:XML|BANG)_?0*(\d+)(?:_|$)/.exec(label);
  const id = match ? "XML" + Number(match[1]) : "";
  return Object.hasOwn(supplemental, id) ? id : "";
}

export function schema(id: string) {
  const table = XML_TABLES.find(t => t.id === id);
  if (!table || !Object.hasOwn(supplemental, id)) throw new Error("Bảng ngoài phạm vi kiểm tra");
  return supplemental[id].map(key => {
    const field = table.fields.find(f => f[0] === key);
    if (!field) throw new Error("Thiếu mô tả trường " + key);
    return field;
  });
}

const dates = new Set(["TU_NGAY", "DEN_NGAY", "NGAY_MIEN_CCT", "NAM_NAM_LIEN_TUC", "NGAY_VAO_NOI_TRU", "THOI_DIEM_DBLS", "THOIGIAN_DINHCHI", "NGAY_CT",
  "NGOAITRU_TUNGAY", "NGOAITRU_DENNGAY", "NGAY_SINHCON", "NGAY_CONCHET"]);
const pad = (n: number) => String(n).padStart(2, "0");
function dateValue(s: string, width: number) {
  if (!/^\d+$/.test(s) || s.length !== width) return null;
  const y = +s.slice(0,4), m = +s.slice(4,6), d = +s.slice(6,8);
  if (y < 1000 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  if (width === 8) return y + "-" + pad(m) + "-" + pad(d);
  const h = +s.slice(8,10), min = +s.slice(10,12);
  return h > 23 || min > 59 ? null : y + "-" + pad(m) + "-" + pad(d) + "T" + pad(h) + ":" + pad(min);
}

// Không đưa giá trị ô hoặc tên sheet vào kết quả tổng hợp, log hay thông báo lỗi.
export function parseSupplement(field: XmlField, raw: unknown) {
  const [key, kind, cap] = field;
  let s = String(raw ?? "").trim();
  if (!s) return { status: "blank", value: null } as const;
  const width = Number(cap);
  if (dates.has(key) && raw instanceof Date && Number.isFinite(raw.getTime())) {
    s = raw.getUTCFullYear() + pad(raw.getUTCMonth()+1) + pad(raw.getUTCDate()) +
      (width === 12 ? pad(raw.getUTCHours()) + pad(raw.getUTCMinutes()) : "");
  }
  if (width > 0 && s.length > width && Array.from(s).length > width)
    return { status: "length", value: null } as const;
  if (kind === "N" && !/^\d+$/.test(s)) return { status: "number", value: null } as const;
  const value = dates.has(key) ? dateValue(s, width) : kind === "N" ? Number(s) : s;
  if (value === null) return { status: "date", value: null } as const;
  return { status: "ok", value } as const;
}

export function inspectSheet(id: string, rows: unknown[][]) {
  const specs = schema(id);
  const known = new Set(XML_TABLES.find(t => t.id === id)!.fields.map(f => f[0]));
  let header = -1, score = 0;
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const names = new Set((rows[i] ?? []).map(normalize));
    const hits = [...names].filter(n => known.has(n)).length;
    if (hits > score) { score = hits; header = i; }
  }
  if (header < 0) return null;
  const names = rows[header].map(normalize);
  const fields = specs.map(spec => {
    const key = spec[0], index = names.indexOf(key);
    return { key, index, duplicate: index >= 0 && index !== names.lastIndexOf(key),
      ok: 0, blank: 0, length: 0, date: 0, number: 0, examples: [] as number[] };
  });
  let count = 0;
  const reversed = { count: 0, examples: [] as number[] };
  const active = fields.flatMap((f,i) => f.index >= 0 && !f.duplicate ? [{ f, spec: specs[i] }] : []);
  for (let i = header + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row?.some(c => String(c ?? "").trim())) continue;
    count++;
    let from = "", to = "";
    for (const { f, spec } of active) {
      const { status, value } = parseSupplement(spec, row[f.index]);
      if (f.key === "TU_NGAY" && typeof value === "string") from = value;
      if (f.key === "DEN_NGAY" && typeof value === "string") to = value;
      f[status]++;
      if (status !== "ok" && status !== "blank" && f.examples.length < 5) f.examples.push(i+1);
    }
    if (from && to && to < from) {
      reversed.count++;
      if (reversed.examples.length < 5) reversed.examples.push(i+1);
    }
  }
  return { id, header: header + 1, count, fields, reversed };
}
