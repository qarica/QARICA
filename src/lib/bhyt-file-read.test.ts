import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCrossRequests, buildPartitionRequests, splitStaffByDay, tagSourceRows, pruneUnusedColumns, chunkRows, decodeText, detectDelimiter, pickLinesSheet, readCsvRows } from "./bhyt-file-read";
import { parseReviewLines } from "./bhyt-review-engine";

const HEADER = ["Mã ca", "Khoa", "Mã ICD", "Mã dịch vụ", "Tên dịch vụ", "Số lượng", "Đơn giá", "Thành tiền"];
const enc = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe("đọc file HIS ở trình duyệt", () => {
  it("nhận dấu phân cách ; và Tab (HIS/Excel Việt Nam), không chỉ dấu phẩy", () => {
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",");
    expect(detectDelimiter("Mã ca;Khoa;Mã ICD\nA1;Nội;J18")).toBe(";");
    expect(detectDelimiter("Mã ca\tKhoa\tMã ICD\nA1\tNội\tJ18")).toBe("\t");
    // dấu phẩy trong số thập phân không làm lệch khi cột thật là ;
    expect(detectDelimiter("Mã ca;Đơn giá\nA1;50000,5\nA2;1200,25")).toBe(";");
  });

  it("CSV dấu ; đọc ra đủ cột và nhận được cột bắt buộc", () => {
    const csv = "Mã ca;Khoa;Mã ICD;Mã dịch vụ;Số lượng\nCA1;Nội;J18.9;01.0001.0001;2\n";
    const rows = readCsvRows(enc(csv));
    expect(rows[0]).toHaveLength(5);
    const p = parseReviewLines(rows);
    expect(p.missing).toEqual([]);
    expect(p.lines).toHaveLength(1);
  });

  it("giải mã UTF-8 BOM, UTF-16 LE và Windows-1258 (không còn tiêu đề vỡ chữ)", () => {
    expect(decodeText(enc("﻿Mã ca;Khoa"))).toContain("Mã ca");
    const u16 = new Uint8Array([0xff, 0xfe, ...Array.from("Mã ca").flatMap((c) => [c.charCodeAt(0) & 0xff, c.charCodeAt(0) >> 8])]);
    expect(decodeText(u16.buffer as ArrayBuffer)).toBe("Mã ca");
    // "Khoa" + byte 0xE3 đơn lẻ không hợp lệ UTF-8 → rơi về bảng mã Windows
    const w = new Uint8Array([0x4b, 0x68, 0x6f, 0x61, 0xe3]);
    expect(decodeText(w.buffer as ArrayBuffer).startsWith("Khoa")).toBe(true);
  });

  it("workbook nhiều sheet: chọn sheet có bảng dòng dịch vụ, không mặc định sheet đầu", () => {
    const cover = [["Báo cáo tháng 12"], ["Đơn vị: BV"]];
    const lines = [HEADER, ["CA1", "Nội", "J18", "01.1", "Siêu âm", 1, 50000, 50000]];
    expect(pickLinesSheet([{ sheet: "Bìa", data: cover }, { sheet: "Chi tiết", data: lines }])).toBe(lines);
  });

  it("chia phần không cắt ngang một ca và lặp lại dòng tiêu đề; đủ số dòng", () => {
    const data: unknown[][] = [];
    for (let c = 0; c < 400; c++) for (let k = 0; k < 5; k++) data.push([`CA${c}`, "Nội", "J18", `01.${k}`, "DV", 1, 1000, 1000]);
    const rows = [HEADER, ...data];
    const chunks = chunkRows(rows, { maxRows: 300 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.reduce((n, ch) => n + ch.length - 1, 0)).toBe(2000);
    for (const ch of chunks) expect(ch[0]).toBe(HEADER);
    const seen = new Set<string>();
    for (const ch of chunks) { const cases = new Set(ch.slice(1).map((r) => String(r[0]))); for (const c of cases) { expect(seen.has(c)).toBe(false); seen.add(c); } }
  });

  it("giới hạn dung lượng mỗi phần dưới ngưỡng gửi lên (tránh 413)", () => {
    const row = ["CA", "Nội", "J18", "01.1", "x".repeat(400), 1, 1000, 1000];
    const rows: unknown[][] = [HEADER, ...Array.from({ length: 20000 }, (_, i) => [`CA${i}`, ...row.slice(1)])];
    for (const ch of chunkRows(rows)) expect(JSON.stringify(ch).length).toBeLessThan(4_000_000);
  });

  it("nối UI ↔ API: giao diện đọc file ở trình duyệt, gửi JSON từng phần; API nhận JSON (không chỉ multipart)", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain("readHisSheets(file)");
    expect(ui).toContain("tagSourceRows(sh.rows, si)"); expect(ui).toContain("chunkRows(pruneUnusedColumns(redactIdentifiers(t)))");
    expect(ui).toContain('"Content-Type": "application/json"');
    expect(ui).toContain("quá lớn so với giới hạn máy chủ"); // lỗi không phải JSON (413/504) vẫn có thông báo đọc được
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain('includes("application/json")');
    expect(api).toContain("MAX_CHUNK_ROWS");
    expect(api).toContain('bhytApiContext("bhyt_review.manage")'); // ranh giới quyền không đổi
  });
});

