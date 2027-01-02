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
import qd1296 from "@/data/qtkt/qd1296-2026.json";

// performers, duration, place: mục "Người thực hiện", "Thời gian thực hiện", "Địa điểm thực hiện" của quy trình gốc,
// để khi kiểm tuân thủ QTKT đối chiếu được ê kíp, thời gian và nơi làm ghi trong hồ sơ.
export type QtktProcedure = { no: number; title: string; page?: number; indications: string[]; contraindications: string[]; steps: string[]; performers?: string; duration?: string; place?: string };
export type QtktVolume = { qd: string; qd_date: string; title: string; note: string; procedures: QtktProcedure[] };
export type QtktSummary = QtktProcedure & { qd: string; qd_year: string; qd_title: string; note: string };

const VOLUMES: QtktVolume[] = [qd201 as QtktVolume, qd7708 as QtktVolume, qd4484 as QtktVolume, qd3338 as QtktVolume, qd3978 as QtktVolume, qd5728 as QtktVolume, qd1296 as QtktVolume];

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

// Mã PL1 → quy trình trong QĐ 1296/QĐ-BYT (08/05/2026) Hướng dẫn quy trình kỹ thuật về Sản phụ khoa - Tập 1.
// Gồm các mã mà dữ liệu liên kết của bệnh viện ghi căn cứ QĐ 1296, và các mã Sản trước đây ghi QĐ 1377/QĐ-BYT (2013, đã hết hiệu lực,
// được QĐ 1296 thay thế) hoặc ghi nhầm QĐ 5728, khi QĐ 1296 có quy trình cùng tên. Tên DVKT gộp hai kỹ thuật (ví dụ cắt vách ngăn
// và mở thông âm đạo, u buồng trứng hoặc phần phụ, khâu rách cổ tử cung và âm đạo) gắn cả hai quy trình.
// Xoắn polyp cổ tử cung gắn quy trình 104 (cắt polype đường âm đạo, có bước kẹp xoắn cuống), không gắn quy trình 90 dành cho polype lớn.
// Chưa gắn vì QĐ 1296 Tập 1 không có quy trình cùng tên: nội soi buồng tử cung can thiệp (13.128, 20.103, tên quá chung),
// nội soi bóc u lạc nội mạc tử cung (13.77), nội soi điều trị vô sinh (13.97), phẫu thuật vết thương tầng sinh môn đơn giản (3.3407).
export const QTKT_LINKS_1296: Record<string, { qd: string; nos: number[] }> = Object.fromEntries(
  (
    [
      ["3.2247", [88]], // Cắt cụt cổ tử cung
      ["3.2252", [97, 98]], // Phẫu thuật cắt vách ngăn âm đạo, mở thông âm đạo
      ["3.2254", [70]], // Phẫu thuật mở bụng xử trí viêm phúc mạc tiểu khung, viêm phần phụ, ứ mủ vòi trứng
      ["3.2256", [99]], // Phẫu thuật làm lại tầng sinh môn và cơ vòng do rách phức tạp
      ["3.2258", [111]], // Chích áp xe tuyến Bartholin
      ["3.2260", [121]], // Chọc dò túi cùng Douglas
      ["3.2261", [127]], // Chọc hút dịch do máu tụ sau mổ
      ["3.2262", [108]], // Lấy dị vật âm đạo
      ["3.2263", [109]], // Khâu rách cùng đồ âm đạo
      ["3.2732", [58, 59]], // Phẫu thuật mở bụng cắt u buồng trứng hoặc cắt phần phụ
      ["3.2733", [92]], // Cắt u thành âm đạo
      ["3.3400", [175]], // Lấy máu tụ tầng sinh môn
      ["3.3405", [121]], // Chọc dò túi cùng Douglas
      ["3.3406", [181]], // Trích áp xe tầng sinh môn
      ["3.4133", [69]], // Phẫu thuật nội soi xử trí viêm phúc mạc tiểu khung, viêm phần phụ, ứ mủ vòi trứng
      ["3.4141", [63, 64]], // Phẫu thuật nội soi cắt u buồng trứng và phần phụ
      ["12.279", [104]], // Thủ thuật xoắn polyp cổ tử cung, âm đạo
      ["12.289", [57]], // Phẫu thuật cắt polip buồng tử cung
      ["12.302", [29]], // Bóc nhân ung thư nguyên bào nuôi di căn âm đạo
      ["12.309", [112]], // Bóc nang tuyến Bartholin
      ["13.2", [191]], // Phẫu thuật lấy thai lần hai trở lên
      ["13.3", [192]], // Phẫu thuật lấy thai trên người bệnh có sẹo mổ bụng cũ phức tạp
      ["13.7", [190]], // Phẫu thuật lấy thai lần đầu
      ["13.18", [201]], // Khâu tử cung do nạo thủng
      ["13.19", [179]], // Giảm đau trong đẻ bằng phương pháp gây tê ngoài màng cứng
      ["13.23", [150]], // Nonstress test (Khoa Sản)
      ["13.24", [158]], // Đỡ đẻ ngôi ngược (*)
      ["13.25", [162]], // Nội xoay thai
      ["13.26", [157]], // Đỡ đẻ từ sinh đôi trở lên
      ["13.27", [167]], // Forceps
      ["13.28", [168]], // Giác hút
      ["13.30", [171, 172]], // Khâu phục hồi rách cổ tử cung, âm đạo
      ["13.32", [175]], // Lấy khối máu tụ âm đạo, tầng sinh môn
      ["13.33", [156]], // Đỡ đẻ thường ngôi chỏm
      ["13.40", [184]], // Làm thuốc vết khâu tầng sinh môn nhiễm khuẩn
      ["13.48", [117]], // Nong cổ tử cung do bế sản dịch
      ["13.49", [180]], // Nạo sót thai, nạo sót rau sau sẩy, sau đẻ
      ["13.51", [183]], // Điều trị tắc tia sữa bằng sóng ngắn, hồng ngoại
      ["13.52", [188]], // Khâu vòng cổ tử cung
      ["13.53", [189]], // Cắt chỉ khâu vòng cổ tử cung
      ["13.54", [181]], // Chích áp xe tầng sinh môn
      ["13.55", [34]], // Phẫu thuật nội soi cắt tử cung hoàn toàn và vét hạch chậu hai bên
      ["13.62", [36]], // Phẫu thuật Wertheim (cắt tử cung tận gốc + vét hạch)
      ["13.63", [33]], // Phẫu thuật nội soi cắt tử cung hoàn toàn
      ["13.64", [45]], // Phẫu thuật nội soi cắt tử cung bán phần
      ["13.65", [52]], // Phẫu thuật nội soi bóc u xơ tử cung
      ["13.67", [49]], // Phẫu thuật cắt tử cung đường âm đạo
      ["13.70", [47]], // Phẫu thuật mở bụng cắt tử cung bán phần
      ["13.71", [54]], // Phẫu thuật mở bụng bóc u xơ tử cung
      ["13.72", [58, 59]], // Phẫu thuật mở bụng cắt u buồng trứng hoặc cắt phần phụ
      ["13.73", [69]], // Phẫu thuật nội soi xử trí viêm phúc mạc tiểu khung, viêm phần phụ, ứ mủ vòi trứng
      ["13.74", [70]], // Phẫu thuật mở bụng xử trí viêm phúc mạc tiểu khung, viêm phần phụ, ứ mủ vòi trứng
      ["13.80", [63]], // Phẫu thuật nội soi cắt u nang buồng trứng xoắn
      ["13.81", [63, 67]], // Phẫu thuật nội soi cắt u nang buồng trứng, nang cạnh vòi tử cung
      ["13.82", [63, 146]], // Phẫu thuật nội soi cắt u nang buồng trứng kèm triệt sản
      ["13.83", [63, 64]], // Phẫu thuật nội soi cắt u buồng trứng và phần phụ
      ["13.88", [66]], // Phẫu thuật nội soi thai ngoài tử cung vỡ
      ["13.90", [66]], // Phẫu thuật nội soi thai ngoài tử cung chưa vỡ
      ["13.91", [71]], // Phẫu thuật chửa ngoài tử cung vỡ có choáng
      ["13.92", [71]], // Phẫu thuật chửa ngoài tử cung không có choáng
      ["13.93", [71]], // Phẫu thuật chửa ngoài tử cung thể huyết tụ thành nang
      ["13.101", [80]], // Phẫu thuật Crossen
      ["13.102", [81]], // Phẫu thuật Manchester
      ["13.109", [97, 98]], // Phẫu thuật cắt vách ngăn âm đạo, mở thông âm đạo
      ["13.112", [99]], // Phẫu thuật làm lại tầng sinh môn và cơ vòng do rách phức tạp
      ["13.114", [29]], // Bóc nhân ung thư nguyên bào nuôi di căn âm đạo
      ["13.115", [101, 102]], // Phẫu thuật bóc khối lạc nội mạc tử cung ở tầng sinh môn, thành bụng
      ["13.121", [43]], // Phẫu thuật nội soi buồng tử cung cắt nhân xơ tử cung dưới niêm mạc
      ["13.122", [42]], // Phẫu thuật nội soi buồng tử cung cắt polip buồng tử cung
      ["13.124", [40]], // Phẫu thuật nội soi buồng tử cung tách dính buồng tử cung
      ["13.127", [38]], // Nội soi buồng tử cung chẩn đoán
      ["13.129", [39]], // Nội soi buồng tử cung + sinh thiết buồng tử cung
      ["13.136", [103]], // Làm lại vết mổ thành bụng (bục, tụ máu, nhiễm khuẩn...) sau phẫu thuật sản phụ khoa
      ["13.140", [87]], // Khoét chóp cổ tử cung
      ["13.141", [88]], // Cắt cụt cổ tử cung
      ["13.143", [90]], // Phẫu thuật cắt polip cổ tử cung
      ["13.144", [104]], // Thủ thuật xoắn polip cổ tử cung, âm đạo
      ["13.145", [105]], // Điều trị tổn thương cổ tử cung bằng đốt điện, đốt nhiệt, đốt laser, áp lạnh...
      ["13.147", [92]], // Cắt u thành âm đạo
      ["13.148", [108]], // Lấy dị vật âm đạo
      ["13.149", [109]], // Khâu rách cùng đồ âm đạo
      ["13.150", [100]], // Làm lại thành âm đạo, tầng sinh môn
      ["13.151", [111]], // Chích áp xe tuyến Bartholin
      ["13.152", [112]], // Bóc nang tuyến Bartholin
      ["13.153", [126]], // Chích rạch màng trinh do ứ máu kinh
      ["13.156", [117]], // Nong buồng tử cung đặt dụng cụ chống dính
      ["13.157", [118]], // Hút buồng tử cung do rong kinh, rong huyết
      ["13.158", [120]], // Nạo hút thai trứng
      ["13.159", [122]], // Dẫn lưu cùng đồ Douglas
      ["13.160", [121]], // Chọc dò túi cùng Douglas
      ["13.161", [127]], // Chọc hút dịch do máu tụ sau mổ
      ["13.163", [25]], // Chích áp xe vú
      ["13.166", [124]], // Soi cổ tử cung
      ["13.174", [6]], // Cắt u vú lành tính
      ["13.175", [1]], // Bóc nhân xơ vú
      ["13.221", [227]], // Phẫu thuật nội soi lấy dụng cụ tử cung trong ổ bụng
      ["13.223", [146]], // Phẫu thuật nội soi triệt sản nữ
      ["13.224", [147]], // Triệt sản nữ qua đường rạch nhỏ
      ["13.231", [232, 233]], // Phá thai bằng thuốc cho tuổi thai đến hết 8 tuần
      ["13.238", [235, 236]], // Phá thai từ tuần thứ 6 đến hết 12 tuần bằng phương pháp hút chân không
      ["13.239", [232, 233]], // Phá thai bằng thuốc cho tuổi thai đến hết 7 tuần
      ["20.98", [38]], // Nội soi buồng tử cung chẩn đoán
      ["20.102", [40]], // Nội soi buồng tử cung tách dính buồng tử cung
      ["27.421", [52]], // Phẫu thuật nội soi bóc u xơ tử cung
      ["27.422", [42]], // Phẫu thuật nội soi buồng tử cung cắt polyp
    ] as const
  ).map(([code, nos]) => [code, { qd: "1296/QĐ-BYT", nos: [...nos] }]),
);

const LINK_TABLES = [QTKT_LINKS, QTKT_LINKS_7708, QTKT_LINKS_4484, QTKT_LINKS_3338, QTKT_LINKS_3978, QTKT_LINKS_5728, QTKT_LINKS_1296];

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

const fold = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/** Tìm quy trình đã tóm tắt theo mã DVKT (PL1 hoặc mã tương đương) hoặc theo tên quy trình (mọi từ đều phải có). */
export function qtktSearch(query: string, limit = 12): QtktSummary[] {
  const q = String(query).trim();
  if (!q) return [];
  const byCode = qtktKey(q) ? qtktSummariesFor(q) : [];
  if (byCode.length) return byCode.slice(0, limit);
  const words = fold(q).split(/\s+/).filter((w) => w.length >= 2);
  if (!words.length) return [];
  const out: QtktSummary[] = [];
  for (const vol of VOLUMES) for (const p of vol.procedures) {
    const t = fold(p.title);
    if (words.every((w) => t.includes(w))) out.push({ ...p, qd: vol.qd, qd_year: vol.qd_date.slice(0, 4), qd_title: vol.title, note: vol.note });
    if (out.length >= limit) return out;
  }
  return out;
}
