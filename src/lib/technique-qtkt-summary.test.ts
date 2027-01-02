import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import qd201 from "@/data/qtkt/qd201-2014.json";
import qd7708 from "@/data/qtkt/qd7708-2016.json";
import qd4484 from "@/data/qtkt/qd4484-2016.json";
import qd3338 from "@/data/qtkt/qd3338-2013.json";
import qd3978 from "@/data/qtkt/qd3978-2012.json";
import qd5728 from "@/data/qtkt/qd5728-2017.json";
import qd1296 from "@/data/qtkt/qd1296-2026.json";
import { QTKT_LINKS, QTKT_LINKS_3338, QTKT_LINKS_3978, QTKT_LINKS_4484, QTKT_LINKS_1296, QTKT_LINKS_5728, QTKT_LINKS_7708, qtktKey, qtktSearch, qtktSummariesFor } from "./technique-qtkt-summary";
import { bytQtktRefs, qtktCriteria, QTKT_CRITERIA_GROUPS } from "./qtkt-criteria";
import { buildPaySheet } from "./bhyt-pay-sheet";

describe("Tóm tắt QTKT QĐ 201/QĐ-BYT gắn vào DVKT trong Tra cứu", () => {
  it("đủ 53 quy trình, mỗi quy trình có chỉ định, chống chỉ định và các bước", () => {
    expect(qd201.procedures.map((p) => p.no)).toEqual(Array.from({ length: 53 }, (_, i) => i + 1));
    for (const p of qd201.procedures) {
      expect(p.title.length).toBeGreaterThan(5);
      expect(p.indications.length).toBeGreaterThan(0);
      expect(p.contraindications.length).toBeGreaterThan(0);
      expect(p.steps.length).toBeGreaterThan(2);
    }
  });
  it("chuẩn hóa mã tương đương, mã _GT và mã PL1 về cùng khóa", () => {
    expect(qtktKey("10.0507.0459_GT")).toBe("10.507");
    expect(qtktKey("03.3297.0491")).toBe("3.3297");
    expect(qtktKey("27.185")).toBe("27.185");
  });
  it("PTNS cắt đoạn ruột non lấy quy trình nội soi số 51, không lẫn quy trình mổ mở", () => {
    const s = qtktSummariesFor("27.0185.0457");
    expect(s.map((x) => x.no)).toEqual([51]);
    expect(s[0].qd).toBe("201/QĐ-BYT");
    expect(s[0].title).toMatch(/nội soi/i);
  });
  it("mổ mở không có quy trình cùng tên thì không gắn quy trình nội soi", () => {
    expect(qtktSummariesFor("10.506")).toEqual([]); // cắt ruột thừa đơn thuần (mổ mở)
    expect(qtktSummariesFor("10.621")).toEqual([]); // cắt túi mật (mổ mở)
    expect(qtktSummariesFor("99.999")).toEqual([]);
  });
  it("DVKT gồm hai phương pháp thì hiện cả hai quy trình", () => {
    expect(qtktSummariesFor("10.549").map((x) => x.no)).toEqual([7, 8]);
  });
  it("mọi số quy trình trong bảng liên kết đều có trong tài liệu", () => {
    const nos = new Set(qd201.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS)) for (const n of l.nos) expect(nos.has(n)).toBe(true);
  });
  it("phiếu DVKT mang quy trình sang thẻ hiển thị; thuốc không có", () => {
    const sheet = buildPaySheet({ kind: "DVKT", code: "27.0193.0457", name: "PTNS cắt đại tràng phải", approved: ["Khoa Ngoại"], qtkt: qtktSummariesFor("27.193") });
    expect(sheet.qtkt?.[0].no).toBe(36);
    expect(buildPaySheet({ kind: "THUOC", code: "40.1", name: "x" }).qtkt).toBeUndefined();
  });
  it("Tra cứu trả quy trình cho từng DVKT và thẻ phiếu hiện chỉ định, chống chỉ định, các bước", () => {
    const route = readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8");
    expect(route).toContain("qtkt: qtktSummariesFor(String(t.code))");
    expect(readFileSync("src/components/pay-sheet.tsx", "utf8")).toContain("<QtktSummaryList items={sheet.qtkt} />");
    expect(readFileSync("src/components/technique-catalog-client.tsx", "utf8")).toContain("<TechniqueQtkt code={it.code} />");
    const card = readFileSync("src/components/qtkt-summary-list.tsx", "utf8");
    for (const t of ["Chỉ định", "Chống chỉ định", "Các bước tiến hành", "Quy trình kỹ thuật số"]) expect(card).toContain(t);
  });
  it("mọi quy trình đang gắn vào DVKT đều có số trang bản gốc đã đối chiếu, và thẻ hiện số trang", () => {
    const byNo = new Map(qd201.procedures.map((p) => [p.no, p as { no: number; page?: number }]));
    for (const l of Object.values(QTKT_LINKS)) for (const n of l.nos) expect(byNo.get(n)?.page, `quy trình ${n}`).toBeGreaterThan(5);
    expect(qtktSummariesFor("10.536")[0].page).toBe(12);
    expect(qtktSummariesFor("10.555")[0].title).toBe("Phẫu thuật áp xe cạnh hậu môn");
    expect(readFileSync("src/components/qtkt-summary-list.tsx", "utf8")).toContain("trang ${p.page}");
  });
});

