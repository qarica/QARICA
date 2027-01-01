// Tóm tắt quy trình kỹ thuật (QTKT) của Bộ Y tế cho từng DVKT, hiện trong phiếu Tra cứu để người nhập tính tiền
// đối chiếu phương pháp bác sĩ ghi trong tường trình với chỉ định, chống chỉ định và các bước của đúng kỹ thuật.
// Chỉ gắn khi DVKT được liên kết với đúng quyết định đó trong dữ liệu "Liên kết DVKT – QĐ" của bệnh viện
// và tên kỹ thuật trùng nghĩa với tên quy trình trong tài liệu. DVKT chưa có quy trình cùng tên thì không gắn (không suy đoán).
import qd201 from "@/data/qtkt/qd201-2014.json";
import qd7708 from "@/data/qtkt/qd7708-2016.json";
import qd4484 from "@/data/qtkt/qd4484-2016.json";
import qd3338 from "@/data/qtkt/qd3338-2013.json";

export type QtktProcedure = { no: number; title: string; page?: number; indications: string[]; contraindications: string[]; steps: string[] };
export type QtktVolume = { qd: string; qd_date: string; title: string; note: string; procedures: QtktProcedure[] };
export type QtktSummary = QtktProcedure & { qd: string; qd_year: string; qd_title: string; note: string };

const VOLUMES: QtktVolume[] = [qd201 as QtktVolume, qd7708 as QtktVolume, qd4484 as QtktVolume, qd3338 as QtktVolume];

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
// Không gắn: 27.468 (gân tứ đầu, QĐ 7708 không có quy trình) và 27.469 (tái tạo lại, quy trình 34 là tái tạo lần đầu);
// phụ khoa (27.413, 27.414, 27.418, 20.99) vì QĐ 7708 không có quy trình cùng tên.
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
      // Tiết niệu
      ["27.356", 72], // ổ bụng lấy sỏi bể thận
      ["27.357", 73], // sau phúc mạc lấy sỏi bể thận
      ["27.360", 74], // cắt thận và niệu quản do u đường bài xuất
      ["27.361", 75], // hẹp bể thận niệu quản (nội soi trong)
      ["27.363", 76], // tạo hình khúc nối niệu quản – bể thận
      ["27.377", 79], // nội soi xẻ sa lồi lỗ niệu quản
      ["27.385", 81], // nội soi bàng quang cắt u
      ["27.386", 82], // cắt u bàng quang tái phát qua nội soi
      ["27.389", 83], // nội soi xẻ cổ bàng quang điều trị xơ cứng cổ bàng quang
      ["27.404", 85], // hạ tinh hoàn ẩn
      ["27.406", 86], // thắt tĩnh mạch tinh
      ["27.349", 87], // cắt chỏm nang thận sau phúc mạc
      ["27.347", 88], // cắt chỏm nang thận qua phúc mạc
      ["27.348", 89], // cắt nang thận qua phúc mạc
      ["27.350", 90], // cắt nang thận sau phúc mạc
      ["27.384", 91], // nội soi cắt polyp cổ bàng quang
      ["27.339", 92], // cắt thận phụ
      ["27.341", 93], // cắt u thận
      ["27.343", 94], // cắt thận tận gốc
      ["27.344", 95], // cắt thận đơn giản
      ["27.391", 98], // nội soi bàng quang tán sỏi
      ["27.392", 99], // khâu lỗ thủng bàng quang
      ["27.408", 100], // nội soi tán sỏi niệu đạo
      ["27.409", 101], // nội soi cắt u niệu đạo, van niệu đạo
      // Khớp gối
      ["27.466", 29], // tái tạo dây chằng chéo trước bằng gân bánh chè tự thân
      ["27.471", 31], // tái tạo dây chằng chéo trước bằng kỹ thuật 2 bó
      ["27.474", 32], // tái tạo dây chằng chéo trước bằng gân bánh chè đồng loại một bó
      ["27.475", 33], // tái tạo dây chằng chéo trước bằng gân bánh chè đồng loại hai bó
      ["27.476", 48], // tái tạo dây chằng chéo trước bằng gân Achille đồng loại một bó
      ["27.477", 49], // tái tạo dây chằng chéo trước bằng gân Achille đồng loại hai bó
      ["27.478", 35], // tái tạo đồng thời nhiều dây chằng (chéo trước, chéo sau) bằng gân đồng loại
      ["27.460", 39], // cắt bao hoạt mạc viêm khớp gối
      ["27.461", 41], // nội soi điều trị rách sụn chêm
      ["27.462", 44], // khâu sụn chêm
      ["27.463", 40], // cắt lọc sụn khớp gối
      ["27.464", 45], // khoan kích thích tủy
      // Tiêu hóa, gan mật, ổ bụng
      ["27.158", 109], // cắt toàn bộ dạ dày nội soi và cắt lách
      ["27.156", 113], // cắt 3/4 dạ dày nội soi
      ["27.177", 114], // gỡ dính ruột
      ["27.178", 115], // cắt dây chằng
      ["27.195", 116], // cắt đại tràng phải mở rộng
      ["27.196", 117], // cắt đại tràng phải mở rộng, nạo vét hạch
      ["27.194", 119], // cắt đại tràng phải, nạo vét hạch
      ["27.198", 120], // cắt đoạn đại tràng ngang, nạo vét hạch
      ["27.197", 121], // cắt đoạn đại tràng ngang không nạo vét hạch
      ["27.204", 123], // cắt toàn bộ đại tràng, nạo vét hạch
      ["27.233", 132], // cắt đoạn đại tràng xích ma trực tràng điều trị sa trực tràng
      ["27.234", 133], // điều trị sa trực tràng bằng nội soi
      ["27.235", 134], // điều trị sa trực tràng bằng nội soi sử dụng mesh
      ["27.172", 145], // khâu thủng ruột non
      ["27.181", 146], // mở ruột non lấy dị vật
      ["27.184", 147], // cắt túi thừa Meckel
      ["27.210", 150], // nối tắt hồi tràng – đại tràng ngang
      ["27.212", 151], // hậu môn nhân tạo nội soi
      ["27.299", 155], // cắt lách bán phần nội soi
      ["27.143", 163], // khâu thủng dạ dày + nối dạ dày hỗng tràng
      ["27.152", 164], // nối dạ dày hỗng tràng
      ["27.154", 165], // cắt dạ dày không điển hình
      ["27.179", 167], // mở hỗng tràng ra da
      ["27.180", 168], // mở hồi tràng ra da
      ["27.183", 170], // tháo lồng ruột và cố định hồi manh tràng
      ["20.63", 191], // nội soi ổ bụng chẩn đoán
      ["27.304", 192], // cắt u mạc treo ruột không cắt đoạn ruột non
      ["27.305", 193], // cắt u mạc treo ruột có cắt đoạn ruột non
    ] as const
  ).map(([code, no]) => [code, { qd: "7708/QĐ-BYT", nos: [no] }]),
);

