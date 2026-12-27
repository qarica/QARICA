import { describe, expect, it } from "vitest";
import { newerGuidelinesFor, replacedDocsIn } from "./byt-guideline-updates";

describe("hướng dẫn Bộ Y tế 12/2026: nối thư viện văn bản và chuyên đề", () => {
  it("phác đồ nội bộ ban hành trước ngày có hướng dẫn mới → cần rà soát; sau ngày đó, hoặc không phải phác đồ → không", () => {
    const P = (title: string, effective_date: string | null = "2021-08-27", document_type = "CLINICAL_PROTOCOL") => newerGuidelinesFor({ title, document_type, effective_date, created_at: "2021-08-27T00:00:00Z" }).map((u) => u.id);
    expect(P("Phác đồ điều trị bệnh đái tháo đường type 2")).toEqual(["DM2"]);
    expect(P("Phác đồ chẩn đoán và điều trị đái tháo đường thai kỳ")).toEqual(["GDM"]);
    expect(P("Phác đồ chẩn đoán và điều trị Sốt xuất huyết Dengue")).toEqual(["DENGUE"]);
    expect(P("Phác đồ điều trị bệnh sốt xuất huyết Dengue", null)).toEqual(["DENGUE"]);
    expect(P("Phác đồ điều trị đái tháo đường típ 2", "2027-01-05")).toEqual([]);
    expect(P("Quy trình kỹ thuật lọc máu cho người bệnh tiểu đường", "2021-12-15", "CLINICAL_PROCEDURE")).toEqual([]);
    expect(P("Phác đồ điều trị thiếu máu")).toEqual([]);
    expect(P("Phác đồ điều trị ngón tay lò xo bằng y học cổ truyền")).toEqual(["YHCT_TRIGGER"]);
  });
  it("chuyên đề còn ghi QĐ 5481/QĐ-BYT hoặc QĐ 2760/QĐ-BYT → nêu văn bản thay thế; văn bản khác → không", () => {
    expect(replacedDocsIn("QĐ 2482/QĐ-BYT; 17/VBHN-BYT (TT 35/2016); QĐ 5481/QĐ-BYT").map((r) => r.doc)).toEqual([expect.stringContaining("4031"), expect.stringContaining("3365")]);
    expect(replacedDocsIn("Theo Quyết định số 2760/QĐ-BYT ngày 04/7/2023")[0].clause).toBe("Điều 1");
    expect(replacedDocsIn("QĐ 3176/QĐ-BYT; TT 35/2016")).toEqual([]);
  });
});

