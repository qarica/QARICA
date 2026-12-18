import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import writeXlsxFile from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";
const sheetOf = async (buf: Uint8Array, name: string) => ((await readXlsxFile(Buffer.from(buf))) as unknown as { sheet: string; data: unknown[][] }[]).find((x) => x.sheet === name)!.data;
import { appendColumnToSheetXml, appendExplainColumn, checkAgainstFile, colIndex, colLetters, explainLines, ERRORS_COLUMN_TITLE, REFUND_COLUMN_TITLE, refundFileLines, sheetRowOfLineId } from "./bhyt-explain-file";

async function workbook(): Promise<Uint8Array> {
  const cell = (value: string | number) => ({ value });
  const s1 = [
    [cell("BHXH nêu: chỉ định không phù hợp")],
    [cell("STT"), cell("MA_LK"), cell("MA_DICH_VU"), cell("THANH_TIEN")],
    [cell(1), cell("LK001"), cell("18.0001"), cell(150000)],
    [cell(2), cell("LK002"), cell("18.0002"), cell(80000)],
    [cell(3), cell("LK003"), cell("18.0003"), cell(50000)],
  ];
  const s2 = [[cell("MA_LK"), cell("MA_THUOC")], [cell("LK009"), cell("40.1")]];
  const buf = await (writeXlsxFile as any)([{ data: s1, sheet: "Chỉ định" }, { data: s2, sheet: "Thuốc" }]).toBuffer();
  return new Uint8Array(buf);
}

describe("vị trí dòng từ line_id", () => {
  it("đọc sheet và số dòng Excel", () => {
    expect(sheetRowOfLineId("R1.27-abc")).toEqual({ sheet: 1, row: 27 });
    expect(sheetRowOfLineId("R12-abc")).toEqual({ sheet: 0, row: 12 });
    expect(sheetRowOfLineId("LK1|X|2026-01-01#1")).toBeNull();
    expect(colLetters(1)).toBe("A"); expect(colLetters(27)).toBe("AA"); expect(colIndex("AB")).toBe(28);
  });
  it("gom nhiều phát hiện của một dòng thành một nội dung, bỏ trùng", () => {
    const { lines, unmapped } = explainLines([
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: "Có chỉ định của BS" },
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: "Đã bổ sung phiếu" },
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: "Có chỉ định của BS" },
      { line_id: "R0.5-b", case_ref: "LK003", item_code: "18.0003", resolution_note: null },
      { line_id: null, case_ref: "LK004", item_code: "X", resolution_note: "x" },
    ]);
    expect(unmapped).toBe(1);
    expect(lines).toEqual([
      { sheet: 0, row: 3, case_ref: "LK001", item_code: "18.0001", findings: 3, text: "1) Có chỉ định của BS; 2) Đã bổ sung phiếu" },
      { sheet: 0, row: 5, case_ref: "LK003", item_code: "18.0003", findings: 1, text: "" },
    ]);
  });
});

describe("thêm cột giải trình vào file BHXH", () => {
  it("giữ nguyên mọi ô cũ, chỉ thêm một cột cuối ở đúng dòng", async () => {
    const src = await workbook();
    const before = await sheetOf(src, "Chỉ định");
    const { lines } = explainLines([
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: "Có chỉ định & phiếu <kèm>" },
      { line_id: "R0.5-b", case_ref: "LK003", item_code: "18.0003", resolution_note: "Đã điều chỉnh" },
    ]);
    expect(checkAgainstFile(lines, [before]).mismatched).toEqual([]);
    const out = appendExplainColumn(src, [{ name: "Chỉ định", header: 2, notes: new Map(lines.map((l) => [l.row, l.text])) }]);
    const after = await sheetOf(out, "Chỉ định");
    expect(after.length).toBe(before.length);
    after.forEach((r, i) => expect(r.slice(0, 4)).toEqual(before[i].slice(0, 4)));
    expect(after.map((r) => r[4] ?? null)).toEqual([null, "Nội dung giải trình", "Có chỉ định & phiếu <kèm>", null, "Đã điều chỉnh"]);
    // Sheet khác và các phần khác của gói không đổi nội dung.
    const a = unzipSync(src), b = unzipSync(out);
    expect(Object.keys(b)).toEqual(Object.keys(a));
    for (const k of Object.keys(a)) if (k !== "xl/worksheets/sheet1.xml") expect(strFromU8(b[k])).toBe(strFromU8(a[k]));
    const other = await sheetOf(out, "Thuốc");
    expect(other).toEqual(await sheetOf(src, "Thuốc"));
  });

  it("phát hiện file không khớp lô (dòng đã đổi chỗ)", () => {
    const { lines } = explainLines([{ line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: "x" }]);
    const sheet = [["t"], ["STT", "MA_LK"], [1, "LK999"]];
    expect(checkAgainstFile(lines, [sheet]).mismatched.length).toBe(1);
  });

  it("sheet dùng tiền tố tên miền, có dòng chưa có thẻ, cột đã khai báo độ rộng", () => {
    const xml = `<?xml version="1.0"?><x:worksheet xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><x:dimension ref="A1:B3"/><x:cols><x:col min="1" max="2" width="12"/></x:cols><x:sheetData><x:row r="1" spans="1:2"><x:c r="A1" s="3" t="s"><x:v>0</x:v></x:c><x:c r="B1" s="4" t="s"><x:v>1</x:v></x:c></x:row><x:row r="3"><x:c r="A3"><x:v>5</x:v></x:c></x:row></x:sheetData></x:worksheet>`;
    const out = appendColumnToSheetXml(xml, 1, new Map([[2, "Dòng hai"], [3, "Dòng ba"]]));
    expect(out).toContain(`<x:dimension ref="A1:C3"/>`);
    expect(out).toContain(`<x:col min="3" max="3" width="60" customWidth="1"/></x:cols>`);
    expect(out).toContain(`<x:row r="1"><x:c r="A1" s="3" t="s"><x:v>0</x:v></x:c><x:c r="B1" s="4" t="s"><x:v>1</x:v></x:c><x:c r="C1" s="4" t="inlineStr"><x:is><x:t xml:space="preserve">Nội dung giải trình</x:t></x:is></x:c></x:row>`);
    expect(out).toContain(`<x:row r="2"><x:c r="C2" t="inlineStr"><x:is><x:t xml:space="preserve">Dòng hai</x:t></x:is></x:c></x:row><x:row r="3">`);
    expect(out).toContain(`<x:c r="C3" t="inlineStr"><x:is><x:t xml:space="preserve">Dòng ba</x:t></x:is></x:c></x:row>`);
  });

  it("không chồng lên khai báo cột phủ tới cột mới", () => {
    const xml = `<worksheet xmlns="m"><cols><col min="1" max="16384" width="9"/></cols><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>`;
    const out = appendColumnToSheetXml(xml, 1, new Map());
    expect(out).toContain(`<cols><col min="1" max="16384" width="9"/></cols>`);
    expect(out).toContain(`<c r="B1" t="inlineStr">`);
  });
});

