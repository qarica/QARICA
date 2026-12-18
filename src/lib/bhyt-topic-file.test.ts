import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectFileKind } from "./bhyt-file-detect";
import { parseTopicFile, topicFileKey } from "./bhyt-topic-file";

// Dữ liệu giả, cùng dạng tiêu đề với bộ chuyên đề v4 (sheet 70 chuyên đề Sổ tay và sheet 27 chuyên đề đối soát).
const overview = { sheet: "Tổng quan", rows: [["BỘ CHUYÊN ĐỀ"], ["Ghi chú"], ["1. Phân bổ"]] };
const handbook = { sheet: "Bộ chuyên đề Sổ tay BHYT", rows: [
  ["STT", "Nhóm chuyên môn", "Mã chuyên đề", "Tên chuyên đề (Xây dựng từ Sổ tay BHYT)", "Căn cứ pháp lý hiện hành (2025–2026)", "Nội dung quy định & Nguyên tắc thanh toán", "Phương thức triển khai", "Mã quy tắc QARICA v2.1", "Dấu hiệu sai sót / Quy tắc giám định", "Nguồn tài liệu chính trong Sổ tay", "Mã chuyên đề BHXH (Đối soát cổng)"],
  ["1", "Phạm vi", "PV.01", "Chuyên đề A", "Căn cứ A", "Nội dung A", "Đã có rule", "RULE_A", "Dấu hiệu A", "Nguồn A", "BHXH A"],
  ["", "", "", "", "", "", "", "", "", "", ""],
  ["2", "Thuốc", "TH.01", "Chuyên đề B", "Căn cứ B", "Nội dung B", "Giám định chủ động", "RULE_B", "Dấu hiệu B", "Nguồn B", "BHXH B"],
] };
const reconcile = { sheet: "Đối soát 27 chuyên đề BV & BHXH", rows: [
  ["STT BV", "Mã chuyên đề BHXH", "Tên chuyên đề BV vừa bị / Biệt dược", "Hoạt chất / Nội dung chuyên môn (Drive)", "Mã chuyên đề Sổ tay (v4)", "Trạng thái trên QARICA v2.1", "Mã quy tắc QARICA v2.1 áp dụng", "Hành động kỹ thuật đề xuất cho IT"],
  ["1", "TH_TP23", "Tương tác thuốc", "Cặp thuốc", "TH.03", "Đang BẬT", "DRUG_SAFETY_PAIR", "Giữ bật"],
] };
const docs = { sheet: "Danh mục văn bản căn cứ", rows: [["STT", "Số hiệu văn bản"], ["1", "Luật BHYT"]] };

describe("thư viện chuyên đề theo file", () => {
  const r = parseTopicFile([overview, handbook, docs, reconcile]);
  it("chỉ lấy sheet có cột Tên chuyên đề, giữ thứ tự sheet và dòng, bỏ dòng trống", () => {
    expect(r.sheets).toEqual([{ sheet_name: "Bộ chuyên đề Sổ tay BHYT", count: 2 }, { sheet_name: "Đối soát 27 chuyên đề BV & BHXH", count: 1 }]);
    expect(r.rows.map((x) => [x.sort_order, x.code, x.name])).toEqual([[1, "PV.01", "Chuyên đề A"], [2, "TH.01", "Chuyên đề B"], [3, "TH_TP23", "Tương tác thuốc"]]);
  });
  it("giữ mọi cột đúng tiêu đề và thứ tự như file", () => {
    expect(r.rows[0].file_columns.map((c) => c.h)).toEqual(handbook.rows[0]);
    expect(r.rows[0].file_columns.map((c) => c.v)).toEqual(handbook.rows[1]);
    expect(r.rows[2].file_columns.map((c) => c.h)).toEqual(reconcile.rows[0]);
    expect(r.rows[0]).toMatchObject({ group_name: "Phạm vi", legal_basis: "Căn cứ A", payment_basis: "Nội dung A", audit_rule: "Dấu hiệu A", source_ref: "Nguồn A" });
    expect(r.rows[2]).toMatchObject({ group_name: null, audit_rule: "Cặp thuốc" });
  });
  it("khóa theo lần nạp và thứ tự; file chuyên đề được nhận diện ở ô nạp file", () => {
    expect(topicFileKey("20261218", 7)).toBe("file|20261218|00007");
    expect(detectFileKind([overview, handbook, reconcile])).toBe("TOPICS");
  });
  it("API thêm bản mới trước rồi mới xóa bản cũ; cột mới chỉ thêm", () => {
    const api = readFileSync("src/app/api/bhyt-review/topics/route.ts", "utf8");
    expect(api.indexOf(".insert(")).toBeLessThan(api.indexOf('.in("id", oldIds'));
    expect(api).toContain('bhytApiContext("bhyt_review.manage")');
    const sql = readFileSync("supabase/migrations/20261218000002_bhyt_topics_file_sheet_v1.sql", "utf8");
    expect(sql).toContain("add column if not exists file_columns"); expect(sql).not.toMatch(/drop|delete/i);
  });
});