describe("Tóm tắt QTKT QĐ 7708/QĐ-BYT (Phẫu thuật nội soi) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang bản gốc, chỉ định, chống chỉ định và các bước; không trùng số", () => {
    const nos = qd7708.procedures.map((p) => p.no);
    expect(new Set(nos).size).toBe(nos.length);
    for (const p of qd7708.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.indications.length).toBeGreaterThan(0);
      expect(p.contraindications.length).toBeGreaterThan(0);
      expect(p.steps.length).toBeGreaterThan(2);
    }
  });
  it("mọi số quy trình trong bảng liên kết 7708 đều có trong tài liệu", () => {
    const nos = new Set(qd7708.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_7708)) {
      expect(l.qd).toBe("7708/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n)).toBe(true);
    }
  });
  it("PTNS cắt ruột thừa, cắt túi mật, cắt lách lấy đúng quy trình 7708 và số trang", () => {
    const rt = qtktSummariesFor("27.0187.2039");
    expect(rt.map((x) => [x.qd, x.no, x.page])).toEqual([["7708/QĐ-BYT", 148, 562]]);
    expect(qtktSummariesFor("3.4021").map((x) => x.no)).toEqual([153]);
    expect(qtktSummariesFor("27.298")[0].title).toBe("Phẫu thuật cắt lách nội soi");
  });
  it("có và không nạo vét hạch là hai quy trình khác nhau", () => {
    expect(qtktSummariesFor("27.215").find((x) => x.qd === "7708/QĐ-BYT")?.no).toBe(194);
    expect(qtktSummariesFor("27.216").map((x) => x.no)).toEqual([195]);
    expect(qtktSummariesFor("27.217").map((x) => x.no)).toEqual([196]);
    expect(qtktSummariesFor("27.218").map((x) => x.no)).toEqual([197]);
  });
  it("mã có quy trình cùng tên ở cả QĐ 201 và QĐ 7708 thì hiện cả hai", () => {
    expect(qtktSummariesFor("27.193").map((x) => [x.qd, x.no])).toEqual([["201/QĐ-BYT", 36], ["7708/QĐ-BYT", 118]]);
  });
  it("mã chưa có quy trình cùng tên thì không gắn", () => {
    expect(qtktSummariesFor("27.188")).toEqual([]); // cắt ruột thừa + rửa bụng
    expect(qtktSummariesFor("27.468")).toEqual([]); // tái tạo DCCT bằng gân tứ đầu: QĐ 7708 không có
    expect(qtktSummariesFor("27.469")).toEqual([]); // tái tạo lại DCCT: quy trình 34 là tái tạo lần đầu
    expect(qtktSummariesFor("27.413")).toEqual([]); // phụ khoa: QĐ 7708 không có quy trình cùng tên
  });
  it("tiết niệu, khớp gối, tiêu hóa đợt 2 lấy đúng quy trình và trang bản gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("27.0356.0475")).toEqual([["7708/QĐ-BYT", 72, 273]]); // lấy sỏi bể thận qua ổ bụng
    expect(pick("27.357")).toEqual([["7708/QĐ-BYT", 73, 278]]); // sau phúc mạc: quy trình khác
    expect(pick("27.466")).toEqual([["7708/QĐ-BYT", 29, 108]]); // DCCT gân bánh chè tự thân (Phần 1)
    expect(pick("27.461")).toEqual([["7708/QĐ-BYT", 41, 154]]);
    expect(pick("27.156")).toEqual([["7708/QĐ-BYT", 113, 441]]); // cắt 3/4 dạ dày
    expect(pick("27.195")).toEqual([["7708/QĐ-BYT", 116, 454]]);
    expect(pick("20.63")).toEqual([["7708/QĐ-BYT", 191, 730]]);
    expect(pick("27.304").map((x) => x[1])).toEqual([192]);
    expect(pick("27.305").map((x) => x[1])).toEqual([193]);
  });
  it("cắt chỏm nang và cắt nang, qua và sau phúc mạc là bốn quy trình khác nhau", () => {
    const nos = ["27.347", "27.348", "27.349", "27.350"].map((c) => qtktSummariesFor(c)[0].no);
    expect(nos).toEqual([88, 89, 87, 90]);
  });
  it("thẻ ghi rõ quyết định cạnh số quy trình", () => {
    expect(readFileSync("src/components/qtkt-summary-list.tsx", "utf8")).toContain('Quy trình kỹ thuật số {p.no} (QĐ {p.qd.split("/")[0]})');
  });
});

