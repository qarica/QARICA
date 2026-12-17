import { describe, expect, it } from "vitest";
import { classifyDisposition, type DispositionInput } from "./bhyt-topic-disposition";

const base: DispositionInput = { status: "NO_RULE", group: "Xét nghiệm", name: "x", audit_rule: "Giảm trừ XN làm lại trong 30 ngày", legal_basis: "TT 35/2016", payment_basis: "", triage: null, duplicateOfLinked: false, linkNotes: [] };
describe("classifyDisposition", () => {
  it("COVERED → RULE_FULL, PARTIAL → RULE_PARTIAL kèm ghi chú thiếu", () => {
    expect(classifyDisposition({ ...base, status: "COVERED" }).disposition).toBe("RULE_FULL");
    const p = classifyDisposition({ ...base, status: "PARTIAL", linkNotes: ["thiếu trường khoa"] });
    expect(p.disposition).toBe("RULE_PARTIAL"); expect(p.note).toContain("thiếu trường khoa");
  });
  it("MISSING_BASIS không bị suy diễn căn cứ", () => {
    expect(classifyDisposition({ ...base, status: "MISSING_BASIS", legal_basis: "", audit_rule: "" }).disposition).toBe("NO_SOURCE_IN_LIBRARY");
  });
  it("MISSING_BASIS phân tách: mảnh tên sản phẩm, chứng từ, số hiệu trong tên", () => {
    const mb = { ...base, status: "MISSING_BASIS" as const, legal_basis: "", audit_rule: "" };
    expect(classifyDisposition({ ...mb, group: "Thuốc", name: "3 B- MEDI(VD-22915-15)" }).disposition).toBe("FRAGMENT_NOT_A_TOPIC");
    expect(classifyDisposition({ ...mb, group: "Dữ liệu", name: "Không đúng chữ ký bệnh nhân trên bảng kê thanh toán" }).disposition).toBe("NEEDS_RECORD_DATA");
    const r = classifyDisposition({ ...mb, group: "DVKT", name: "Nội soi tai mũi họng không đúng chỉ định theo Quyết định: 5643/QĐ - BYT ngày 31/12/2015" });
    expect(["BASIS_NAMED_IN_TITLE", "NO_SOURCE_IN_LIBRARY"]).toContain(r.disposition);
  });
  it("NEEDS_DATA không dùng mã HIS thay mã chuẩn", () => {
    expect(classifyDisposition({ ...base, status: "NEEDS_DATA" }).note).toContain("không gán mã HIS");
  });
  it("trùng cụm với chuyên đề đã liên kết", () => {
    expect(classifyDisposition({ ...base, duplicateOfLinked: true }).disposition).toBe("DUPLICATE_OF_LINKED");
  });
  it("căn cứ lịch sử ưu tiên hơn tự động hóa", () => {
    expect(classifyDisposition({ ...base, triage: "HISTORICAL_REFERENCE_REVIEW" }).disposition).toBe("HISTORICAL_BASIS_REVIEW");
  });
  it("thiếu điều kiện kiểm toán", () => {
    expect(classifyDisposition({ ...base, audit_rule: "  " }).disposition).toBe("NO_AUDIT_CONDITION");
  });
  it("thuốc chỉ có HDSD/công văn không phải căn cứ trừ tiền", () => {
    expect(classifyDisposition({ ...base, group: "Thuốc", legal_basis: "Hướng dẫn sử dụng thuốc", audit_rule: "Chỉ định sai" }).disposition).toBe("GUIDANCE_NOT_PAYMENT_BASIS");
    expect(classifyDisposition({ ...base, group: "Thuốc", legal_basis: "Hướng dẫn sử dụng; TT 20/2022", audit_rule: "Chỉ định sai" }).disposition).toBe("AUTOMATABLE_PENDING_VERIFICATION");
  });
  it("điều kiện dựa hồ sơ bệnh án → chỉ đối chiếu", () => {
    expect(classifyDisposition({ ...base, audit_rule: "Kiểm tra hồ sơ bệnh án, phiếu kết quả" }).disposition).toBe("NEEDS_RECORD_DATA");
  });
  it("có điều kiện rõ → chờ xác minh điều khoản", () => {
    expect(classifyDisposition(base).disposition).toBe("AUTOMATABLE_PENDING_VERIFICATION");
  });
});
