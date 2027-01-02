// Tóm tắt quy trình kỹ thuật (QTKT) của Bộ Y tế cho từng DVKT, hiện trong phiếu Tra cứu để người nhập tính tiền
// đối chiếu phương pháp bác sĩ ghi trong tường trình với chỉ định, chống chỉ định và các bước của đúng kỹ thuật.
// Chỉ gắn khi DVKT được liên kết với đúng quyết định đó trong dữ liệu "Liên kết DVKT – QĐ" của bệnh viện
// và tên kỹ thuật trùng nghĩa với tên quy trình trong tài liệu. DVKT chưa có quy trình cùng tên thì không gắn (không suy đoán).
import qd201 from "@/data/qtkt/qd201-2014.json";
import qd7708 from "@/data/qtkt/qd7708-2016.json";
import qd4484 from "@/data/qtkt/qd4484-2016.json";
import qd3338 from "@/data/qtkt/qd3338-2013.json";
import qd3978 from "@/data/qtkt/qd3978-2012.json";
import qd5728 from "@/data/qtkt/qd5728-2017.json";

export type QtktProcedure = { no: number; title: string; page?: number; indications: string[]; contraindications: string[]; steps: string[] };
export type QtktVolume = { qd: string; qd_date: string; title: string; note: string; procedures: QtktProcedure[] };
export type QtktSummary = QtktProcedure & { qd: string; qd_year: string; qd_title: string; note: string };

const VOLUMES: QtktVolume[] = [qd201 as QtktVolume, qd7708 as QtktVolume, qd4484 as QtktVolume, qd3338 as QtktVolume, qd3978 as QtktVolume, qd5728 as QtktVolume];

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