describe("Tóm tắt QTKT QĐ 4484/QĐ-BYT (Chấn thương chỉnh hình) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang, chỉ định, chống chỉ định và các bước", () => {
    expect(qd4484.procedures.length).toBe(88);
    for (const p of qd4484.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(5);
      expect(p.indications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.steps.length, `quy trình ${p.no}`).toBeGreaterThan(2);
    }
  });

  it("mọi số quy trình trong bảng liên kết 4484 đều có trong tài liệu", () => {
    const nos = new Set(qd4484.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_4484)) {
      expect(l.qd).toBe("4484/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n), `quy trình ${n}`).toBe(true);
    }
  });

  it("lấy đúng quy trình và trang của file gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("10.716")).toEqual([["4484/QĐ-BYT", 1, 6]]); // tháo khớp vai
    expect(pick("10.722")).toEqual([["4484/QĐ-BYT", 4, 11]]); // trật khớp ức đòn
    expect(pick("10.798")).toEqual([["4484/QĐ-BYT", 13, 27]]); // gãy hở độ I hai xương cẳng tay
    expect(pick("10.743")).toEqual([["4484/QĐ-BYT", 23, 47]]); // đầu dưới xương quay (quy trình 23)
    expect(pick("10.820")).toEqual([["4484/QĐ-BYT", 51, 107]]); // đầu dưới xương quay (quy trình 51)
    expect(pick("10.805")).toEqual([["4484/QĐ-BYT", 41, 84]]);
    expect(pick("10.866")).toEqual([["4484/QĐ-BYT", 71, 143]]); // Pilon
    expect(pick("10.782")).toEqual([["4484/QĐ-BYT", 71, 143]]);
    expect(pick("10.879")).toEqual([["4484/QĐ-BYT", 82, 167]]);
    expect(pick("3.3901")).toEqual([["4484/QĐ-BYT", 87, 183]]); // rút đinh
    expect(pick("10.948")).toEqual([["4484/QĐ-BYT", 90, 185]]);
  });

  it("không gắn khi tài liệu không có nội dung hoặc không cùng tên", () => {
    expect(qtktSummariesFor("10.736")).toEqual([]); // Monteggia: thân tài liệu không có quy trình 11
    expect(qtktSummariesFor("3.3679")).toEqual([]);
    expect(qtktSummariesFor("10.796")).toEqual([]); // gãy hở độ II trên và liên lồi cầu đùi
    expect(qtktSummariesFor("10.761")).toEqual([]); // gãy cổ xương đùi
  });
});