describe("phác đồ Bộ Y tế hiện hành cho quy tắc và chuyên đề (đối chiếu 27/12/2026)", () => {
  it("chuyên đề còn ghi phác đồ cũ → nêu quyết định thay thế; số hiệu của cơ quan khác hoặc số dài hơn → không", async () => {
    const { replacedDocsIn } = await import("./byt-guideline-updates");
    const docs = (t: string) => replacedDocsIn(t).map((r) => r.doc);
    expect(docs("17/VBHN-BYT Danh mục 2; QĐ 3338/QĐ-BYT; QĐ 320/QĐ-BYT; QĐ 1832/QĐ-BYT; QĐ 5448/QĐ-BYT")).toEqual([expect.stringContaining("1740"), expect.stringContaining("2644")]);
    expect(docs("Theo Quyết định số 3310/QĐ-BYT")).toEqual([expect.stringContaining("1740")]);
    expect(docs("QĐ 2065/QĐ-BYT")).toEqual([expect.stringContaining("2855")]);
    expect(docs("QĐ 3931/QĐ-BYT ngày 21/9/2015")[0]).toContain("2388");
    expect(replacedDocsIn("QĐ 3931/QĐ-BYT")[0].clause).toContain("các bài khác");
    expect(docs("QĐ 33100/QĐ-BYT; QĐ 3310/QĐ-BHXH; QĐ 1832/QĐ-BYT; QĐ 1740/QĐ-BYT")).toEqual([]);
  });
  it("phác đồ chỉ thay thế (không có tên phác đồ nội bộ) không nhắc rà soát thư viện văn bản", async () => {
    const { newerGuidelinesFor } = await import("./byt-guideline-updates");
    expect(newerGuidelinesFor({ title: "Phác đồ điều trị viêm gan vi rút B", document_type: "CLINICAL_PROTOCOL", effective_date: "2020-01-01" })).toEqual([]);
  });
  it("chuyên đề liên quan có dòng phác đồ hiện hành; chuyên đề khác không", async () => {
    const { topicGuidelines } = await import("./byt-guideline-updates");
    expect(topicGuidelines("CLS.09").join(" ")).toMatch(/1740.*2855/);
    expect(topicGuidelines(" cls.10 ")[0]).toContain("2388");
    expect(topicGuidelines("DL.01")).toEqual([]);
    expect(topicGuidelines(null)).toEqual([]);
  });
  it("chuyên đề còn ghi quy trình kỹ thuật cũ → nêu quyết định mới, thay một phần thì nói rõ các quy trình bị bãi bỏ", async () => {
    const { replacedDocsIn } = await import("./byt-guideline-updates");
    const r = (t: string) => replacedDocsIn(t).map((x) => `${x.doc} | ${x.clause}`);
    expect(r("QĐ 361/QĐ-BYT; QĐ 25/QĐ-BYT; Chuyên đề CĐHA")).toEqual([expect.stringMatching(/^QĐ 622\/QĐ-BYT.*2775/)]);
    expect(r("QĐ 3109/QĐ-BYT; QĐ 54/QĐ-BYT")).toEqual([expect.stringMatching(/^QĐ 3553.*Điều 4$/)]);
    expect(r("QĐ 3207/QĐ-BYT ngày 29/8/2013")).toEqual([expect.stringMatching(/^QĐ 3634/)]);
    expect(r("QĐ 26/QĐ-BYT; QĐ 3336/QĐ-BYT; QĐ 6769/QĐ-BYT").join(" ")).toMatch(/1–18, 31–32, 38–231.*1, 3–45.*3632/);
    expect(r("QĐ 2482/QĐ-BYT; QĐ 1904/QĐ-BYT").every((x) => x.startsWith("QĐ 3365") && x.includes("các quy trình khác còn hiệu lực"))).toBe(true);
    // Chưa đọc được điều khoản thay thế: không nêu.
    expect(r("QĐ 3805/QĐ-BYT; QĐ 1981/QĐ-BYT; QĐ 3906/QĐ-BYT; QĐ 3109/QĐ-BYT")).toEqual([]);
    expect(r("TT 25/2026/TT-BYT; QĐ 254/QĐ-BYT; QĐ 1254/QĐ-BYT")).toEqual([]);
  });
  it("các phác đồ cũ khác đã bị thay", async () => {
    const { replacedDocsIn } = await import("./byt-guideline-updates");
    const d = (t: string) => replacedDocsIn(t).map((x) => x.doc.split(" ")[1]);
    expect(d("QĐ 5331/QĐ-BYT; QĐ 2078/QĐ-BYT; QĐ 1327/QĐ-BYT; QĐ 1003/QĐ-BYT; QĐ 6173/QĐ-BYT; QĐ 4815/QĐ-BYT; QĐ 5456/QĐ-BYT")).toEqual(["3312/QĐ-BYT", "1840/QĐ-BYT", "1019/QĐ-BYT", "292/QĐ-BYT", "1470/QĐ-BYT", "2147/QĐ-BYT", "5968/QĐ-BYT"]);
  });
  it("chuyên đề thuốc, xét nghiệm, hồi sức gắn đúng phác đồ hiện hành của bệnh đó", async () => {
    const { topicGuidelines, BYT_GUIDELINES } = await import("./byt-guideline-updates");
    expect(topicGuidelines("TH_TP17").join(" ")).toContain("QĐ 1840/QĐ-BYT");
    expect(topicGuidelines("TH_TP08").join(" ")).toContain("QĐ 3510/QĐ-BYT");
    expect(topicGuidelines("TH01").join(" ")).toContain("QĐ 3312/QĐ-BYT ngày 05/11/2024");
    expect(topicGuidelines("CLS.08").join(" ")).toMatch(/4031.*2147.*1857/);
    expect(topicGuidelines("TG.07").join(" ")).toContain(BYT_GUIDELINES.QD1493);
    expect(BYT_GUIDELINES.QD3592).toContain("dị ứng – miễn dịch lâm sàng");
    // Chuyên đề hành chính, dữ liệu không gắn phác đồ.
    expect(topicGuidelines("PV.01")).toEqual([]);
  });
});