describe("file gốc kèm lỗi và xuất toán", () => {
  const title = (f: { rule_code?: string | null }) => ({ R1: "Chỉ định không phù hợp ICD", R2: "Trùng dịch vụ trong ngày" } as Record<string, string>)[f.rule_code ?? ""] ?? "";
  it("gom lỗi theo dòng, đánh số khi nhiều lỗi, lấy lựa chọn của dòng", () => {
    const { lines, unmapped } = refundFileLines([
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: null, rule_code: "R1", refund_decision: "AGREE" },
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: null, rule_code: "R2", refund_decision: "AGREE" },
      { line_id: "R0.5-b", case_ref: "LK003", item_code: "18.0003", resolution_note: null, rule_code: "R1", refund_decision: null },
      { line_id: "R0.4-c", case_ref: "LK002", item_code: "18.0002", resolution_note: null, rule_code: "R2", refund_decision: "DISAGREE" },
      { line_id: null, case_ref: "LK009", item_code: null, resolution_note: null, rule_code: "R1", refund_decision: "AGREE" },
    ], title);
    expect(unmapped).toBe(1);
    expect(lines.map((l) => [l.row, l.text, l.decision])).toEqual([
      [3, "1) Chỉ định không phù hợp ICD; 2) Trùng dịch vụ trong ngày", "Đồng ý xuất toán"],
      [4, "Trùng dịch vụ trong ngày", "Không đồng ý xuất toán"],
      [5, "Chỉ định không phù hợp ICD", ""],
    ]);
  });
  it("lựa chọn lệch nhau trong một dòng (dữ liệu cũ) thì để trống", () => {
    const { lines } = refundFileLines([
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: null, rule_code: "R1", refund_decision: "AGREE" },
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: null, rule_code: "R2", refund_decision: null },
    ], title);
    expect(lines[0].decision).toBe("");
  });
  it("thêm đúng 2 cột cuối bảng, giữ nguyên mọi ô và thứ tự dòng", async () => {
    const src = await workbook();
    const before = await sheetOf(src, "Chỉ định");
    const { lines } = refundFileLines([
      { line_id: "R0.3-a", case_ref: "LK001", item_code: "18.0001", resolution_note: null, rule_code: "R1", refund_decision: "AGREE" },
      { line_id: "R0.5-b", case_ref: "LK003", item_code: "18.0003", resolution_note: null, rule_code: "R2", refund_decision: "DISAGREE" },
    ], title);
    const { matched } = checkAgainstFile(lines, [before]);
    expect(matched.map((l) => l.decision)).toEqual(["Đồng ý xuất toán", "Không đồng ý xuất toán"]);
    let out = appendExplainColumn(src, [{ name: "Chỉ định", header: 2, notes: new Map(matched.map((l) => [l.row, l.text])) }], ERRORS_COLUMN_TITLE);
    out = appendExplainColumn(out, [{ name: "Chỉ định", header: 2, notes: new Map(matched.map((l) => [l.row, l.decision])) }], REFUND_COLUMN_TITLE);
    const after = await sheetOf(out, "Chỉ định");
    expect(after.length).toBe(before.length);
    after.forEach((r, i) => expect(r.slice(0, 4)).toEqual(before[i].slice(0, 4)));
    expect(after.map((r) => [r[4] ?? null, r[5] ?? null])).toEqual([
      [null, null],
      ["Lỗi QARICA bắt", "Xuất toán"],
      ["Chỉ định không phù hợp ICD", "Đồng ý xuất toán"],
      [null, null],
      ["Trùng dịch vụ trong ngày", "Không đồng ý xuất toán"],
    ]);
    expect(await sheetOf(out, "Thuốc")).toEqual(await sheetOf(src, "Thuốc"));
  });
});