describe("Tóm tắt QTKT QĐ 3338/QĐ-BYT (Ung bướu) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang, chỉ định, chống chỉ định và các bước", () => {
    expect(qd3338.procedures.length).toBe(39);
    for (const p of qd3338.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(5);
      expect(p.indications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.contraindications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.steps.length, `quy trình ${p.no}`).toBeGreaterThan(2);
    }
  });

  it("mọi số quy trình trong bảng liên kết 3338 đều có trong tài liệu", () => {
    const nos = new Set(qd3338.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_3338)) {
      expect(l.qd).toBe("3338/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n), `quy trình ${n}`).toBe(true);
    }
  });

  it("lấy đúng quy trình và trang của file gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("12.272")).toEqual([["3338/QĐ-BYT", 37, 440]]); // Patey
    expect(pick("12.293")).toEqual([["3338/QĐ-BYT", 133, 513]]); // Wertheim Meigs
    expect(pick("12.15")).toEqual([["3338/QĐ-BYT", 2, 113]]); // cắt toàn bộ tuyến giáp do ung thư
    expect(pick("12.0210.0001")).toEqual([["3338/QĐ-BYT", 22, 341]]); // mã tương đương vẫn ra quy trình
    expect(pick("3.2665")).toEqual([["3338/QĐ-BYT", 22, 341]]);
    expect(pick("12.203")).toEqual([["3338/QĐ-BYT", 25, 286]]); // mở thông dạ dày
    expect(pick("12.368")).toEqual([["3338/QĐ-BYT", 252, 823], ["3338/QĐ-BYT", 64, 740]]); // tĩnh mạch ngoại vi và qua buồng tiêm
    expect(pick("12.367")).toEqual([["3338/QĐ-BYT", 251, 820]]); // động mạch
    expect(pick("12.369")).toEqual([["3338/QĐ-BYT", 253, 827]]); // màng bụng
  });

  it("không gắn khi tên quy trình khác hoặc chưa có trong tài liệu", () => {
    expect(qtktSummariesFor("12.11")).toEqual([]);
    expect(qtktSummariesFor("12.199")).toEqual([]);
    expect(qtktSummariesFor("12.300")).toEqual([]);
  });
});

describe("Tóm tắt QTKT QĐ 3978/QĐ-BYT (Tai Mũi Họng) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang, chỉ định, chống chỉ định và các bước", () => {
    expect(qd3978.procedures.length).toBe(87);
    for (const p of qd3978.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(14);
      expect(p.indications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.contraindications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.steps.length, `quy trình ${p.no}`).toBeGreaterThan(2);
    }
  });

  it("mọi số quy trình trong bảng liên kết 3978 đều có trong tài liệu", () => {
    const nos = new Set(qd3978.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_3978)) {
      expect(l.qd).toBe("3978/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n), `quy trình ${n}`).toBe(true);
    }
  });

  it("lấy đúng quy trình và trang in của bản gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("15.149")).toEqual([["3978/QĐ-BYT", 80, 227]]); // cắt amidan
    expect(pick("3.2179")).toEqual([["3978/QĐ-BYT", 80, 227], ["3978/QĐ-BYT", 81, 231]]); // gây tê hoặc gây mê
    expect(pick("15.112")).toEqual([["3978/QĐ-BYT", 67, 193]]); // chỉnh hình vách ngăn
    expect(pick("15.37")).toEqual([["3978/QĐ-BYT", 27, 89]]); // chỉnh hình tai giữa mổ mở
    expect(pick("15.38")).toEqual([["3978/QĐ-BYT", 28, 94]]); // chỉnh hình tai giữa nội soi
    expect(pick("15.0174.0001")).toEqual([["3978/QĐ-BYT", 44, 135]]); // mã tương đương vẫn ra mở khí quản
    expect(pick("15.148")).toEqual([["3978/QĐ-BYT", 115, 326]]); // UPPP
  });

  it("không gắn khi QĐ 3978 không có quy trình cùng tên", () => {
    expect(qtktSummariesFor("15.81")).toEqual([]); // nội soi cắt polyp mũi
    expect(qtktSummariesFor("15.113")).toEqual([]); // nội soi chỉnh hình vách ngăn
    expect(qtktSummariesFor("15.166")).toEqual([]); // vi phẫu thanh quản
  });
});