import { flaggedIssueType, flaggedRuleCode, parseFlaggedLines } from "./bhyt-review-engine";
import { redactIdentifiers, trimTrailingEmptyCols } from "./bhyt-file-read";
describe("file BHXH nêu sai sót (giải trình)", () => {
  // Cấu trúc đúng như file thật: ghi chú phía trên, tiêu đề ở dòng 4, cột dẫn đầu lạ, mã dịch vụ XML3 để trống, họ tên/số thẻ có mặt.
  const rows: unknown[][] = [
    ["màu vàng trừ bv xem gt, màu đỏ sai dữ liệu, đẩy lại"], [], [],
    ["sum(SO_LUONG)", "XML1_ID", "MA_LK", "HO_TEN", "MA_THE", "NGAY_SINH", "MA_CP", "TEN_CP", "SO_LUONG", "DON_GIA", "THANH_TIEN", "NGAY_YL", "MA_KHOA"],
    ["1", "10", "CA001", "NGUYEN VAN A", "GD123", "1980-01-01", "01.0175.0196", "Thận nhân tạo thường quy", "1", "588500", "588500", "2026-03-02 14:29:00", "K02"],
    ["12", "11", "CA001", "NGUYEN VAN A", "GD123", "1980-01-01", "02.0209.0194", "HDF-Online", "1", "1570000", "1570000", "2026-03-02 15:00:00", "K02"],
    ["", "", "", "", "", "", "", "", "", "", "", "", ""],
  ];
  it("đọc đúng dòng, giữ ghi chú, ngày về YYYY-MM-DD", () => {
    const r = parseFlaggedLines(rows);
    expect(r.lines).toHaveLength(2);
    expect(r.note).toContain("màu vàng");
    expect(r.lines[0]).toMatchObject({ case_ref: "CA001", item_code: "01.0175.0196", amount: 588500, order_date: "2026-03-02" });
  });
  it("thiếu cột mã dịch vụ vẫn nhận (dùng tên dịch vụ); thiếu mã ca thì báo", () => {
    const noCode = [["MA_LK", "TEN_CP", "SO_LUONG"], ["CA9", "Cắt u lành phần mềm", "1"]];
    expect(parseFlaggedLines(noCode).lines[0].item_code).toBe("Cắt u lành phần mềm");
    expect(parseFlaggedLines([["TEN_CP"], ["x"]]).missing.length).toBe(1);
  });
  it("mã quy tắc theo tên sheet ổn định; loại sai sót gợi ý", () => {
    expect(flaggedRuleCode("tê mê")).toBe("BHXH_TE_ME");
    expect(flaggedRuleCode("tê mê")).toBe(flaggedRuleCode("Tê  mê"));
    expect(flaggedIssueType("tê mê")).toBe("THIEU_HO_SO");
    expect(flaggedIssueType("chuyển giá")).toBe("SAI_MA_DICH_VU");
    expect(flaggedIssueType("vượt công suất chạy thận")).toBe("CAN_LAM_SANG_LAP");
    expect(flaggedIssueType("công khám")).toBe("KHAC");
  });
  it("xóa cột định danh người bệnh trước khi gửi, giữ cột nghiệp vụ", () => {
    const out = redactIdentifiers(rows);
    const h = rows[3] as string[];
    for (const col of ["HO_TEN", "MA_THE"]) expect((out[4] as unknown[])[h.indexOf(col)]).toBe("");
    expect((out[4] as unknown[])[h.indexOf("MA_CP")]).toBe("01.0175.0196");
    expect(JSON.stringify(out)).not.toContain("NGUYEN VAN A");
  });
  it("cắt cột trống ở cuối (sheet khai báo hàng nghìn cột)", () => {
    const wide = [["A", "B", ...Array(16000).fill(null)], ["1", "2", ...Array(16000).fill(null)]];
    expect(trimTrailingEmptyCols(wide)[0]).toHaveLength(2);
  });
  it("nối UI ↔ API: một ô chọn file, rà soát mọi sheet dòng HIS; API vẫn giữ nhánh importFlagged", () => {
    const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
    expect(ui).toContain("readHisSheets(file)"); expect(ui).toContain("redactIdentifiers("); expect(ui).toContain("planLineSheets(");
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain('param("kind")'); expect(api).toContain("importFlagged(");
  });
});

