// Tóm tắt quy trình kỹ thuật (QTKT) của Bộ Y tế cho từng DVKT, hiện trong phiếu Tra cứu để người nhập tính tiền
// đối chiếu phương pháp bác sĩ ghi trong tường trình với chỉ định, chống chỉ định và các bước của đúng kỹ thuật.
// Chỉ gắn khi DVKT được liên kết với đúng quyết định đó trong dữ liệu "Liên kết DVKT – QĐ" của bệnh viện
// và tên kỹ thuật trùng nghĩa với tên quy trình trong tài liệu. DVKT chưa có quy trình cùng tên thì không gắn (không suy đoán).
import qd201 from "@/data/qtkt/qd201-2014.json";
import qd7708 from "@/data/qtkt/qd7708-2016.json";

export type QtktProcedure = { no: number; title: string; page?: number; indications: string[]; contraindications: string[]; steps: string[] };
export type QtktVolume = { qd: string; qd_date: string; title: string; note: string; procedures: QtktProcedure[] };
export type QtktSummary = QtktProcedure & { qd: string; qd_year: string; qd_title: string; note: string };

const VOLUMES: QtktVolume[] = [qd201 as QtktVolume, qd7708 as QtktVolume];

// Mã PL1 (chương.số theo TT 23) → [quyết định, các số quy trình]. Chỉ các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 201/QĐ-BYT (16/01/2014).
// Mổ mở và nội soi là hai quy trình khác nhau: ví dụ 10.506 (cắt ruột thừa mổ mở đơn thuần) và 10.621 (cắt túi mật mổ mở)
// không có quy trình cùng tên trong QĐ 201 nên không gắn quy trình nội soi số 48 hay 52.
export const QTKT_LINKS: Record<string, { qd: string; nos: number[] }> = {
  "3.3297": { qd: "201/QĐ-BYT", nos: [28] },
  "3.3999": { qd: "201/QĐ-BYT", nos: [45] },
  "10.447": { qd: "201/QĐ-BYT", nos: [26] },
  "10.507": { qd: "201/QĐ-BYT", nos: [22] },
  "10.518": { qd: "201/QĐ-BYT", nos: [16, 18] },
  "10.521": { qd: "201/QĐ-BYT", nos: [15] },
  "10.527": { qd: "201/QĐ-BYT", nos: [20] },
  "10.532": { qd: "201/QĐ-BYT", nos: [21] },
  "12.212": { qd: "201/QĐ-BYT", nos: [21] },
  "3.2657": { qd: "201/QĐ-BYT", nos: [21] },
  "10.535": { qd: "201/QĐ-BYT", nos: [2] },
  "10.536": { qd: "201/QĐ-BYT", nos: [3] },
  "10.547": { qd: "201/QĐ-BYT", nos: [5] },
  "10.548": { qd: "201/QĐ-BYT", nos: [6] },
  "10.549": { qd: "201/QĐ-BYT", nos: [7, 8] },
  "10.555": { qd: "201/QĐ-BYT", nos: [9] },
  "10.556": { qd: "201/QĐ-BYT", nos: [9] },
  "10.557": { qd: "201/QĐ-BYT", nos: [10] },
  "10.558": { qd: "201/QĐ-BYT", nos: [10, 11] },
  "27.185": { qd: "201/QĐ-BYT", nos: [51] },
  "27.193": { qd: "201/QĐ-BYT", nos: [36] },
  "27.199": { qd: "201/QĐ-BYT", nos: [37] },
  "27.201": { qd: "201/QĐ-BYT", nos: [38] },
  "27.205": { qd: "201/QĐ-BYT", nos: [41] },
  "3.4040": { qd: "201/QĐ-BYT", nos: [41] },
  "27.215": { qd: "201/QĐ-BYT", nos: [34] },
  "27.221": { qd: "201/QĐ-BYT", nos: [35] },
};

// Mã PL1 → quy trình trong QĐ 7708/QĐ-BYT (30/12/2016, Hướng dẫn QTKT Phẫu thuật nội soi). Chỉ các mã mà dữ liệu liên kết
// của bệnh viện ghi căn cứ QĐ 7708 và tên DVKT trùng tên quy trình. Cắt bỏ "có/không nạo vét hạch" là hai quy trình khác nhau.
// Mã cũng có quy trình cùng tên trong QĐ 201 (27.193, 27.199, 27.201, 27.215) thì hiện cả hai quyết định.
export const QTKT_LINKS_7708: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["27.142", 141], // khâu thủng dạ dày
      ["27.147", 142], // mở thông dạ dày
      ["3.4026", 142],
      ["27.155", 106], // cắt 2/3 dạ dày
      ["27.157", 108], // cắt toàn bộ dạ dày
      ["27.187", 148], // cắt ruột thừa
      ["3.4071", 148],
      ["27.190", 149], // áp xe ruột thừa
      ["27.191", 171], // viêm phúc mạc do viêm ruột thừa
      ["27.193", 118], // cắt đại tràng phải
      ["27.199", 172], // cắt đại tràng trái
      ["27.200", 173], // cắt đại tràng trái + nạo vét hạch
      ["27.201", 174], // cắt đại tràng chậu hông
      ["27.202", 175], // cắt đại tràng chậu hông + nạo vét hạch
      ["27.203", 122], // cắt toàn bộ đại tràng
      ["27.215", 194], // cắt đoạn đại trực tràng
      ["27.216", 195], // cắt đoạn đại trực tràng + nạo vét hạch
      ["27.217", 196], // cắt trực tràng thấp
      ["27.218", 197], // cắt trực tràng thấp + nạo vét hạch
      ["27.272", 182], // cắt túi mật, mở OMC lấy sỏi, dẫn lưu Kehr
      ["27.273", 153], // cắt túi mật
      ["3.4021", 153],
      ["27.298", 154], // cắt lách
    ] as const
  ).map(([code, no]) => [code, { qd: "7708/QĐ-BYT", nos: [no] }]),
);

const LINK_TABLES = [QTKT_LINKS, QTKT_LINKS_7708];

/** Mã bất kỳ (PL1 "10.507", mã tương đương "10.0507.0459", có hậu tố _GT) → mã PL1 "10.507". */
export function qtktKey(code: string): string {
  const m = String(code).trim().toUpperCase().replace(/^BS_/, "").match(/^(\d+)\.(\d+)/);
  return m ? `${Number(m[1])}.${Number(m[2])}` : "";
}

/** Các quy trình đã tóm tắt của một DVKT (rỗng nếu chưa có quy trình cùng tên). */
export function qtktSummariesFor(code: string): QtktSummary[] {
  const key = qtktKey(code);
  return LINK_TABLES.flatMap((table) => {
    const link = table[key];
    const vol = link && VOLUMES.find((v) => v.qd === link.qd);
    if (!link || !vol) return [];
    return link.nos.flatMap((no) => {
      const p = vol.procedures.find((x) => x.no === no);
      return p ? [{ ...p, qd: vol.qd, qd_year: vol.qd_date.slice(0, 4), qd_title: vol.title, note: vol.note }] : [];
    });
  });
}