// Mã PL1 → quy trình trong QĐ 4484/QĐ-BYT (18/8/2016, Hướng dẫn QTKT Ngoại khoa, chuyên khoa Chấn thương chỉnh hình).
// Chỉ các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 4484 và tên DVKT trùng nghĩa tên quy trình.
// Không gắn: mã Monteggia (10.736, 3.3679) vì mục lục có quy trình 11 nhưng thân tài liệu không có nội dung;
// gãy hở độ II trên và liên lồi cầu đùi (10.796) vì quy trình 12 là độ III; gãy cổ xương đùi (10.761) vì quy trình 33 là gãy trật.
export const QTKT_LINKS_4484: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["10.716", 1],
      ["10.717", 2],
      ["10.718", 3],
      ["10.722", 4],
      ["10.727", 5],
      ["10.729", 6],
      ["10.730", 7],
      ["10.731", 8],
      ["10.734", 9],
      ["10.735", 10],
      ["10.798", 13],
      ["10.799", 14],
      ["10.800", 15],
      ["10.801", 16],
      ["10.802", 17],
      ["10.803", 18],
      ["10.804", 19],
      ["10.737", 20],
      ["10.738", 21],
      ["10.742", 22],
      ["10.743", 23],
      ["10.744", 24],
      ["10.745", 25],
      ["10.746", 26],
      ["10.747", 27],
      ["10.817", 27],
      ["10.748", 28],
      ["10.753", 29],
      ["10.754", 30],
      ["10.755", 31],
      ["10.759", 32],
      ["10.764", 33],
      ["10.766", 34],
      ["10.767", 35],
      ["10.768", 36],
      ["10.721", 37],
      ["10.752", 38],
      ["10.756", 39],
      ["10.770", 40],
      ["10.805", 41],
      ["10.807", 42],
      ["10.808", 43],
      ["10.809", 44],
      ["10.810", 45],
      ["10.811", 46],
      ["10.812", 47],
      ["10.813", 48],
      ["10.815", 49],
      ["10.819", 50],
      ["10.820", 51],
      ["10.821", 52],
      ["10.824", 53],
      ["10.825", 54],
      ["10.826", 55],
      ["10.828", 56],
      ["10.830", 57],
      ["10.832", 58],
      ["10.833", 59],
      ["10.835", 60],
      ["10.836", 61],
      ["10.837", 62],
      ["10.838", 63],
      ["10.839", 64],
      ["10.840", 65],
      ["10.841", 66],
      ["10.858", 67],
      ["10.859", 68],
      ["10.862", 69],
      ["10.864", 70],
      ["10.782", 71],
      ["10.866", 71],
      ["10.787", 72],
      ["10.867", 72],
      ["10.788", 73],
      ["10.868", 73],
      ["10.790", 74],
      ["10.869", 74],
      ["10.870", 75],
      ["10.872", 76],
      ["10.873", 77],
      ["10.874", 78],
      ["10.875", 79],
      ["10.876", 80],
      ["10.878", 81],
      ["10.879", 82],
      ["10.880", 83],
      ["10.927", 85],
      ["10.928", 86],
      ["3.3901", 87],
      ["10.934", 87],
      ["10.984", 87],
      ["10.937", 88],
      ["10.947", 89],
      ["10.980", 89],
      ["10.948", 90],
    ] as const
  ).map(([code, no]) => [code, { qd: "4484/QĐ-BYT", nos: [no] }]),
);

