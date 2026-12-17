import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { anesthesiaOf, describeHisLines, diffHisImport, hisKey, keyCodeForms, pickShownLine, techniqueKey, type HisRecord } from "./technique-his-lines";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const LAST = "2026-12-05T17:02:45Z";
const rec = (o: Partial<HisRecord> & { code: string }): HisRecord => ({ id: o.code, name: null, ref_code: null, price_bhyt: null, price_fee: null, department_name: null, imported_at: "2026-12-05T17:02:00Z", updated_at: "2026-12-05T17:02:00Z", ...o });

describe("Khóa kỹ thuật và mã tương đương", () => {
  it("techniqueKey giống hàm SQL qlcl_technique_key_v1, kể cả mã có đuôi _GT", () => {
    expect(techniqueKey("3.1951")).toBe("03.1951");
    expect(techniqueKey("15.0235.0926")).toBe("15.0235");
    expect(techniqueKey("03.3811.0571_GT")).toBe("03.3811");
    expect(techniqueKey("NSABC-8")).toBe("nsabc-8");
    expect(hisKey({ code: "NSABC-8", ref_code: "15.0235.0928" })).toBe("15.0235");
    expect(hisKey({ code: "15.235", ref_code: " " })).toBe("15.0235");
  });
  it("keyCodeForms sinh mọi cách viết mã PL1 để tìm theo mã HIS", () => {
    expect(keyCodeForms("03.0051").sort()).toEqual(["03.0051", "03.51", "3.0051", "3.51"].sort());
    expect(keyCodeForms("15.1000")).toEqual(["15.1000"]);
  });
  it("anesthesiaOf tách đuôi _GT", () => {
    expect(anesthesiaOf("10.0376.0432_GT")).toEqual({ base: "10.0376.0432", kind: "GT" });
    expect(anesthesiaOf("10.0376.0432")).toEqual({ base: "10.0376.0432", kind: "GM" });
    expect(anesthesiaOf(null)).toEqual({ base: null, kind: null });
  });
});

describe("Mọi dòng HIS của một kỹ thuật", () => {
  const ctx = { nqPrice: new Map([["10.0376.0432", 5530400], ["03.3811.0571", 3226900]]), gtTwin: new Set(["10.0376.0432"]), noGt: new Set(["03.3811.0571"]), lastImportAt: LAST, keptCodes: new Set<string>() };

  it("dòng đang hiện ở danh sách là dòng giá BHYT cao nhất, dòng gây tê vẫn được liệt kê", () => {
    const lines = [rec({ code: "2016072020", ref_code: "10.0376.0432_GT", price_bhyt: 4228900, price_fee: 10000000 }), rec({ code: "27669012", ref_code: "10.0376.0432", price_bhyt: 5530400, price_fee: 20000000 })];
    expect(pickShownLine(lines)?.code).toBe("27669012");
    const v = describeHisLines(lines, ctx);
    expect(v).toHaveLength(2);
    expect(v[0]).toMatchObject({ code: "27669012", shown_in_list: true, anesthesia: "GM", flags: [] });
    expect(v[1]).toMatchObject({ code: "2016072020", anesthesia: "GT", nq_price: 5530400, flags: [] });
  });

  it("báo dòng _GT thuộc danh mục không có giá gây tê, lệch giá gây mê, thiếu giá viện phí", () => {
    const v = describeHisLines([
      rec({ code: "A", ref_code: "03.3811.0571_GT", price_bhyt: 2493700, price_fee: 5000000 }),
      rec({ code: "B", ref_code: "10.0376.0432", price_bhyt: 5000000 }),
    ], ctx);
    expect(v.find((x) => x.code === "A")!.flags).toContain("Mã thuộc danh mục không có giá gây tê");
    const b = v.find((x) => x.code === "B")!;
    expect(b.flags).toContain("Lệch giá gây mê theo NQ");
    expect(b.flags).toContain("Thiếu giá viện phí");
  });

  it("đánh dấu dòng chỉ có trên QARICA và dòng đã sửa sau lần nhập HIS gần nhất", () => {
    const v = describeHisLines([
      rec({ code: "15.0235.0926", ref_code: "15.0235.0926", price_bhyt: 774400, imported_at: "2026-12-17T05:35:00Z", updated_at: "2026-12-17T05:35:00Z" }),
      rec({ code: "NSABC-8", ref_code: "15.0235.0928", price_bhyt: 350500, price_fee: 1200000, updated_at: "2026-12-17T05:35:00Z" }),
      rec({ code: "X", ref_code: "15.0235.0928", price_bhyt: 350500, price_fee: 1 }),
    ], { ...ctx, nqPrice: new Map() });
    expect(v.find((x) => x.code === "15.0235.0926")).toMatchObject({ qarica_only: true, edited_on_qarica: true });
    expect(v.find((x) => x.code === "NSABC-8")).toMatchObject({ qarica_only: false, edited_on_qarica: true });
    expect(v.find((x) => x.code === "X")).toMatchObject({ qarica_only: false, edited_on_qarica: false });
  });

  it("báo cùng một mã gây mê mà có nhiều giá BHYT", () => {
    const v = describeHisLines([rec({ code: "A", ref_code: "10.0376.0432", price_bhyt: 5530400, price_fee: 1 }), rec({ code: "B", ref_code: "10.0376.0432", price_bhyt: 5000000, price_fee: 1 })], ctx);
    expect(v.every((x) => x.flags.includes("Cùng mã gây mê nhưng có nhiều giá BHYT"))).toBe(true);
  });
});

