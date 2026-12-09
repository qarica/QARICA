import { describe, expect, it } from "vitest";
import { parseGroupDeptMap, splitGroupLabel } from "./technique-group-map";

const groups = ["01.HỒI SỨC CẤP CỨU VÀ CHỐNG ĐỘC", "02. NỘI KHOA", "08. Y HỌC CỔ TRUYỀN", "09. GÂY MÊ HỒI SỨC"];
const depts = [{ id: "d1", name: "Khoa Nội tổng hợp", code: "K03" }, { id: "d2", name: "Khoa Hồi sức tích cực", code: "K48" }, { id: "d3", name: "Khoa Y học cổ truyền", code: "K16" }, { id: "d4", name: "Khoa Cấp cứu", code: "K01" }];
const header = ["Chương", "Khoa"];

describe("bảng chương → khoa", () => {
  it("tách số chương (số thường, La Mã) và tên", () => {
    expect(splitGroupLabel("02. NỘI KHOA")).toEqual({ num: 2, name: "noi khoa" });
    expect(splitGroupLabel("Chương II. Nội khoa").num).toBe(2);
    expect(splitGroupLabel("Y học cổ truyền").num).toBeNull();
  });
  it("khớp theo tên, số chương và mã khoa; nhiều khoa trong một ô; chương dòng trống kế thừa dòng trên", () => {
    const r = parseGroupDeptMap([{ name: "S", rows: [["ghi chú"], header, ["Nội khoa", "K03"], ["Chương I", "Khoa Hồi sức tích cực; Khoa Cấp cứu"], ["", "K48"], ["8", "Khoa Y học cổ truyền"]] }], groups, depts);
    const by = Object.fromEntries(r.pairs.map((p) => [p.group_name, [...p.department_ids].sort()]));
    expect(by["02. NỘI KHOA"]).toEqual(["d1"]);
    expect(by["01.HỒI SỨC CẤP CỨU VÀ CHỐNG ĐỘC"]).toEqual(["d2", "d4"]);
    expect(by["08. Y HỌC CỔ TRUYỀN"]).toEqual(["d3"]);
    expect(r.unmatched_groups).toEqual([]);
  });
  it("báo chương/khoa không khớp thay vì đoán", () => {
    const r = parseGroupDeptMap([{ name: "S", rows: [header, ["Chương lạ hoắc", "K03"], ["Nội khoa", "Khoa không có"]] }], groups, depts);
    expect(r.unmatched_groups).toEqual(["Chương lạ hoắc"]); expect(r.unmatched_departments).toEqual(["Khoa không có"]); expect(r.pairs).toEqual([]);
  });
});
