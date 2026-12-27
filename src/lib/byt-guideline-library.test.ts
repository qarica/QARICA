import { describe, expect, it } from "vitest";
import raw from "@/data/byt-guideline-library.json";
import { docKey, docKeysIn, glossaryIn, groupsForRule, groupsForTopic, mergeDocs, outdatedDocsIn, searchDocs, searchGroups, type GuidelineDocUpdate, type GuidelineLibrary } from "./byt-guideline-library";

const lib = raw as unknown as GuidelineLibrary;

describe("thư viện phác đồ Bộ Y tế", () => {
  it("đủ 67 nhóm đã đọc toàn văn, mỗi nhóm có văn bản, hiểu nhanh, giải trình mẫu; không còn cách viết ôn thi", () => {
    const full = lib.groups.filter((g) => g.status === "full");
    expect(full).toHaveLength(67);
    for (const g of full) {
      expect(g.current, g.name).not.toBe("");
      expect(g.plain, g.name).not.toBe("");
      expect(g.template, g.name).toMatch(/Đề nghị cơ quan BHXH xem xét chấp nhận thanh toán\.$/);
    }
    expect(JSON.stringify(lib)).not.toMatch(/★|hay ra thi|câu hỏi thi|ôn thi/);
    expect(lib.docs.length).toBeGreaterThanOrEqual(89);
  });
  it("số hiệu chuẩn hóa và tìm số hiệu trong đoạn chữ", () => {
    expect(docKey("QĐ 3942/QĐ-BYT")).toBe("3942");
    expect(docKey("Thông tư 51/2017/TT-BYT")).toBe("tt51");
    expect(docKeysIn("Theo QĐ 5481/QĐ-BYT và QĐ 4031/QĐ-BYT")).toEqual(expect.arrayContaining(["5481", "4031"]));
  });
  it("gắn tag văn bản đã bị thay cho đoạn chữ còn dẫn văn bản cũ, không gắn cho văn bản đang dùng", () => {
    expect(outdatedDocsIn("căn cứ QĐ 5481/QĐ-BYT", lib.docs).map((d) => docKey(d.no))).toContain("5481");
    expect(outdatedDocsIn("căn cứ QĐ 4031/QĐ-BYT", lib.docs)).toHaveLength(0);
  });
  it("văn bản mới nhập trên QARICA đánh dấu văn bản cũ là đã bị thay", () => {
    const u: GuidelineDocUpdate = { id: "1", doc_no: "QĐ 9999/QĐ-BYT", title: "Tăng huyết áp mới", issued_on: "2027-01-05", replaces_no: "QĐ 4031/QĐ-BYT", scope: "FULL", scope_note: null, group_ids: [], file_name: null, has_file: false, note: null, created_at: "2027-01-05" };
    const merged = mergeDocs(lib.docs, [u]);
    expect(merged.find((d) => docKey(d.no) === "4031")?.status).toBe("replaced");
    expect(merged.some((d) => docKey(d.no) === "9999")).toBe(true);
  });
  it("tìm theo ICD, tên không dấu, số quyết định; quy tắc và chuyên đề trỏ đúng nhóm", () => {
    expect(searchGroups(lib, "E11")[0]?.id).toBe("dai-thao-duong-tip-2-va-dtd-chung");
    expect(searchGroups(lib, "sot xuat huyet").some((g) => g.id === "sot-xuat-huyet-dengue")).toBe(true);
    expect(searchGroups(lib, "3848").some((g) => g.id === "sot-xuat-huyet-dengue")).toBe(true);
    expect(searchDocs(lib.docs, "3942")[0]?.status).toBe("replaced");
    expect(groupsForRule(lib, "CDHA_INTERVAL_DEXA_2Y").some((g) => g.id === "loang-xuong")).toBe(true);
    expect(groupsForTopic(lib, "CLS.03").length).toBeGreaterThan(0);
    expect(glossaryIn("Định lượng HbA1c", lib.glossary).some((x) => x.term === "HbA1c")).toBe(true);
  });
});