describe("Xem trước khi nhập lại file HIS", () => {
  const existing = [
    rec({ code: "50.03.3811", name: "Cắt lọc da", ref_code: "03.3811.0571", price_bhyt: 3226900, price_fee: 5000000, updated_at: "2026-12-17T05:38:00Z" }),
    rec({ code: "27669012", name: "Mổ", ref_code: "10.0376.0432", price_bhyt: 5530400, price_fee: 20000000 }),
    rec({ code: "15.0235.0926", ref_code: "15.0235.0926", price_bhyt: 774400, imported_at: "2026-12-17T05:35:00Z", updated_at: "2026-12-17T05:35:00Z" }),
  ];
  const ctx = { lastImportAt: LAST, keptCodes: new Set<string>(), inScope: (k: string) => k !== "99.0001" };

  it("liệt kê dòng sẽ đổi (dòng đã sửa trên QARICA lên đầu), ô trống không tính là đổi, dòng mới và dòng không có trong file", () => {
    const d = diffHisImport(existing, [
      { code: "27669012", name: "Mổ", ref_code: "10.0376.0432", price_bhyt: 5530400, price_fee: 25000000 },
      { code: "50.03.3811", name: "Cắt lọc da", ref_code: "03.3811.0571_GT", price_bhyt: 2493700, price_fee: null },
      { code: "NEW1", ref_code: "10.0376.0432", price_bhyt: 1 },
      { code: "NEW2", ref_code: "99.0001.0001", price_bhyt: 1 },
    ], ctx);
    expect(d.changedCount).toBe(2);
    expect(d.changed[0]).toMatchObject({ code: "50.03.3811", edited_on_qarica: true });
    expect(d.changed[0].fields.map((f) => f.field)).toEqual(["ref_code", "price_bhyt"]);
    expect(d.changed[1].fields).toEqual([{ field: "price_fee", old: 20000000, new: 25000000 }]);
    expect(d.editedChangedCount).toBe(1);
    expect(d.editedCodes).toEqual(["50.03.3811"]);
    expect(d.added).toBe(1);
    expect(d.addedOutOfScope).toBe(1);
    expect(d.missingCount).toBe(1);
    expect(d.missing[0]).toMatchObject({ code: "15.0235.0926", qarica_only: true });
    expect(d.editedMissingCodes).toEqual(["15.0235.0926"]);
  });

  it("file giống hệt dữ liệu thì không có dòng nào đổi; mã giữ nguyên ở lần trước vẫn được coi là đã sửa", () => {
    const same = existing.map((r) => ({ code: r.code, name: r.name, ref_code: r.ref_code, price_bhyt: r.price_bhyt, price_fee: r.price_fee }));
    const d = diffHisImport(existing, same, ctx);
    expect(d.changedCount).toBe(0);
    expect(d.unchangedCount).toBe(3);
    const kept = diffHisImport([rec({ code: "K", ref_code: "1.1.1", price_bhyt: 2 })], [{ code: "K", ref_code: "1.1.1", price_bhyt: 3 }], { ...ctx, keptCodes: new Set(["k"]) });
    expect(kept.editedCodes).toEqual(["k"]);
  });
});

describe("Giao diện và API", () => {
  const API = "src/app/api/technique-catalog";
  it("route dòng HIS chỉ đọc, dùng technique_catalog.view; danh sách đối chiếu đếm dòng HIS và tìm theo mã HIS", () => {
    const his = read(`${API}/compare/his-lines/route.ts`);
    expect(his).toContain('techniqueApiContext("technique_catalog.view")');
    expect(his).not.toMatch(/export async function (POST|PATCH|PUT|DELETE)/);
    const rows = read(`${API}/compare/rows/route.ts`);
    expect(rows).toContain("his_lines");
    expect(rows).toContain("keyCodeForms");
  });
  it("nhập HIS: xem trước trả hisDiff, mặc định giữ nguyên dòng đã sửa và ghi mã giữ nguyên vào nhật ký", () => {
    const imp = read(`${API}/sources/import/route.ts`);
    expect(imp).toContain("diffHisImport");
    expect(imp).toContain('String(form?.get("keep_edited") ?? "1") !== "0"');
    expect(imp).toContain("kept_codes");
    const ui = read("src/components/technique-sources-client.tsx");
    expect(ui).toContain("HisDiffPanel");
    expect(ui).toContain("HisLines");
    expect(ui).toContain('fd.set("keep_edited"');
  });
});
