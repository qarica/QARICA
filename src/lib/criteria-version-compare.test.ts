import { describe, expect, it } from "vitest";
import { buildCompareSheet, buildVersionComparison, compareCode, countTags, filterRows, sameTitle, COMPARE_SETS, type CompareLink } from "./criteria-version-compare";

const L = (sourceSet: string, sourceCode: string, targetCode: string, confidence = "Cao"): CompareLink => ({ sourceSet, sourceCode, targetSet: COMPARE_SETS.tccs, targetCode, confidence });

const v83 = [
  { code: "A1.1", title: "Người bệnh được chỉ dẫn rõ ràng, khoa học" },
  { code: "A1.2", title: "Thời gian chờ" },
  { code: "C4.5", title: "Chất thải rắn y tế", ownerDepartmentId: "ksnk" },
  { code: "C10.1", title: "Dinh dưỡng" },
  { code: "C9.1", title: "Dược" },
];
const v20 = [
  { code: "A1.1", title: "Người bệnh được chỉ dẫn rõ ràng, khoa học.", ownerDepartmentId: "khth" },
  { code: "A1.2", title: "Thời gian chờ được rút ngắn", ownerDepartmentId: "kkb" },
  { code: "C10.1", title: "Dinh dưỡng" },
  { code: "C9.1", title: "Dược" },
];
const tccs = [
  { code: "1.1.1", title: "Chỉ dẫn" }, { code: "1.1.2", title: "Chờ" }, { code: "3.2.5", title: "Chất thải" },
  { code: "7.1.4", title: "Môi trường" }, { code: "3.5.1", title: "Dinh dưỡng" }, { code: "8.4.1", title: "Truyền nhiễm", ownerDepartmentId: "khth" },
];
const links = [
  L(COMPARE_SETS.v20, "A1.1", "1.1.1"),
  L(COMPARE_SETS.v20, "A1.2", "1.1.2", "Trung bình"),
  L(COMPARE_SETS.v20, "A1.2", "1.1.1", "Thấp"),
  L(COMPARE_SETS.v83, "C4.5", "3.2.5", "Trung bình"),
  L(COMPARE_SETS.v83, "C4.5", "7.1.4", "Trung bình"),
  L(COMPARE_SETS.v20, "C10.1", "3.5.1"),
  L(COMPARE_SETS.v83, "C10.1", "8.4.1"), // nguồn 83 của mã vẫn còn ở 2.0: bỏ qua
  L(COMPARE_SETS.v20, "X9.9", "1.1.1"), // mã nguồn lạ: không tạo chuỗi
  { sourceSet: COMPARE_SETS.v20, sourceCode: "A1.1", targetSet: "KHAC", targetCode: "1.1.1", confidence: "Cao" },
];
const flags20 = new Map([["C9.1", { updated: 3, pending: 1 }]]);
const rows = buildVersionComparison({ v83, v20, tccs, links, flags20 });
const byKey = new Map(rows.map((r) => [r.key, r]));

describe("buildVersionComparison", () => {
  it("bước 83 → 2.0: giữ nguyên, đổi tên, bỏ", () => {
    expect(byKey.get("c:A1.1")!.step1).toBe("SAME");
    expect(byKey.get("c:A1.2")!.step1).toBe("RENAMED");
    expect(byKey.get("c:C4.5")!.step1).toBe("DROPPED");
    expect(byKey.get("c:C4.5")!.code20).toBeNull();
  });
  it("bước → TCCS: tách, gộp, chưa có, tiêu chí bỏ lấy nguồn bộ 83", () => {
    const a11 = byKey.get("c:A1.1")!;
    expect(a11.step2).toBe("MERGE"); // 1.1.1 có cả A1.1 và A1.2
    expect(a11.targets[0].sharedWith).toEqual(["A1.2"]);
    expect(byKey.get("c:A1.2")!.step2).toBe("SPLIT_MERGE");
    expect(byKey.get("c:C4.5")!.step2).toBe("SPLIT");
    expect(byKey.get("c:C4.5")!.targets.map((t) => t.code)).toEqual(["3.2.5", "7.1.4"]);
    expect(byKey.get("c:C10.1")!.targets.map((t) => t.code)).toEqual(["3.5.1"]);
    expect(byKey.get("c:C9.1")!.step2).toBe("NONE");
  });
  it("tiêu chuẩn TCCS không có nguồn là Mới hoàn toàn, xếp cuối", () => {
    const last = rows[rows.length - 1];
    expect(last.key).toBe("t:8.4.1");
    expect(last.tags).toEqual(["NEW"]);
    expect(last.ownerDepartmentId).toBe("khth");
  });
  it("nhãn: cập nhật 2026 không tính là giữ nguyên; khoa chủ trì lấy theo bộ 2.0 rồi bộ 83", () => {
    expect(byKey.get("c:C9.1")!.tags).toEqual(["UPDATED_2026", "NO_TCCS"]);
    expect(byKey.get("c:A1.1")!.tags).toEqual(["SAME", "MERGE"]);
    expect(byKey.get("c:A1.1")!.ownerDepartmentId).toBe("khth");
    expect(byKey.get("c:C4.5")!.ownerDepartmentId).toBe("ksnk");
    const n = countTags(rows);
    expect(n.NEW).toBe(1);
    expect(n.DROPPED).toBe(1);
    expect(n.SPLIT).toBe(2);
  });
  it("sắp theo mã tự nhiên: C9 trước C10", () => {
    expect(rows.map((r) => r.key).slice(0, 5)).toEqual(["c:A1.1", "c:A1.2", "c:C4.5", "c:C9.1", "c:C10.1"]);
    expect(compareCode("8.4.10", "8.4.9")).toBeGreaterThan(0);
  });
});

describe("lọc và xuất", () => {
  it("lọc theo phần, nhãn, khoa, từ khóa", () => {
    expect(filterRows(rows, { part: "TCCS" }).map((r) => r.key)).toEqual(["t:8.4.1"]);
    expect(filterRows(rows, { tag: "SPLIT" }).length).toBe(2);
    expect(filterRows(rows, { department: "kkb" }).map((r) => r.key)).toEqual(["c:A1.2"]);
    expect(filterRows(rows, { q: "CHẤT THẢI" }).map((r) => r.key)).toEqual(["c:C4.5"]);
  });
  it("so tên bỏ qua hoa thường và dấu chấm cuối, không bỏ dấu tiếng Việt", () => {
    expect(sameTitle("Dược.", " dược ")).toBe(true);
    expect(sameTitle("Dược", "Duoc")).toBe(false);
  });
  it("trang tính có tiêu đề, dòng đầu cột và đủ số dòng", () => {
    const sheet = buildCompareSheet(rows, (id) => (id ? id.toUpperCase() : ""));
    expect(sheet.data.length).toBe(2 + rows.length);
    expect(sheet.data[1].map((c: any) => c.value)).toContain("Tiêu chuẩn TCCS tương ứng");
    const empty = buildCompareSheet([], () => "");
    expect(empty.data.length).toBe(3);
  });
});
