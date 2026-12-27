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
    expect(replacedDocsIn("QĐ 2482/QĐ-BYT; 17/VBHN-BYT (TT 35/2016); QĐ 5481/QĐ-BYT").map((r) => r.doc)).toEqual([expect.stringContaining("4031")]);
    expect(replacedDocsIn("Theo Quyết định số 2760/QĐ-BYT ngày 04/7/2023")[0].clause).toBe("Điều 1");
    expect(replacedDocsIn("QĐ 3176/QĐ-BYT; TT 35/2016")).toEqual([]);
  });
});