describe("nhập HIS – toàn vẹn ca khi chia lô", () => {
  it("không tách ca xen kẽ kể cả khi thiếu MA_BN ở một số dòng", () => {
    const rows = [["Mã ca", "Mã BN", "Mã dịch vụ", "Khoa"],
      ["A", "P", "1", "Nội"], ["B", "P", "2", "Nội"], ["C", "P", "3", "Nội"],
      ["D", "P", "4", "Nội"], ["A", "", "5", "Nội"]];
    const parts = chunkRows(rows, { maxRows: 1 });
    expect(parts.length).toBeGreaterThan(1);
    const a = parts.filter(part => part.slice(1).some(r => r[0] === "A"));
    expect(a).toHaveLength(1);
    expect(a[0].filter(r => r[0] === "A").map(r => r[2])).toEqual(["1", "5"]);
  });

  it("tính cả byte UTF-8 của tiêu đề và nội dung", () => {
    const a = ["A", "Nội", "J18", "DV", "ế".repeat(120), 1, 1, 1];
    const b = ["B", ...a.slice(1)];
    const maxBytes = enc(JSON.stringify([HEADER, a])).byteLength;
    expect(chunkRows([HEADER, a, b], { maxBytes })).toEqual([[HEADER, a], [HEADER, b]]);
  });

  it.each([10000, 50000, 100000])("CSV %i dòng xen kẽ qua bộ đọc, chia lô và parser", (n) => {
    const start = Date.now();
    const csv = [HEADER.join(";"), ...Array.from({ length: n }, (_, i) =>
      "CA" + (i % (n / 2)) + ";Nội;J18;DV;Dịch vụ;1;1000;1000")].join("\n");
    const parts = chunkRows(pruneUnusedColumns(redactIdentifiers(tagSourceRows(readCsvRows(enc(csv)), 0))));
    const cases = new Set<string>();
    const ids = new Set<string>();
    let total = 0;
    for (const part of parts) {
      const parsed = parseReviewLines(part);
      expect(parsed.missing).toEqual([]);
      expect(parsed.skipped).toBe(0);
      const local = new Set<string>();
      for (const line of parsed.lines) {
        if (cases.has(line.case_ref)) throw new Error("Tách ca " + line.case_ref);
        local.add(line.case_ref);
        if (!line.line_id?.startsWith("R0.")) throw new Error("Thiếu định danh dòng gốc");
        ids.add(line.line_id);
        total += line.amount ?? 0;
      }
      for (const ref of local) cases.add(ref);
    }
    expect(cases.size).toBe(n / 2);
    expect(ids.size).toBe(n);
    expect(total).toBe(n * 1000);
    console.log("[HIS CSV]", n, "rows", parts.length, "parts", Date.now() - start, "ms");
  }, 120000);
});

describe("ngưỡng gửi JSON của API nhập BHYT", () => {
  const header = [...HEADER, "Mã BN"];
  it("một người có nhiều lượt không tạo lô trên 6000 dòng", () => {
    const rows = Array.from({ length: 6001 }, (_, i) => ["C" + i, "Nội", "J18", "DV", "DV", 1, 1, 1, "P"]);
    const parts = chunkRows([header, ...rows]);
    expect(parts.map(part => part.length - 1)).toEqual([6000, 1]);
  });
  it("báo trước khi gửi nếu một ca riêng lẻ vượt ngưỡng", () => {
    const row = ["C", "Nội", "J18", "DV", "DV", 1, 1, 1, "P"];
    expect(() => chunkRows([header, ...Array(6001).fill(row)])).toThrow(/Một ca vượt giới hạn/);
  });
});

describe("nhập HIS — lượt rà soát liên hồ sơ không vượt ngưỡng API", () => {
  it("6001 dòng nhân sự nhỏ hơn giới hạn byte vẫn chia thành nhiều request", () => {
    const head = ["MA_LK", "MA_CP", "MA_NGUOI_THUC_HIEN", "NGAY_YL"];
    const rows = Array.from({ length: 6001 }, (_, i) => ["C" + i, "DV", "BS" + i, "202612170800"]);
    const { requests, skipped } = buildCrossRequests(chunkRows([head, ...rows]));
    expect(skipped).toEqual([]);
    expect(requests.map(it => it.rows.length - 1)).toEqual([6000, 1]);
    expect(requests.flatMap(it => it.rows.slice(1)).map(r => r[0]).sort()).toEqual(rows.map(r => r[0]).sort());
  });

  it("cùng nhân sự chia theo ngày và giữ ngày trước làm ngữ cảnh", () => {
    const rows = [["20261201", "a"], ["20261202", "b"], ["20261203", "c"], ["20261204", "d"]];
    expect(splitStaffByDay(rows, 0, 1000, 3)).toEqual([rows.slice(0, 3), rows.slice(2)]);
    expect(splitStaffByDay(rows, 0, 1000, 1)).toBeNull();
  });

  it("6001 dòng thuộc các nhóm tương tác độc lập không tạo request vượt ngưỡng", () => {
    const head = ["MA_LK", "MA_CP", "MA_BN", "__SRC_ROW"];
    const rows = Array.from({ length: 6001 }, (_, i) => ["C" + i, "DV", "BN" + i, String(i + 1)]);
    const index = rows.map(r => ({ r: r[3], p: r[2] }));
    const { requests, skipped } = buildPartitionRequests(chunkRows([head, ...rows]), index);
    expect(skipped).toEqual([]);
    expect(requests.map(it => it.rows.length - 1)).toEqual([6000, 1]);
    expect(requests.flatMap(it => it.rows.slice(1)).map(r => r[3]).sort()).toEqual(rows.map(r => r[3]).sort());
  });
});