describe("Tóm tắt QTKT QĐ 5728/QĐ-BYT (Chấn thương chỉnh hình) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang, chỉ định, chống chỉ định và các bước", () => {
    expect(qd5728.procedures.length).toBe(36);
    for (const p of qd5728.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(1);
      expect(p.indications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.contraindications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.steps.length, `quy trình ${p.no}`).toBeGreaterThan(2);
    }
  });

  it("mọi số quy trình trong bảng liên kết 5728 đều có trong tài liệu", () => {
    const nos = new Set(qd5728.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_5728)) {
      expect(l.qd).toBe("5728/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n), `quy trình ${n}`).toBe(true);
    }
  });

  it("lấy đúng quy trình và trang in của bản gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("10.774")).toEqual([["5728/QĐ-BYT", 1, 2]]); // lấy toàn bộ xương bánh chè
    expect(pick("10.896")).toEqual([["5728/QĐ-BYT", 19, 39], ["5728/QĐ-BYT", 20, 41]]); // chân chữ O và chữ X
    expect(pick("10.1008")).toEqual([["5728/QĐ-BYT", 33, 66]]); // nắn bó bột Pouteau - Colles
    expect(pick("10.0996.0545")).toEqual([["5728/QĐ-BYT", 31, 62]]); // mã tương đương vẫn ra nắn bó bột xương đòn
    expect(pick("10.962")).toEqual([["5728/QĐ-BYT", 62, 119]]); // vá da > 10 cm2
  });

  it("có người thực hiện theo mục Chuẩn bị của bản gốc, quy trình bản gốc không ghi thì để trống", () => {
    const [bot] = qtktSummariesFor("10.1008"); // nắn bó bột Pouteau - Colles
    expect(bot.performers).toBe("04 người: 01 bác sĩ, 03 kỹ thuật viên");
    const khongGhi = qd5728.procedures.filter((p) => !("performers" in p)).map((p) => p.no);
    expect(khongGhi).toEqual([3, 4, 16, 18]);
  });
  it("QĐ 7708 có người thực hiện cho mọi quy trình đã gắn, trừ quy trình 132 bản gốc chỉ dẫn chiếu quy trình khác", () => {
    const thieu = qd7708.procedures.filter((p) => !("performers" in p)).map((p) => p.no);
    expect(thieu).toEqual([132]);
    const qt29 = qd7708.procedures.find((p) => p.no === 29);
    expect(qt29?.performers).toBe("Phẫu thuật viên là bác sĩ chuyên khoa chấn thương chỉnh hình");
  });

  it("QĐ 3338 có người thực hiện cho mọi quy trình đã gắn, trừ 4 quy trình bản gốc không có mục Người thực hiện", () => {
    const thieu = qd3338.procedures.filter((p) => !("performers" in p)).map((p) => p.no).sort((a, b) => a - b);
    expect(thieu).toEqual([22, 64, 207, 266]);
    const qt39 = qd3338.procedures.find((p) => p.no === 39);
    expect(qt39?.performers).toBe("1 phẫu thuật viên, 2 phụ mổ, 1 điều dưỡng");
  });

  it("QĐ 201 có người thực hiện và số trang cho mọi quy trình, trừ các quy trình bản gốc chỉ dẫn chiếu bài khác", () => {
    const thieu = qd201.procedures.filter((p) => !("performers" in p)).map((p) => p.no).sort((a, b) => a - b);
    expect(thieu).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 36, 37, 38, 40]);
    expect(qd201.procedures.every((p) => typeof p.page === "number" && p.page > 0)).toBe(true);
    const qt52 = qd201.procedures.find((p) => p.no === 52);
    expect(qt52?.page).toBe(182);
    expect(qt52?.performers).toBe("Người thực hiện chuyên khoa tiêu hóa đã được đào tạo phẫu thuật nội soi cơ bản");
  });

  it("QĐ 4484 có người thực hiện cho đủ 88 quy trình theo mục Chuẩn bị của bản gốc", () => {
    const thieu = qd4484.procedures.filter((p) => !("performers" in p)).map((p) => p.no);
    expect(thieu).toEqual([]);
    const qt5 = qd4484.procedures.find((p) => p.no === 5);
    expect(qt5?.page).toBe(12);
    expect(qt5?.performers).toBe("Phẫu thuật viên là bác sĩ chuyên khoa chấn thương chỉnh hình");
    const qt84 = qd4484.procedures.find((p) => p.no === 84);
    expect(qt84?.performers).toBe("Phẫu thuật viên chuyên khoa chấn thương chỉnh hình đã được đào tạo về thay khớp; 2 phẫu thuật viên phụ mổ");
  });

  it("QĐ 3978 có người thực hiện theo bản gốc, chỉ QT 61 bản gốc không ghi", () => {
    const thieu = qd3978.procedures.filter((p) => !("performers" in p)).map((p) => p.no);
    expect(thieu).toEqual([61]); // Cắt polyp mũi: mục Chuẩn bị chỉ có phương tiện và người bệnh
    const qt13 = qd3978.procedures.find((p) => p.no === 13);
    expect(qt13?.performers).toContain("cấp II");
    const qt71 = qd3978.procedures.find((p) => p.no === 71);
    expect(qt71?.page).toBe(203); // trang in của bài Tịt lỗ mũi sau bẩm sinh
    expect(qt71?.performers).toBe("Bác sĩ chuyên khoa Tai Mũi Họng");
    expect(qd3978.procedures.find((p) => p.no === 85)?.page).toBe(242);
    expect(qd3978.procedures.find((p) => p.no === 112)?.page).toBe(318);
  });

  it("không gắn khi QĐ 5728 không có quy trình cùng tên", () => {
    expect(qtktSummariesFor("10.892")).toEqual([]); // bàn chân khoèo Ponseti
    expect(qtktSummariesFor("10.913")).toEqual([]); // kết hợp xương gãy Monteggia
    expect(qtktSummariesFor("13.151").map((x) => x.qd)).toEqual(["1296/QĐ-BYT"]); // chích áp xe Bartholin ghi nhầm QĐ 5728: lấy quy trình Sản
  });
});

