import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chapterOf, chapterShortLabel, scoreOptions, setBySlug, standardsOfSet, summarizeSet, type SetItem } from "./set-workspace";

const item = (p: Partial<SetItem>): SetItem => ({
  id: p.code ?? "x", code: "x", name: "", standardCode: "", standardName: "", chapter: "", level: null, applicable: true, leveled: "",
  score: null, maxScore: null, bonus: false, comment: "", status: "NOT_STARTED", dept: "", method: "", evidenceHint: "", ...p,
});

describe("màn chấm chung các bộ tiêu chí (anh: các bộ còn lại cũng hướng này, 25/12)", () => {
  it("Bộ 2.0: mức tiêu chí theo bậc thang; lỗi Mức 1 kéo về Mức 1", () => {
    const rows = [
      item({ id: "a", code: "A1.1.M1.01", standardCode: "A1.1", level: 1, leveled: "PASS" }),
      item({ id: "b", code: "A1.1.M2.01", standardCode: "A1.1", level: 2, leveled: "PASS" }),
      item({ id: "c", code: "A1.1.M3.01", standardCode: "A1.1", level: 3, leveled: "FAIL" }),
      item({ id: "d", code: "A1.2.M1.01", standardCode: "A1.2", level: 1, leveled: "FAIL" }),
      item({ id: "e", code: "A1.2.M2.01", standardCode: "A1.2", level: 2, leveled: "PASS" }),
    ];
    const s = standardsOfSet(rows, "LADDER");
    expect(s.map((x) => [x.code, x.level])).toEqual([["A1.1", 2], ["A1.2", 1]]);
    expect(summarizeSet(s, "LADDER").avgLevel).toBe(1.5);
    expect(s[0].chapter).toBe("Phần A. Hướng đến người bệnh");
  });
  it("83 TC chấm mức theo tiêu chí; 48 TC chấm điểm, điểm thưởng tách riêng", () => {
    const tc83 = standardsOfSet([item({ id: "1", code: "A1.1", standardCode: "A1.1", score: 4 }), item({ id: "2", code: "A1.2", standardCode: "A1.2", score: 2 }), item({ id: "3", code: "A1.3", standardCode: "A1.3" })], "SCORE");
    expect(summarizeSet(tc83, "SCORE").avgScore).toBe(3);
    const tc48 = standardsOfSet([
      item({ id: "a", code: "A1", standardCode: "A1", chapter: "Nhóm A", score: 2, maxScore: 2 }),
      item({ id: "b", code: "B1", standardCode: "B1", chapter: "Nhóm B", score: 1, maxScore: 3 }),
      item({ id: "c", code: "C1", standardCode: "C1", chapter: "Điểm thưởng (nhóm C)", score: 4, maxScore: 5, bonus: true }),
    ], "SCORE");
    const s48 = summarizeSet(tc48, "SCORE");
    expect([s48.points, s48.maxPoints, s48.bonusPoints]).toEqual([3, 5, 4]);
    expect(chapterOf(item({ code: "A1", standardCode: "A1", chapter: "Nhóm A" }))).toBe("Nhóm A");
    expect(chapterShortLabel("Nhóm A")).toBe("Nhóm A");
    expect(chapterShortLabel("A. KIỂM SOÁT HÀNH CHÍNH")).toBe("A. kiểm soát hành chính");
    expect(chapterShortLabel("Phần A. Hướng đến người bệnh")).toBe("A. Hướng đến người bệnh");
    expect(scoreOptions(setBySlug("48tc")!, 3)).toEqual([0, 1, 2, 3]);
    expect(scoreOptions(setBySlug("83tc")!, null)).toEqual([1, 2, 3, 4, 5]);
  });
  it("KSNK: Đạt / Không đạt, có K.Đạt thì trạng thái Có K.Đạt", () => {
    const s = standardsOfSet([item({ id: "a", code: "A1.1", standardCode: "A1", leveled: "PASS" }), item({ id: "b", code: "A1.2", standardCode: "A1", leveled: "FAIL" })], "PASS_FAIL");
    expect(s[0].status).toBe("HAS_FAIL");
    expect(summarizeSet(s, "PASS_FAIL").passRate).toBe(0.5);
  });
  it("nút bộ mở màn chấm chung; kỳ bộ khác không còn chuyển về Hồ sơ kỳ cũ", () => {
    expect(readFileSync("src/lib/tccs-workspace-data.ts", "utf8")).toContain("`/tccs/bo/${slug}`");
    const page = readFileSync("src/app/(app)/tccs/workspace-page.tsx", "utf8");
    expect(page).toContain("const other = await loadSetRound(user, round.id);");
    expect(readFileSync("src/components/tccs/set-workspace.tsx", "utf8")).toContain("/api/assessments/${round.id}/criteria");
  });
});

