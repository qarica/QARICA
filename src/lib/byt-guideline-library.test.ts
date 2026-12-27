import { describe, expect, it } from "vitest";
import raw from "@/data/byt-guideline-library.json";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { docKey, docKeysIn, glossaryIn, groupsForRule, groupsForTopic, mergeDocs, outdatedDocsIn, searchDocs, searchGroups, templateFor, type GuidelineDocUpdate, type GuidelineLibrary } from "./byt-guideline-library";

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

describe("phác đồ chỉ gắn quy tắc lấy nó làm căn cứ", () => {
  it("quy tắc giá, định mức, cặp dịch vụ không mang phác đồ; quy tắc lấy từ phác đồ thì có", () => {
    for (const c of ["HD_WITH_HDF_SAME_DAY", "HD_HDF_MONTH_OVER_12", "HD_DAILY_OVER_CAPACITY", "DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", "BED_DELIVERY_OVER_NORM", "DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION"]) expect(groupsForRule(lib, c), c).toHaveLength(0);
    expect(groupsForRule(lib, "DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED").map((g) => g.id)).toEqual(["suy-tim"]);
    expect(groupsForRule(lib, "LAB_INTERVAL_DIALYSIS_CBC_30D").map((g) => g.id)).toContain("than-nhan-tao-chu-ky-loc-mau");
    expect(groupsForRule(lib, "DENGUE_CORTICOID_UNCOMPLICATED").map((g) => g.id)).toEqual(["sot-xuat-huyet-dengue"]);
    expect(groupsForRule(lib, "DM_GESTATIONAL_ADMISSION_NO_CRITERIA").map((g) => g.id)).toEqual(["dai-thao-duong-thai-ky"]);
  });
  it("mọi mã quy tắc gắn vào nhóm đều có trong danh mục quy tắc, chỉ gắn nhóm có hướng dẫn", () => {
    const codes = new Set(buildRuleCatalog().map((r) => r.code));
    for (const g of lib.groups) {
      if (g.status !== "full") expect(g.rules, g.id).toHaveLength(0);
      for (const r of g.rules) expect(codes.has(r), `${g.id} ${r}`).toBe(true);
      for (const r of g.templateRules) expect(g.rules, g.id).toContain(r);
    }
  });
  it("giải trình mẫu riêng chỉ hiện cho quy tắc mẫu viết cho; quy tắc khác dùng mẫu chung có văn bản của nhóm", () => {
    const than = lib.groups.find((g) => g.id === "than-nhan-tao-chu-ky-loc-mau")!;
    expect(templateFor(than, "LAB_INTERVAL_DIALYSIS_CBC_30D")).toEqual({ text: than.template, fits: true });
    const dm = lib.groups.find((g) => g.id === "dai-thao-duong-tip-2-va-dtd-chung")!;
    const t = templateFor(dm, "DM_CAPILLARY_GLUCOSE_OVER_DAILY");
    expect(t.fits).toBe(false);
    expect(t.text).toContain("QĐ 4031/QĐ-BYT");
    expect(t.text).not.toContain("HbA1c");
    expect(t.text).toMatch(/Đề nghị cơ quan BHXH xem xét chấp nhận thanh toán\.$/);
  });
  it("chuyên đề chỉ gắn nhóm có căn cứ phác đồ trong chuyên đề", () => {
    expect(groupsForTopic(lib, "TH97")).toHaveLength(0);
    expect(groupsForTopic(lib, "CLS.10").map((g) => g.id).sort()).toEqual(["benh-than-man", "than-nhan-tao-chu-ky-loc-mau"]);
  });
});