// Mã PL1 → quy trình trong QĐ 3338/QĐ-BYT (09/9/2013, Hướng dẫn QTKT chuyên ngành Ung bướu).
// Chỉ các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 3338 và tên DVKT trùng nghĩa tên quy trình.
// Chưa gắn: 12.11 u lành tuyến giáp (quy trình 103 là cắt một thùy, khác tên), 12.199 cắt dạ dày (không rõ bán phần hay toàn bộ),
// 10.697 u thành bụng (không có quy trình cùng tên), và các mã chưa tìm được trang trong file gốc:
// 12.253, 12.266 (dương vật), 12.255 (dây chằng rộng, đáy chậu), 12.292 (tử cung + vét hạch chậu), 12.300 (buồng trứng),
// 12.331, 12.332 (tháo khớp bàn chân, cổ chân).
export const QTKT_LINKS_3338: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["12.10", [101]], // Cắt các u lành vùng cổ
      ["12.13", [101]], // Cắt các u nang mang
      ["12.12", [102]], // Cắt các u nang giáp móng
      ["12.15", [2]], // Cắt các u ác tuyến giáp
      ["12.14", [207]], // Cắt các u ác tuyến mang tai
      ["12.168", [10]], // Phẫu thuật cắt u sụn phế quản
      ["12.169", [11]], // Phẫu thuật bóc kén màng phổi
      ["12.172", [13]], // Phẫu thuật bóc u thành ngực
      ["12.167", [14]], // Cắt u xương sườn 1 xương
      ["12.173", [110]], // Cắt u xương sườn nhiều xương
      ["12.181", [109]], // Cắt một bên phổi do ung thư
      ["12.200", [23]], // Cắt bán phần dạ dày cực dưới do ung thư kèm vét hạch D1 D2
      ["12.201", [24]], // Cắt toàn bộ dạ dày do ung thư và vét hạch hệ thống
      ["12.202", [124]], // Cắt toàn bộ dạ dày do ung thư tạo hình bằng đoạn ruột non
      ["3.2653", [124]], // Cắt toàn bộ dạ dày do ung thư tạo hình bằng đoạn ruột non
      ["12.203", [25]], // Mở thông dạ dày ra da do ung thư
      ["12.206", [125]], // Cắt lại đại tràng do ung thư
      ["12.210", [22]], // Cắt u trực tràng ống hậu môn đường dưới
      ["3.2665", [22]], // Cắt u trực tràng ống hậu môn đường dưới
      ["12.216", [126]], // Cắt u sau phúc mạc
      ["12.236", [224]], // Nối mật-Hỗng tràng do ung thư
      ["3.2687", [224]], // Nối mật-Hỗng tràng do ung thư
      ["12.240", [26]], // Cắt bỏ khối u tá tuỵ
      ["10.648", [26]], // Cắt khối tá tụy
      ["12.242", [227]], // Cắt lách bệnh lý, ung thư, áp xe, xơ lách
      ["12.254", [228]], // Cắt âm vật, vét hạch bẹn 2 bên do ung thư
      ["12.268", [42]], // Mổ bóc nhân xơ vú
      ["12.269", [38]], // Phẫu thuật cắt một phần tuyến vú
      ["12.270", [37]], // Phẫu thuật cắt khối u vú ác tính + vét hạch nách
      ["12.272", [37]], // Phẫu thuật cắt bỏ tuyến vú cải biên (Patey) do ung thư vú
      ["12.273", [38]], // Phẫu thuật bảo tồn, vét hạch nách trong ung thư tuyến vú
      ["12.275", [36]], // Tái tạo tuyến vú sau cắt ung thư vú
      ["12.276", [132]], // Cắt buồng trứng, hai bên phần phụ trong điều trị ung thư vú
      ["12.277", [39]], // Sinh thiết hạch gác cửa trong ung thư vú
      ["12.290", [137]], // Cắt cổ tử cung trên bệnh nhân đã mổ cắt tử cung bán phần
      ["12.293", [133]], // Phẫu thuật Wertheim- Meig điều trị ung thư cổ tử cung
      ["12.305", [140]], // Cắt bỏ âm hộ đơn thuần
      ["12.306", [136]], // Cắt u thành âm đạo
      ["3.2734", [229]], // Bóc nang tuyến Bartholin
      ["2.221", [266]], // Nội soi bàng quang
      ["3.1078", [266]], // Nội soi bàng quang
      ["12.368", [252, 64]], // Truyền hoá chất tĩnh mạch
      ["12.367", [251]], // Truyền hoá chất động mạch
      ["12.369", [253]], // Truyền hoá chất khoang màng bụng
    ] as const
  ).map(([code, nos]) => [code, { qd: "3338/QĐ-BYT", nos: [...nos] }]),
);

const LINK_TABLES = [QTKT_LINKS, QTKT_LINKS_7708, QTKT_LINKS_4484, QTKT_LINKS_3338];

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