import { packTccsItems, unpackTccsItems, withDetail, summarize } from "./tccs-workspace";
import { loadOtherSetLinks } from "./tccs-workspace-data";
import { cleanDetailKeys, resolveDetailKeys } from "./tccs-details";
describe("trang đánh giá tải nhẹ (anh: load chậm, 25/12)", () => {
  const it0 = (code: string, std: string) => ({ id: code, code, name: "n", standardCode: std, standardName: "Tên " + std, part: "PHẦN A", chapter: "CHƯƠNG 1", level: 1, applicable: true, leveled: "", status: "NOT_STARTED", sampleTotal: null, samplePass: null, riskFreq: "", riskConseq: "", riskLevel: "", comment: "", method: "m", evidenceHint: "h", dept: "", deptId: "", naReason: "", supportIds: [], capaId: "", capaCode: "" }) as any;
  it("gói bỏ chữ lặp lại và gợi ý, mở gói ghép lại đúng tên tiêu chuẩn/phần/chương", () => {
    const { items, meta } = packTccsItems([it0("1.1.1-01", "1.1.1"), it0("1.1.1-02", "1.1.1"), it0("1.1.2-01", "1.1.2")]);
    expect(Object.keys(meta)).toEqual(["1.1.1", "1.1.2"]);
    expect(items.every((r) => Array.isArray(r) && !r.includes("Tên 1.1.1") && !r.includes("m") && !r.includes("h"))).toBe(true);
    const back = unpackTccsItems(items, meta);
    expect(back[1].code).toBe("1.1.1-02"); expect(back[0].level).toBe(1); expect(back[0].supportIds).toEqual([]);
    expect(back[2].standardName).toBe("Tên 1.1.2"); expect(back[0].chapter).toBe("CHƯƠNG 1");
  });
  it("trang chỉ gửi số tổng: không kèm tên, ghi chú, mã CSDL; khoa theo số thứ tự; vẫn đếm được ghi chú", () => {
    const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const a = { ...it0("1.1.1-01", "1.1.1"), id: U(1), name: "Tên tiêu chí bí", comment: "Ghi chú dài", dept: "Khoa Khám", deptId: U(90), supportIds: [U(91), U(90)], leveled: "FAIL", riskFreq: "POSSIBLE" };
    const b = { ...it0("1.1.1-02", "1.1.1"), id: U(2), dept: "Khoa Khám", deptId: U(90), applicable: false, naReason: "Không có khoa" };
    const { items, meta, depts } = packTccsItems([a, b]);
    const raw = JSON.stringify(items);
    for (const bad of ["Tên tiêu chí bí", "Ghi chú dài", "Khoa Khám", U(1), U(2), U(90), U(91)]) expect(raw).not.toContain(bad);
    expect(depts).toEqual([[U(90), "Khoa Khám"], [U(91), ""]]);
    const back = unpackTccsItems(items, meta, depts);
    expect(back[0]).toMatchObject({ id: "", key: "1.1.1-01", name: "", comment: "", detail: false, hasNote: true, dept: "Khoa Khám", deptId: U(90), supportIds: [U(91), U(90)], leveled: "FAIL", riskFreq: "POSSIBLE", applicable: true });
    expect(back[1]).toMatchObject({ key: "1.1.1-02", applicable: false, naReason: "Không có khoa", hasNote: false, supportIds: [], status: "NOT_STARTED", sampleTotal: null });
    expect(summarize(back).notes).toBe(1);
    // chưa có mã CSDL thì chưa coi là đã tải (không cho lưu); có chi tiết kèm mã CSDL thì ghép đủ
    expect(withDetail(back[0], { id: "", name: "x", comment: "", method: "", evidenceHint: "" })).toBe(back[0]);
    const full = withDetail(back[0], { id: U(1), name: "Tên tiêu chí bí", comment: "Ghi chú dài", method: "m", evidenceHint: "h" });
    expect(full).toMatchObject({ id: U(1), key: "1.1.1-01", name: "Tên tiêu chí bí", comment: "Ghi chú dài", detail: true, hasNote: true });
    expect(summarize([full, back[1]]).notes).toBe(1);
    expect(summarize([{ ...full, comment: "", hasNote: false }]).notes).toBe(0);
    expect(withDetail(back[1], undefined)).toBe(back[1]);
  });
  it("mã tiêu chí trùng trong kỳ thì dòng đó vẫn gửi mã CSDL làm khóa", () => {
    const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const { items, meta, depts } = packTccsItems([{ ...it0("1.1.1-01", "1.1.1"), id: U(1) }, { ...it0("1.1.1-01", "1.1.1"), id: U(2) }, { ...it0("1.1.1-02", "1.1.1"), id: U(3) }]);
    const back = unpackTccsItems(items, meta, depts);
    expect(back.map((i) => i.key)).toEqual([U(1), U(2), "1.1.1-02"]);
    expect(back.map((i) => i.id)).toEqual([U(1), U(2), ""]);
  });
  it("nút 4 bộ khác không cần đọc CSDL, trỏ /tccs/bo/<bộ>", async () => {
    const l = await loadOtherSetLinks();
    expect(l.map((x) => x.href)).toEqual(["/tccs/bo/83tc", "/tccs/bo/bv20", "/tccs/bo/48tc", "/tccs/bo/ksnk-lao"]);
  });
});