// Mã PL1 → quy trình trong QĐ 3978/QĐ-BYT (18/10/2012, Hướng dẫn QTKT khám bệnh, chữa bệnh chuyên ngành Tai Mũi Họng).
// Chỉ các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 3978 và tên DVKT trùng nghĩa tên quy trình.
// Mã có hai cách làm trong một tên (cắt amidan gây tê hoặc gây mê) gắn cả hai quy trình.
// Chưa gắn vì QĐ 3978 không có quy trình cùng tên: nội soi chỉnh hình cuốn mũi giữa/dưới, nội soi chỉnh hình vách ngăn,
// Caldwell-Luc, nội soi mở xoang sàng, xoang bướm, nội soi cắt polyp mũi, vi phẫu thanh quản cắt u nang/polyp dây thanh,
// nội soi hạ họng, thanh quản, khí quản ống mềm, tiệt căn xương chũm nội soi, mở sào bào - thượng nhĩ, tạo hình tai giữa,
// các thủ thuật nhỏ (làm thuốc tai, thay băng, khâu vết thương đơn giản, chích áp xe nhỏ, khí dung) và các mã khác.
export const QTKT_LINKS_3978: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["3.2104", [7]], // Vá nhĩ đơn thuần
      ["3.2137", [65]], // Phẫu thuật xoang trán
      ["3.2140", [60]], // Khoan thăm dò xoang trán
      ["3.2178", [33]], // Lấy dị vật hạ họng
      ["3.2179", [80, 81]], // Phẫu thuật cắt Amidan gây tê hoặc gây mê
      ["3.2180", [83]], // Phẫu thuật lấy đường rò luân nhĩ
      ["3.2614", [61]], // Cắt polyp mũi
      ["15.4", [13]], // Phẫu thuật khoét mê nhĩ
      ["15.5", [21]], // Phẫu thuật mở túi nội dịch
      ["15.11", [22]], // Phẫu thuật giảm áp dây VII
      ["15.17", [19]], // Phẫu thuật tai xương chũm trong viêm tắc tĩnh mạch bên
      ["15.19", [24]], // Phẫu thuật thay thế xương bàn đạp
      ["15.20", [6]], // Phẫu thuật xương chũm đơn thuần
      ["15.21", [10]], // Phẫu thuật tiệt căn xương chũm
      ["15.23", [20]], // Phẫu thuật tiệt căn xương chũm cải biên
      ["15.26", [14]], // Phẫu thuật chỉnh hình hốc mổ tiệt căn xương chũm
      ["15.27", [5]], // Mở sào bào
      ["15.29", [9]], // Mở sào bào thượng nhĩ - vá nhĩ
      ["15.31", [23]], // Chỉnh hình tai giữa có tái tạo chuỗi xương con
      ["15.34", [7]], // Vá nhĩ đơn thuần
      ["15.35", [8]], // Phẫu thuật vá nhĩ bằng nội soi
      ["15.37", [27]], // Phẫu thuật chỉnh hình tai giữa type I, II, III, IV
      ["15.38", [28]], // Phẫu thuật nội soi chỉnh hình tai giữa type I, II, III, IV
      ["15.46", [83]], // Phẫu thuật lấy đường rò luân nhĩ
      ["15.48", [3]], // Đặt ống thông khí màng nhĩ
      ["15.49", [4]], // Phẫu thuật nội soi đặt ống thông khí màng nhĩ
      ["15.50", [2]], // Chích rạch màng nhĩ
      ["15.52", [1]], // Bơm hơi vòi nhĩ
      ["15.54", [34]], // Lấy dị vật tai gây mê (gây tê)
      ["15.64", [51]], // Phẫu thuật nội soi thắt/ đốt động mạch bướm khẩu cái
      ["15.70", [52]], // Phẫu thuật nội soi giảm áp ổ mắt
      ["15.71", [53]], // Phẫu thuật nội soi giảm áp thần kinh thị giác
      ["15.75", [66]], // Phẫu thuật nội soi mở xoang trán
      ["15.78", [64]], // Phẫu thuật nội soi mở xoang hàm
      ["15.80", [61]], // Cắt Polyp mũi
      ["15.90", [72]], // Phẫu thuật mở cạnh mũi
      ["15.93", [74]], // Phẫu thuật nội soi cắt u xơ mạch vòm mũi họng
      ["15.97", [45]], // Phẫu thuật nội soi cầm máu mũi
      ["15.101", [71]], // Phẫu thuật tịt lỗ mũi sau bẩm sinh
      ["15.107", [57]], // Phẫu thuật cuốn mũi dưới bằng sóng cao tần
      ["15.109", [69]], // Phẫu thuật nội soi cắt cuốn dưới
      ["15.110", [68]], // Phẫu thuật thủng vách ngăn mũi
      ["15.112", [67]], // Phẫu thuật chỉnh hình vách ngăn
      ["15.114", [46]], // Phẫu thuật chấn thương xoang trán
      ["15.117", [62]], // Phẫu thuật mở xoang hàm
      ["15.118", [47]], // Phẫu thuật chấn thương xoang sàng - hàm
      ["15.122", [41]], // Phẫu thuật chấn thương khối mũi sàng
      ["15.130", [56]], // Đốt điện cuốn mũi dưới
      ["15.132", [55]], // Bẻ cuốn mũi
      ["15.135", [58]], // Sinh thiết hốc mũi
      ["15.138", [59]], // Chọc rửa xoang hàm
      ["15.139", [54]], // Phương pháp Proetz
      ["15.140", [31]], // Nhét bấc mũi sau
      ["15.141", [30]], // Nhét bấc mũi trước
      ["15.142", [32]], // Cầm máu mũi bằng vật liệu cầm máu
      ["15.143", [29]], // Lấy dị vât mũi
      ["15.148", [115]], // Phẫu thuật chỉnh hình họng màn hầu lưỡi gà (UPPP )
      ["15.149", [80]], // Phẫu thuật cắt Amidan
      ["15.150", [82]], // Phẫu thuật cắt Amidan bằng sóng cao tần
      ["15.154", [79]], // Phẫu thuật nạo VA gây mê nội khí quản
      ["15.155", [78]], // Phẫu thuật nạo VA nội soi
      ["15.159", [89]], // Phẫu thuật nội soi cắt u nang hạ họng/ hố lưỡi thanh thiệt
      ["15.160", [91]], // Phẫu thuật dính mép trước dây thanh
      ["15.164", [92]], // Phẫu thuật điều trị liệt cơ mở thanh quản hai bên
      ["15.165", [93]], // Phẫu thuật treo sụn phễu
      ["15.174", [44]], // Phẫu thuật mở khí quản (Gây tê/ gây mê)
      ["15.197", [95]], // Phẫu thuật cắt một phần đáy lưỡi
      ["15.207", [37]], // Chích áp xe quanh Amidan
      ["15.209", [90]], // Cắt phanh lưỡi
      ["15.213", [33]], // Lấy dị vật hạ họng
      ["15.215", [76]], // Đốt họng hạt bằng nhiệt
      ["15.216", [76]], // Áp lạnh họng hạt (Nitơ, CO2 lỏng)
      ["15.223", [38]], // Chích áp xe thành sau họng gây tê/ gây mê
      ["15.234", [36]], // A- Nội soi thực quản ống cứng lấy dị vật gây tê/gây mê
      ["15.238", [105]], // Nội soi thanh quản ống cứng chẩn đoán gây tê
      ["15.240", [35]], // Nội soi thanh quản ống cứng lấy dị vật gây tê, gây mê
      ["15.242", [106]], // Nội soi thanh quản ống cứng sinh thiết u gây tê/ gây mê
      ["15.244", [35]], // Nội soi khí quản ống cứng chẩn đoán gây tê/gây mê
      ["15.246", [35]], // Nội soi khí quản ống cứng lấy dị vật gây tê/ gây mê
      ["15.282", [112]], // Phẫu thuật cắt thùy nông tuyến mang tai, bảo tồn dây VII
      ["15.283", [113]], // Phẫu thuật cắt tuyến mang tai có hoặc không bảo tồn dây VII
      ["15.284", [94]], // Phẫu thuật cắt tuyến dưới hàm
      ["15.287", [96]], // Phẫu thuật cắt thuỳ giáp
      ["15.289", [101]], // Phẫu thuật khối u khoảng bên họng
      ["15.290", [43]], // Phẫu thuật mở cạnh cổ dẫn lưu áp xe
      ["15.291", [75]], // Phẫu thuật rò sống mũi
      ["15.292", [88]], // Phẫu thuật nang rò giáp lưỡi
      ["15.293", [85]], // Phẫu thuật rò khe mang I
      ["15.294", [85]], // Phẫu thuật rò khe mang I có bộc lộ dây VII
      ["15.295", [86]], // Phẫu thuật lấy nang rò khe mang II
      ["15.296", [87]], // Phẫu thuật rò xoang lê
      ["15.297", [97]], // Phẫu thuật túi thừa Zenker
      ["15.300", [102]], // Phẫu thuật sinh thiết hạch cổ
      ["15.321", [39]], // Nắn chỉnh hình tháp mũi sau chấn thương
      ["15.352", [17]], // Phẫu thuật tạo hình vành tai bằng sụn sườn
      ["27.2", [66]], // Phẫu thuật nội soi xoang trán
      ["27.7", [69]], // Phẫu thuật nội soi cắt cuốn mũi dưới
    ] as const
  ).map(([code, nos]) => [code, { qd: "3978/QĐ-BYT", nos: [...nos] }]),
);