describe("Tóm tắt QTKT QĐ 1296/QĐ-BYT (Sản phụ khoa - Tập 1) gắn vào DVKT trong Tra cứu", () => {
  it("mỗi quy trình có số trang, chỉ định, chống chỉ định và các bước", () => {
    expect(qd1296.procedures.length).toBe(82);
    for (const p of qd1296.procedures) {
      expect(p.page, `quy trình ${p.no}`).toBeGreaterThan(1);
      expect(p.indications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.contraindications.length, `quy trình ${p.no}`).toBeGreaterThan(0);
      expect(p.steps.length, `quy trình ${p.no}`).toBeGreaterThan(2);
    }
  });

  it("mọi số quy trình trong bảng liên kết 1296 đều có trong tài liệu, không trùng mã với QĐ khác", () => {
    const nos = new Set(qd1296.procedures.map((p) => p.no));
    for (const l of Object.values(QTKT_LINKS_1296)) {
      expect(l.qd).toBe("1296/QĐ-BYT");
      for (const n of l.nos) expect(nos.has(n), `quy trình ${n}`).toBe(true);
    }
    for (const code of Object.keys(QTKT_LINKS_1296)) expect(qtktSummariesFor(code).every((x) => x.qd === "1296/QĐ-BYT"), code).toBe(true);
  });

  it("lấy đúng quy trình và trang in của bản gốc", () => {
    const pick = (c: string) => qtktSummariesFor(c).map((x) => [x.qd, x.no, x.page]);
    expect(pick("13.7")).toEqual([["1296/QĐ-BYT", 190, 670]]); // mổ lấy thai lần đầu
    expect(pick("13.0002.0672_GT")).toEqual([["1296/QĐ-BYT", 191, 673]]); // mã tương đương, hậu tố _GT
    expect(pick("13.144")).toEqual([["1296/QĐ-BYT", 104, 385]]); // xoắn polyp cổ tử cung
    expect(pick("13.30")).toEqual([["1296/QĐ-BYT", 171, 615], ["1296/QĐ-BYT", 172, 617]]); // khâu rách cổ tử cung, âm đạo
    expect(pick("3.2256")).toEqual([["1296/QĐ-BYT", 99, 372]]); // làm lại tầng sinh môn và cơ vòng
  });

  it("có người thực hiện, thời gian và nơi làm để kiểm tuân thủ", () => {
    const [mo] = qtktSummariesFor("13.7");
    expect(mo.performers).toContain("phẫu thuật viên chính");
    expect(mo.duration).toBe("khoảng 1-3 giờ");
    expect(mo.place).toBe("Phòng phẫu thuật");
  });

  it("mọi quy trình QĐ 1296 đã gắn đều có đủ người thực hiện, thời gian và nơi làm", () => {
    const thieu = Object.keys(QTKT_LINKS_1296)
      .flatMap((c) => qtktSummariesFor(c))
      .filter((x) => !x.performers || !x.duration || !x.place)
      .map((x) => x.no);
    expect(thieu).toEqual([]);
    const [polyp] = qtktSummariesFor("13.144"); // quy trình 104, trang 385-386
    expect(polyp.duration).toBe("khoảng 0,5-1 giờ");
    expect(polyp.place).toBe("Phòng thủ thuật hoặc phòng phẫu thuật");
  });

  it("không gắn khi QĐ 1296 không có quy trình cùng tên", () => {
    expect(qtktSummariesFor("13.128")).toEqual([]); // nội soi buồng tử cung can thiệp
    expect(qtktSummariesFor("13.77")).toEqual([]); // nội soi bóc u lạc nội mạc tử cung
  });
});

