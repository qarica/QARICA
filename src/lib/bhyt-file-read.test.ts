import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chunkRows, decodeText, detectDelimiter, pickLinesSheet, readCsvRows } from "./bhyt-file-read";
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
    expect(ui).toContain("readHisFile(file)");
    expect(ui).toContain("chunkRows(rows)");
    expect(ui).toContain('"Content-Type": "application/json"');
    expect(ui).toContain("Máy chủ báo lỗi"); // lỗi không phải JSON (413/504) vẫn có thông báo đọc được
    const api = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(api).toContain('includes("application/json")');
    expect(api).toContain("MAX_CHUNK_ROWS");
    expect(api).toContain('bhytApiContext("bhyt_review.manage")'); // ranh giới quyền không đổi
  });
});