// Mã PL1 → quy trình trong QĐ 5728/QĐ-BYT (21/12/2017, Hướng dẫn QTKT Ngoại khoa, chuyên khoa Chấn thương chỉnh hình).
// Chỉ các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 5728 và tên DVKT trùng nghĩa tên quy trình.
// Chỉnh sửa lệch trục chi (chân chữ X, O) gắn cả hai quy trình chân chữ O và chân chữ X.
// Chuyển gân điều trị liệt thần kinh mác chung gắn quy trình chuyển gân chi, vì quy trình này mô tả chuyển gân chày sau trong liệt thần kinh mác chung.
// Chưa gắn vì QĐ 5728 không có quy trình cùng tên: các mã kết hợp xương vùng khuỷu, cẳng tay ở trẻ em, bàn chân khoèo Ponseti,
// liệt đám rối (phẫu thuật thần kinh), xơ cứng cơ, trật khớp háng bẩm sinh, nhân nhầy đĩa đệm, ghép xương cuống mạch, thương tích bàn tay phức tạp,
// các mã của chuyên khoa khác mà dữ liệu bệnh viện ghi nhầm QĐ 5728 (chích áp xe, khâu vết thương nhỏ, tai mũi họng, sản, chẩn đoán hình ảnh).
export const QTKT_LINKS_5728: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["10.774", [1]], // Phẫu thuật lấy toàn bộ xương bánh chè
      ["10.814", [3]], // Phẫu thuật chuyển vạt che phủ phần mềm cuống mạch rời
      ["10.818", [4]], // Phẫu thuật tạo hình tổn thương dây chằng mạn tính của ngón I
      ["10.822", [6]], // Phẫu thuật và điều trị trật khớp quay trụ dưới
      ["10.823", [6]], // Phẫu thuật và điều trị trật khớp quay trụ dưới
      ["10.829", [9]], // Phẫu thuật phương pháp Suave.Kapandji và điều trị viêm khớp quay trụ dưới
      ["10.831", [10]], // Phẫu thuật điều trị khớp giả xương thuyền bằng mảnh ghép xương cuống mạch liền
      ["10.834", [11]], // Phẫu thuật điều trị hội chứng chèn ép thần kinh quay
      ["10.846", [50]], // Phẫu thuật làm cứng khớp cổ tay
      ["10.847", [51]], // Phẫu thuật điều trị viêm bao hoạt dịch của gân gấp bàn ngón tay
      ["10.850", [13]], // Phẫu thuật tạo hình điều trị tật dính ngón tay
      ["10.852", [14]], // Phẫu thuật điều trị tật thiếu xương quay bẩm sinh
      ["10.856", [54]], // Chỉnh hình tật dính quay trụ trên bẩm sinh
      ["10.886", [16]], // Phẫu thuật điều trị đứt gân Achille tới muộn
      ["10.888", [17]], // Chuyển gân điều trị liệt đám rối thần kinh cánh tay
      ["10.889", [24]], // Chuyển gân điều trị liệt thần kinh mác chung
      ["10.890", [18]], // Phẫu thuật chỉnh hình cổ bàn chân sau bại liệt
      ["10.896", [19, 20]], // Chỉnh sửa lệch trục chi (chân chữ X, O)
      ["10.898", [21]], // Phẫu thuật trật bánh chè bẩm sinh
      ["10.899", [22]], // Phẫu thuật trật bánh chè mắc phải
      ["10.907", [23]], // Phẫu thuật cứng gối theo phương pháp JUDET
      ["10.946", [24]], // Phẫu thuật chuyển gân chi (Chuyển gân chày sau, chày trước, cơ mác bên dài)
      ["10.951", [56]], // Phẫu thuật gỡ dính khớp gối
      ["10.952", [25]], // Phẫu thuật sửa mỏm cụt chi
      ["10.954", [57]], // Phẫu thuật vết thương phần mềm đơn giản/rách da đầu
      ["10.955", [58]], // Phẫu thuật vết thương phần mềm phức tạp
      ["10.956", [59]], // Phẫu thuật làm sạch ổ khớp
      ["10.957", [26]], // Phẫu thuật điều trị gãy xương/đặt lại xương trên một vùng chi thể (không sử dụng các phương tiện kết hợp xương)
      ["10.959", [27]], // Phẫu thuật chuyển da, cơ che phủ
      ["10.961", [61]], // Phẫu thuật vá da diện tích từ 5-10cm2
      ["10.962", [62]], // Phẫu thuật vá da diện tích >10cm2
      ["10.975", [28]], // Phẫu thuật gỡ dính thần kinh
      ["10.976", [29]], // Phẫu thuật chuyển giường thần kinh trụ
      ["10.983", [30]], // Phẫu thuật vết thương khớp
      ["10.996", [31]], // Nắn, bó bột gãy xương đòn
      ["10.1008", [33]], // Nắn, bó bột gãy Pouteau - Colles
      ["10.1026", [34]], // Nắn, bó bột gãy Dupuptren
    ] as const
  ).map(([code, nos]) => [code, { qd: "5728/QĐ-BYT", nos: [...nos] }]),
);

const LINK_TABLES = [QTKT_LINKS, QTKT_LINKS_7708, QTKT_LINKS_4484, QTKT_LINKS_3338, QTKT_LINKS_3978, QTKT_LINKS_5728];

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