describe("màn đánh giá co giãn, không tràn ngang", () => {
  it("cột lưới co được (min-width:0) và một cột khi hẹp", () => {
    const css = readFileSync("src/app/(app)/tccs/tccs.css", "utf8");
    expect(css).toContain(".tw-a .tw-main,.tw-a .tw-body>*,.tw-a .tw-split>*,.tw-a .tw-col>*{min-width:0}");
    expect(css).toContain("@media (max-width:1600px){.tw-a .tw-split{grid-template-columns:minmax(0,1fr)}}");
    expect(css).toContain(".tw-a .tw-tabs{flex-wrap:wrap;overflow-x:visible;row-gap:0}");
  });
});

describe("đối chiếu khóa tiêu chí về đúng kỳ (route chi tiết)", () => {
  const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  it("chỉ nhận tiêu chí trong phạm vi kỳ, không phụ thuộc thứ tự hay phiên bản", () => {
    // cùng mã 1.1.1-01 có ở 2 phiên bản bộ; kỳ chỉ dùng bản U(11). Thứ tự ứng viên đảo ngược vẫn ra đúng.
    const cands = [{ id: U(10), code: "1.1.1-01" }, { id: U(11), code: "1.1.1-01" }, { id: U(12), code: "1.1.1-02" }, { id: U(20), code: "1.1.1-02" }];
    const scope = new Set([U(11), U(12)]);
    for (const list of [cands, [...cands].reverse()]) {
      const r = resolveDetailKeys(["1.1.1-01", "1.1.1-02", "9.9.9-01"], list, scope);
      expect(r.get("1.1.1-01")?.id).toBe(U(11)); expect(r.get("1.1.1-02")?.id).toBe(U(12)); expect(r.has("9.9.9-01")).toBe(false);
    }
  });
  it("mã khớp 2 tiêu chí trong phạm vi thì không đoán; mã CSDL ngoài phạm vi bị bỏ", () => {
    const r = resolveDetailKeys(["1.1.1-01", U(1), U(5)], [{ id: U(1), code: "1.1.1-01" }, { id: U(2), code: "1.1.1-01" }, { id: U(5), code: "x" }], new Set([U(1), U(2)]));
    expect(r.has("1.1.1-01")).toBe(false); expect(r.get(U(1))?.id).toBe(U(1)); expect(r.has(U(5))).toBe(false);
  });
  it("lọc khóa lạ, giới hạn số khóa", () => {
    const k = cleanDetailKeys(["1.1.1-01", U(1), "a,b", "x'); drop", "", null, "1.1.1-01"], 10);
    expect(k.keys).toEqual(["1.1.1-01", U(1)]); expect(k.ids).toEqual([U(1)]); expect(k.codes).toEqual(["1.1.1-01"]);
    expect(cleanDetailKeys(Array.from({ length: 700 }, (_, i) => `1.1.1-${i}`), 600).keys.length).toBe(600);
  });
});