describe("Tìm quy trình và dựng tiêu chí bảng kiểm tuân thủ QTKT (Danh mục kỹ thuật, Audit lâm sàng)", () => {
  it("tìm theo mã DVKT hoặc theo tên không dấu", () => {
    expect(qtktSearch("13.0007.0671").map((x) => x.no)).toEqual([190]);
    expect(qtktSearch("lay thai lan dau").map((x) => [x.qd, x.no])).toEqual([["1296/QĐ-BYT", 190]]);
    expect(qtktSearch("x")).toEqual([]);
  });

  it("tiêu chí gồm chỉ định, chống chỉ định, ê kíp, nơi làm, thời gian và từng bước", () => {
    const [p] = qtktSummariesFor("13.7");
    const rows = qtktCriteria(p);
    expect(rows[0].content.startsWith("Có một trong các chỉ định")).toBe(true);
    expect(rows[0].group).toBe("Chỉ định phù hợp");
    expect(rows.find((r) => r.content.startsWith("Đủ người thực hiện"))?.group).toBe("Nhân sự, nơi thực hiện, thời gian");
    expect(rows.some((r) => r.content === "Thực hiện đúng nơi: Phòng phẫu thuật")).toBe(true);
    expect(rows.filter((r) => r.group === "Trình tự kỹ thuật").length).toBe(p.steps.filter((x) => x.startsWith("Bước")).length);
    expect(rows.filter((r) => r.group === "Theo dõi, xử trí tai biến").length).toBe(1);
    expect(rows.every((r) => r.category === "QĐ 1296 · QT 190")).toBe(true);
    expect(rows.every((r) => (QTKT_CRITERIA_GROUPS as readonly string[]).includes(r.group))).toBe(true);
    // mỗi chống chỉ định là một tiêu chí riêng để chấm
    const withCci = qd201.procedures.find((x) => x.contraindications.filter((c) => !/^(Quy trình gốc|Thận trọng)/i.test(c)).length > 1)!;
    const cciRows = qtktCriteria({ ...withCci, qd: qd201.qd, qd_year: "2014", qd_title: qd201.title, note: qd201.note }).filter((r) => r.group === "Đã loại trừ chống chỉ định");
    expect(cciRows.length).toBe(withCci.contraindications.filter((c) => !/^(Quy trình gốc|Thận trọng)/i.test(c)).length);
    expect(cciRows.every((r) => r.content.startsWith("Không có: "))).toBe(true);
    // quy trình không có mục chống chỉ định: không sinh tiêu chí rỗng
    expect(qtktCriteria(qtktSummariesFor("13.7")[0]).some((r) => r.content.includes("Quy trình gốc"))).toBe(false);
  });
});

describe("Dấu mẫu bảng kiểm xây từ QTKT Bộ Y tế", () => {
  it("nhận ra tiêu chí lấy từ Bộ Y tế qua căn cứ ghi ở phân loại, bỏ qua phân loại bệnh viện tự đặt", () => {
    const cats = qtktCriteria(qtktSummariesFor("13.7")[0]).map((r) => r.category);
    expect(bytQtktRefs([...cats, null, "A. NHẬN DIỆN", "QĐ nội bộ"])).toEqual(["QĐ 1296 · QT 190"]);
    expect(bytQtktRefs(["A. NHẬN DIỆN ĐÚNG NGƯỜI BỆNH", null])).toEqual([]);
    for (const f of ["src/components/hsba-checklist-client.tsx", "src/components/hsba-record-audit-client.tsx"]) expect(readFileSync(f, "utf8")).toContain("BYT_QTKT_BADGE");
  });
});
